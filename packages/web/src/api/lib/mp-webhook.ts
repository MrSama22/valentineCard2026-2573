import type { Context } from "hono";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "../database";
import * as schema from "../database/schema";
import { fetchPayment, verifySignature } from "./mercadopago";
import { unlockProject } from "./pricing";

/**
 * Mercado Pago webhook. Rejects unsigned requests, then re-fetches the payment
 * from the Mercado Pago API. Only that response can unlock a card.
 */
export async function mercadoPagoWebhook(c: Context) {
  const url = new URL(c.req.url);
  const bodyText = await c.req.text();
  let body: { type?: string; action?: string; data?: { id?: string | number } } = {};
  try {
    body = bodyText ? JSON.parse(bodyText) : {};
  } catch {
    return c.json({ error: "Bad body" }, 400);
  }

  const dataId = String(url.searchParams.get("data.id") ?? body.data?.id ?? "");
  const topic = url.searchParams.get("type") ?? body.type;
  if (topic !== "payment" || !dataId) return c.json({ received: true }, 200);

  const valid = verifySignature({
    signatureHeader: c.req.header("x-signature") ?? null,
    requestId: c.req.header("x-request-id") ?? null,
    dataId,
  });
  if (!valid) return c.json({ error: "Invalid signature" }, 400);

  const mp = await fetchPayment(dataId);
  if (!mp) return c.json({ error: "Payment lookup failed" }, 502);
  if (mp.status !== "approved" || !mp.external_reference) return c.json({ received: true }, 200);

  // Idempotency: this payment was already processed.
  const [seen] = await db
    .select({ id: schema.payments.id })
    .from(schema.payments)
    .where(eq(schema.payments.mpPaymentId, String(mp.id)));
  if (seen) return c.json({ received: true }, 200);

  // Find the pending attempt for this card with the same amount. Refuse otherwise.
  const [attempt] = await db
    .select()
    .from(schema.payments)
    .where(
      and(
        eq(schema.payments.projectId, mp.external_reference),
        eq(schema.payments.status, "pending"),
        isNull(schema.payments.mpPaymentId),
      ),
    );
  if (!attempt || attempt.amountCop !== mp.transaction_amount || mp.currency_id !== "COP") {
    return c.json({ error: "Amount mismatch" }, 409);
  }

  await db
    .update(schema.payments)
    .set({ status: "approved", mpPaymentId: String(mp.id) })
    .where(eq(schema.payments.id, attempt.id));
  // Only the card that was paid for. Other cards keep their own plan.
  await unlockProject(attempt.projectId, "mercadopago", null);
  return c.json({ received: true }, 200);
}
