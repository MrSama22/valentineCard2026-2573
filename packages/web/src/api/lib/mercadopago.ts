import { createHmac, timingSafeEqual } from "node:crypto";

const MP_API = "https://api.mercadopago.com";

function token(): string {
  const t = process.env.MP_ACCESS_TOKEN;
  if (!t) throw new Error("MP_ACCESS_TOKEN is not set");
  return t;
}

export type MpPayment = {
  id: number;
  status: string;
  transaction_amount: number;
  currency_id: string;
  external_reference: string | null;
};

export async function createPreference(input: {
  projectId: string;
  ownerEmail: string;
  title: string;
  amountCop: number;
  successUrl: string;
}): Promise<{ id: string; initPoint: string }> {
  const site = process.env.WEBSITE_URL!;
  const res = await fetch(`${MP_API}/checkout/preferences`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token()}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      items: [
        {
          title: input.title,
          quantity: 1,
          unit_price: input.amountCop,
          currency_id: "COP",
        },
      ],
      payer: { email: input.ownerEmail },
      external_reference: input.projectId,
      back_urls: { success: input.successUrl, failure: input.successUrl, pending: input.successUrl },
      auto_return: "approved",
      notification_url: `${site.replace(/\/$/, "")}/api/webhooks/mercadopago`,
      statement_descriptor: "CARTA DIGITAL",
    }),
  });
  if (!res.ok) throw new Error(`Mercado Pago preference failed: ${res.status} ${await res.text()}`);
  const json = (await res.json()) as { id: string; init_point: string };
  return { id: json.id, initPoint: json.init_point };
}

/** Fetches the payment from Mercado Pago. This is the source of truth, not the webhook body. */
export async function fetchPayment(paymentId: string): Promise<MpPayment | null> {
  const res = await fetch(`${MP_API}/v1/payments/${encodeURIComponent(paymentId)}`, {
    headers: { Authorization: `Bearer ${token()}` },
  });
  if (!res.ok) return null;
  return (await res.json()) as MpPayment;
}

/**
 * Verifies Mercado Pago's x-signature header (HMAC-SHA256 over the manifest).
 * Throws when the secret is missing, so the webhook can never run unsigned.
 */
export function verifySignature(opts: {
  signatureHeader: string | null;
  requestId: string | null;
  dataId: string | null;
}): boolean {
  const secret = process.env.MP_WEBHOOK_SECRET;
  if (!secret) throw new Error("MP_WEBHOOK_SECRET is not set");
  if (!opts.signatureHeader || !opts.dataId) return false;

  const parts = Object.fromEntries(
    opts.signatureHeader.split(",").map((p) => {
      const [k, ...v] = p.trim().split("=");
      return [k, v.join("=")];
    }),
  ) as Record<string, string>;
  const ts = parts.ts;
  const v1 = parts.v1;
  if (!ts || !v1) return false;

  const manifest = `id:${opts.dataId.toLowerCase()};request-id:${opts.requestId ?? ""};ts:${ts};`;
  const expected = createHmac("sha256", secret).update(manifest).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(v1);
  return a.length === b.length && timingSafeEqual(a, b);
}
