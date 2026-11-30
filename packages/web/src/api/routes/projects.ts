import { z } from "zod";
import { and, desc, eq, sql } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { base } from "../__core/app";
import { authed } from "../middleware/auth";
import { db } from "../database";
import * as schema from "../database/schema";
import { parseMusicUrl } from "../../shared/music";
import { BLOCK_IDS, REQUIRED_BLOCKS, resolveBlocks } from "../../shared/blocks";
import { MAX_PHOTOS, TEMPLATE_IDS } from "../../shared/templates";
import { ACCENT_RE, FONT_IDS, LAYOUT_IDS, MAX_COUPONS, ORNAMENT_IDS, parseCoupons } from "../../shared/card-options";
import {
  FREE_LINK_DAYS,
  REFERRALS_NEEDED,
  referralCount,
  unlockAllForOwner,
} from "../lib/pricing";

const MAX_PHOTO_CHARS = 400_000; // ~300 KB of base64 per photo after client-side compression

const cardInput = z.object({
  id: z.string().optional(),
  blocks: z.array(z.enum(BLOCK_IDS)).max(BLOCK_IDS.length).default([]),
  senderName: z.string().trim().min(1).max(40),
  recipientName: z.string().trim().min(1).max(40),
  specialDate: z.string().max(20).nullable().optional(),
  message: z.string().trim().min(1).max(1000),
  template: z.enum(TEMPLATE_IDS).default("noche"),
  musicUrl: z.string().max(300).nullable().optional(),
  sealed: z.boolean().default(true),
  countdown: z.boolean().default(true),
  hearts: z.boolean().default(true),
  togetherSince: z.string().max(20).nullable().optional(),
  coupons: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(40),
        detail: z.string().trim().max(80).default(""),
      }),
    )
    .max(MAX_COUPONS)
    .default([]),
  photoLayout: z.enum(LAYOUT_IDS).default("cuadricula"),
  fontStyle: z.enum(FONT_IDS).default("serif"),
  ornament: z.enum(ORNAMENT_IDS).default("ninguno"),
  ambientSound: z.boolean().default(false),
  smoothMotion: z.boolean().default(true),
  readAll: z.boolean().default(false),
  accent: z.string().regex(ACCENT_RE).nullable().optional(),
  photos: z
    .array(z.string().startsWith("data:image/").max(MAX_PHOTO_CHARS))
    .max(MAX_PHOTOS)
    .default([]),
  refBy: z.string().max(64).optional(),
});

