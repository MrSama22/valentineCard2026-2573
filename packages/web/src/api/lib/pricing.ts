import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "../database";
import * as schema from "../database/schema";

// PRICE_COP lets a real test payment cost whatever you set in the environment,
// without editing code. Unset or invalid = the normal launch price.
const envPriceCop = Number(process.env.PRICE_COP);
export const LAUNCH_PRICE_COP =
  Number.isFinite(envPriceCop) && envPriceCop > 0 ? envPriceCop : 12900;
export const STANDARD_PRICE_COP = 19900;
export const LAUNCH_LIMIT = 100;

/** Three valid referrals unlock one card forever. */
export const REFERRALS_NEEDED = 3;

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

/**
 * True once the owner unlocked any card (with a payment or with the referral reward).
 * An unlocked account can create more cards; each new card has its own free plan.
 */
export async function isUnlockedAccount(ownerId: string): Promise<boolean> {
  const [paid] = await db
    .select({ n: sql<number>`count(*)` })
    .from(schema.payments)
    .where(and(eq(schema.payments.ownerId, ownerId), eq(schema.payments.status, "approved")));
  if ((paid?.n ?? 0) > 0) return true;
  const [rewarded] = await db
    .select({ n: sql<number>`count(*)` })
    .from(schema.projects)
    .where(and(eq(schema.projects.ownerId, ownerId), eq(schema.projects.unlockMethod, "referrals")));
  return (rewarded?.n ?? 0) > 0;
}

/** What this owner would pay now. One price for everyone: referrals unlock a card, they do not discount. */
export async function priceForOwner(ownerId: string) {
  return {
    amountCop: await currentPriceCop(),
    referrals: await referralCount(ownerId),
    needed: REFERRALS_NEEDED,
  };
}

/**
 * Unlocks one card. `until` null means forever; a date is only kept for old referral rewards.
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

/**
 * Gives the owner one card without the brand and without expiry, forever. Once per owner:
 * unlocks the newest locked card. Runs when the third valid referral arrives, or when a new
 * card is created after reaching the goal without a card to reward.
 */
export async function rewardReferralCard(ownerId: string) {
  const [already] = await db
    .select({ id: schema.projects.id })
    .from(schema.projects)
    .where(and(eq(schema.projects.ownerId, ownerId), eq(schema.projects.unlockMethod, "referrals")))
    .limit(1);
  if (already) return false;
  const [card] = await db
    .select({ id: schema.projects.id })
    .from(schema.projects)
    .where(and(eq(schema.projects.ownerId, ownerId), eq(schema.projects.unlocked, false)))
    .orderBy(desc(schema.projects.createdAt))
    .limit(1);
  if (!card) return false;
  await unlockProject(card.id, "referrals", null);
  return true;
}
