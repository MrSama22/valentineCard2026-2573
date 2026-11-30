import type { RouterClient } from "@orpc/server";
import { createApp } from "./__core/app";
import { ping } from "./routes/ping";
import { projects } from "./routes/projects";
import { payments } from "./routes/payments";
import { analytics } from "./routes/analytics";
import { mercadoPagoWebhook } from "./lib/mp-webhook";
import { auth } from "./auth";

// API features are oRPC procedures, one file per feature in ./routes/.
export const router = {
  ping,
  projects,
  payments,
  analytics,
};

export type AppRouter = typeof router;
/** Typed client for the router, used by the web and mobile api clients. */
export type AppRouterClient = RouterClient<AppRouter>;

const app = createApp(router);

// Plain HTTP routes: the Better Auth handler and the Mercado Pago webhook.
app.on(["GET", "POST"], "/api/auth/*", (c) => auth.handler(c.req.raw));
app.post("/api/webhooks/mercadopago", (c) => mercadoPagoWebhook(c));

export default app;
