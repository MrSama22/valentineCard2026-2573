import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { base } from "../__core/app";
import { authed } from "../middleware/auth";
import { db } from "../database";
import * as schema from "../database/schema";
import { currentPriceCop, LAUNCH_PRICE_COP, STANDARD_PRICE_COP } from "../lib/pricing";
import { createPreference } from "../lib/mercadopago";

export const payments = {
  /** Public: the price a new unlock would cost right now, shown before sign-in and checkout. */
  price: base.handler(async () => {
    const amountCop = await currentPriceCop();
    return { amountCop, standardCop: STANDARD_PRICE_COP, launch: amountCop === LAUNCH_PRICE_COP };
  }),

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
      if (project.unlocked) return { alreadyUnlocked: true as const };

      const amountCop = await currentPriceCop();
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
