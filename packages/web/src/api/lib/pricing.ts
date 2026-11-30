import { and, eq, sql } from "drizzle-orm";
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

export async function unlockAllForOwner(ownerId: string, method: "mercadopago" | "referrals") {
  await db
    .update(schema.projects)
    .set({ unlocked: true, unlockMethod: method })
    .where(and(eq(schema.projects.ownerId, ownerId), eq(schema.projects.unlocked, false)));
}
