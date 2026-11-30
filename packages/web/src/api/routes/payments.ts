import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { base } from "../__core/app";
import { authed } from "../middleware/auth";
import { db } from "../database";
import * as schema from "../database/schema";
import {
  LAUNCH_PRICE_COP,
  REFERRAL_DISCOUNT,
  REFERRALS_DISCOUNT_AT,
  STANDARD_PRICE_COP,
  currentPriceCop,
  priceForOwner,
} from "../lib/pricing";
import { createPreference } from "../lib/mercadopago";

/** A card counts as unlocked right now only until its referral reward ends. */
function unlockedNow(row: { unlocked: boolean; unlockedUntil: Date | null }) {
  if (!row.unlocked) return false;
  return !row.unlockedUntil || row.unlockedUntil.getTime() > Date.now();
}

export const payments = {
  /** Public: the price a new unlock would cost right now, shown before sign-in and checkout. */
  price: base.handler(async () => {
    const amountCop = await currentPriceCop();
    return {
      amountCop,
      standardCop: STANDARD_PRICE_COP,
      launch: amountCop === LAUNCH_PRICE_COP,
      discountPct: Math.round(REFERRAL_DISCOUNT * 100),
      discountAt: REFERRALS_DISCOUNT_AT,
    };
  }),

  /** Signed in: the price that applies to this person, referral discount included. */
  myPrice: authed.handler(async ({ context }) => priceForOwner(context.user.id)),

  /** Creates a Mercado Pago preference for one card. The price is decided here, not by the client. */
  checkout: authed
    .input(z.object({ projectId: z.string() }))
    .handler(async ({ input, context }) => {
      const [project] = await db
        .select()
        .from(schema.projects)
        .where(
          and(eq(schema.projects.id, input.projectId), eq(schema.projects.ownerId, context.user.id)),
        );
      if (!project) throw new ORPCError("NOT_FOUND", { message: "Card not found" });
      if (unlockedNow(project)) return { alreadyUnlocked: true as const };

      const { amountCop } = await priceForOwner(context.user.id);
      const site = process.env.WEBSITE_URL!.replace(/\/$/, "");
      const pref = await createPreference({
        projectId: project.id,
        ownerEmail: context.user.email,
        title: `Carta digital para ${project.recipientName}`,
        amountCop,
        successUrl: `${site}/?paid=${project.id}`,
      });

      await db.insert(schema.payments).values({
        projectId: project.id,
        ownerId: context.user.id,
        amountCop,
        status: "pending",
      });
      return { alreadyUnlocked: false as const, initPoint: pref.initPoint, amountCop };
    }),
};
