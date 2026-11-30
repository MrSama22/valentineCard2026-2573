import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "../database";
import * as schema from "../database/schema";

// PRICE_COP lets a real test payment cost whatever you set in the environment,
// without editing code. Unset or invalid = the normal launch price.
const envPriceCop = Number(process.env.PRICE_COP);
export const LAUNCH_PRICE_COP =
  Number.isFinite(envPriceCop) && envPriceCop > 0 ? envPriceCop : 14900;
export const STANDARD_PRICE_COP = 19900;
export const LAUNCH_LIMIT = 100;
export const FREE_LINK_DAYS = 7;

/** Five referrals earn one card without the brand for a month. */
export const REFERRALS_NEEDED = 5;
/** From three referrals on, the unlock costs 35% less. */
export const REFERRALS_DISCOUNT_AT = 3;
export const REFERRAL_DISCOUNT = 0.35;
export const REFERRAL_DAYS = 30;

/** Launch price until LAUNCH_LIMIT approved payments exist, then the standard price. */
export async function currentPriceCop(): Promise<number> {
  const [row] = await db
    .select({ n: sql<number>`count(*)` })
    .from(schema.payments)
    .where(eq(schema.payments.status, "approved"));
  return (row?.n ?? 0) < LAUNCH_LIMIT ? LAUNCH_PRICE_COP : STANDARD_PRICE_COP;
}

export async function referralCount(referrerId: string): Promise<number> {
  const [row] = await db
    .select({ n: sql<number>`count(*)` })
    .from(schema.referrals)
    .where(eq(schema.referrals.referrerId, referrerId));
  return row?.n ?? 0;
}

/** True once the owner paid for at least one card: that is the paid plan. */
export async function isPaidOwner(ownerId: string): Promise<boolean> {
  const [row] = await db
    .select({ n: sql<number>`count(*)` })
    .from(schema.payments)
    .where(and(eq(schema.payments.ownerId, ownerId), eq(schema.payments.status, "approved")));
  return (row?.n ?? 0) > 0;
}

/** What this owner would pay now: launch price, minus the referral discount. */
export async function priceForOwner(ownerId: string) {
  const baseCop = await currentPriceCop();
  const referrals = await referralCount(ownerId);
  const discounted = referrals >= REFERRALS_DISCOUNT_AT;
  // Rounded down to the nearest 100 so the checkout never shows odd cents.
  const amountCop = discounted
    ? Math.round((baseCop * (1 - REFERRAL_DISCOUNT)) / 100) * 100
    : baseCop;
  return { amountCop, baseCop, discounted, referrals };
}

/**
 * Unlocks one card. `until` null means forever (a real payment); a date means
 * the brand comes back then (a referral reward).
 */
export async function unlockProject(
  projectId: string,
  method: "mercadopago" | "referrals",
  until: Date | null,
) {
  await db
    .update(schema.projects)
    .set({ unlocked: true, unlockMethod: method, unlockedUntil: until })
    .where(eq(schema.projects.id, projectId));
}

/** Gives the owner's newest card a month without the brand, once per owner. */
export async function rewardReferralCard(ownerId: string) {
  const [card] = await db
    .select({ id: schema.projects.id })
    .from(schema.projects)
    .where(and(eq(schema.projects.ownerId, ownerId), eq(schema.projects.unlocked, false)))
    .orderBy(desc(schema.projects.createdAt))
    .limit(1);
  if (!card) return false;
  const until = new Date(Date.now() + REFERRAL_DAYS * 24 * 60 * 60 * 1000);
  await unlockProject(card.id, "referrals", until);
  return true;
}
