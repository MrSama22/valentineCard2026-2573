import { z } from "zod";
import { sql, eq } from "drizzle-orm";
import { admin, withUser } from "../middleware/auth";
import { db } from "../database";
import * as schema from "../database/schema";

export const TRACKED_EVENTS = [
  "page_view",
  "editor_started",
  "save_card",
  "unlock_modal_opened",
  "checkout_clicked",
  "referral_link_copied",
  "project_unlocked",
  "card_viewed",
  "envelope_opened",
  "share_whatsapp",
  "example_opened",
  "editor_step",
  "pricing_viewed",
] as const;

export const analytics = {
  track: withUser
    .input(
      z.object({
        name: z.enum(TRACKED_EVENTS),
        meta: z.record(z.string(), z.string()).optional(),
      }),
    )
    .handler(async ({ input, context }) => {
      await db.insert(schema.events).values({
        name: input.name,
        userId: context.user?.id ?? null,
        meta: input.meta ? JSON.stringify(input.meta) : null,
      });
      return { ok: true };
    }),

  funnel: admin.handler(async () => {
    const counts = await db
      .select({ name: schema.events.name, n: sql<number>`count(*)` })
      .from(schema.events)
      .groupBy(schema.events.name);
    const byName = Object.fromEntries(counts.map((c) => [c.name, Number(c.n)]));
    const [projectRow] = await db
      .select({
        total: sql<number>`count(*)`,
        unlocked: sql<number>`sum(case when ${schema.projects.unlocked} then 1 else 0 end)`,
      })
      .from(schema.projects);
    const [paidRow] = await db
      .select({ n: sql<number>`count(*)` })
      .from(schema.payments)
      .where(eq(schema.payments.status, "approved"));
    const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 1000) / 10 : 0);
    const views = byName.page_view ?? 0;
    const started = byName.editor_started ?? 0;
    const modal = byName.unlock_modal_opened ?? 0;
    return {
      counts: byName,
      conversion: {
        viewToEditor: pct(started, views),
        editorToModal: pct(modal, started),
        modalToUnlock: pct(projectRow ? Number(projectRow.unlocked ?? 0) : 0, modal),
      },
      projects: { total: Number(projectRow?.total ?? 0), unlocked: Number(projectRow?.unlocked ?? 0) },
      approvedPayments: Number(paidRow?.n ?? 0),
    };
  }),
};