function slugify(): string {
  const chars = "abcdefghjkmnpqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

function expiresAt(createdAt: Date): Date {
  return new Date(createdAt.getTime() + FREE_LINK_DAYS * 24 * 60 * 60 * 1000);
}

/** Applies a referral once: the referred user must be a different, existing user. */
async function applyReferral(referredUserId: string, refBy: string | undefined) {
  if (!refBy || refBy === referredUserId) return;
  const [referrer] = await db
    .select({ id: schema.user.id })
    .from(schema.user)
    .where(eq(schema.user.id, refBy));
  if (!referrer) return;
  const [existing] = await db
    .select({ id: schema.referrals.id })
    .from(schema.referrals)
    .where(eq(schema.referrals.referredUserId, referredUserId));
  if (existing) return;

  await db.insert(schema.referrals).values({ referrerId: refBy, referredUserId });
  if ((await referralCount(refBy)) >= REFERRALS_NEEDED) {
    await unlockAllForOwner(refBy, "referrals");
  }
}

export const projects = {
  /** Create or update one of the caller's cards. Owner, unlock and slug are set here, never by the client. */
  save: authed.input(cardInput).handler(async ({ input, context }) => {
    const ownerId = context.user.id;
    const now = new Date();
    const musicUrl = input.musicUrl?.trim() || null;
    if (musicUrl && !parseMusicUrl(musicUrl)) {
      throw new ORPCError("BAD_REQUEST", { message: "Usa un link de Spotify o YouTube." });
    }
    const missing = REQUIRED_BLOCKS.filter((b) => !input.blocks.includes(b));
    if (missing.length > 0) {
      throw new ORPCError("BAD_REQUEST", { message: "Tu carta necesita la pieza Para, Mensaje y Firma." });
    }
    const fields = {
      senderName: input.senderName,
      recipientName: input.recipientName,
      specialDate: input.specialDate ?? null,
      message: input.message,
      template: input.template,
      musicUrl,
      sealed: input.sealed,
      countdown: input.countdown,
      hearts: input.hearts,
      togetherSince: input.togetherSince || null,
      coupons: JSON.stringify(input.coupons),
      photoLayout: input.photoLayout,
      fontStyle: input.fontStyle,
      ornament: input.ornament,
      ambientSound: input.ambientSound,
      smoothMotion: input.smoothMotion,
      readAll: input.readAll,
      accent: input.accent || null,
      blocks: JSON.stringify([...new Set(input.blocks)]),
      photos: JSON.stringify(input.photos),
      updatedAt: now,
    };

    let row;
    if (input.id) {
      const [updated] = await db
        .update(schema.projects)
        .set(fields)
        .where(and(eq(schema.projects.id, input.id), eq(schema.projects.ownerId, ownerId)))
        .returning();
      if (!updated) throw new ORPCError("NOT_FOUND", { message: "Card not found" });
      row = updated;
    } else {
      // A new card inherits unlocks the owner already earned through referrals.
      const earned = (await referralCount(ownerId)) >= REFERRALS_NEEDED;
      const [created] = await db
        .insert(schema.projects)
        .values({
          ...fields,
          ownerId,
          slug: slugify(),
          createdAt: now,
          unlocked: earned,
          unlockMethod: earned ? "referrals" : null,
        })
        .returning();
      row = created;
      await applyReferral(ownerId, input.refBy);
    }
    return row;
  }),

  mine: authed.handler(({ context }) =>
    db
      .select()
      .from(schema.projects)
      .where(eq(schema.projects.ownerId, context.user.id))
      .orderBy(desc(schema.projects.createdAt)),
  ),

  /** Owner view: the referral progress and the invite link for the unlock modal. */
  referralStatus: authed.handler(async ({ context }) => ({
    count: await referralCount(context.user.id),
    needed: REFERRALS_NEEDED,
    userId: context.user.id,
  })),

  /** Public card at /r/:slug. Free links expire after FREE_LINK_DAYS and show the brand footer. */
  getPublic: base
    .input(z.object({ slug: z.string().min(4).max(40) }))
    .handler(async ({ input }) => {
      const [row] = await db
        .select()
        .from(schema.projects)
        .where(eq(schema.projects.slug, input.slug));
      if (!row) throw new ORPCError("NOT_FOUND");
      const expired = !row.unlocked && Date.now() > expiresAt(row.createdAt).getTime();
      if (expired) return { expired: true as const };
      return {
        expired: false as const,
        showBrand: !row.unlocked,
        blocks: resolveBlocks(row.blocks, {
          specialDate: row.specialDate,
          togetherSince: row.togetherSince,
          musicUrl: row.musicUrl,
          photos: (JSON.parse(row.photos) as string[]).length,
          coupons: parseCoupons(row.coupons).length,
        }),
        senderName: row.senderName,
        recipientName: row.recipientName,
        specialDate: row.specialDate,
        message: row.message,
        template: row.template,
        musicUrl: row.musicUrl,
        sealed: row.sealed,
        countdown: row.countdown,
        hearts: row.hearts,
        togetherSince: row.togetherSince,
        coupons: parseCoupons(row.coupons),
        photoLayout: row.photoLayout,
        fontStyle: row.fontStyle,
        ornament: row.ornament,
        ambientSound: row.ambientSound,
        smoothMotion: row.smoothMotion,
        readAll: row.readAll,
        accent: row.accent,
        photos: JSON.parse(row.photos) as string[],
      };
    }),

  /** Public: counts one view of the card. Only the public page calls it, once per load. */
  recordView: base
    .input(z.object({ slug: z.string().min(4).max(40) }))
    .handler(async ({ input }) => {
      await db
        .update(schema.projects)
        .set({ viewCount: sql`${schema.projects.viewCount} + 1` })
        .where(eq(schema.projects.slug, input.slug));
      return { ok: true as const };
    }),

  /** Owner-only: is the card unlocked yet, for the polling on the return from Mercado Pago. */
  status: authed
    .input(z.object({ id: z.string() }))
    .handler(async ({ input, context }) => {
      const [row] = await db
        .select({ unlocked: schema.projects.unlocked, slug: schema.projects.slug })
        .from(schema.projects)
        .where(and(eq(schema.projects.id, input.id), eq(schema.projects.ownerId, context.user.id)));
      if (!row) throw new ORPCError("NOT_FOUND");
      return row;
    }),
};

