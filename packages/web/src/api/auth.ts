import { betterAuth, type BetterAuthOptions } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { expo } from "@better-auth/expo";
import { runableManagedAuth } from "@runablehq/managed-auth/server";
import { db } from "./database";

const googleClientId = process.env.GOOGLE_CLIENT_ID;
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;
/** Outside Runable, a Google OAuth client replaces the platform's managed sign-in. */
const useGoogle = Boolean(googleClientId && googleClientSecret);

const base: BetterAuthOptions = {
  basePath: "/api/auth",
  baseURL: process.env.WEBSITE_URL,
  database: drizzleAdapter(db, { provider: "sqlite" }),
  emailAndPassword: { enabled: false },
  secret: process.env.BETTER_AUTH_SECRET,
  trustedOrigins: (request) => {
    const origin = request?.headers.get("origin");
    return origin ? [origin] : ["*"];
  },
  user: {
    additionalFields: {
      role: { type: "string", defaultValue: "user", input: false },
    },
  },
};

/** Managed sign-in only mounts when Runable injected its credentials (it throws otherwise). */
const managedPlugins =
  process.env.APPLICATION_ID && process.env.VITE_RUNABLE_AUTH_ISSUER
    ? runableManagedAuth({
        applicationId: process.env.APPLICATION_ID,
        issuer: process.env.VITE_RUNABLE_AUTH_ISSUER,
      })
    : [];

export const auth = useGoogle
  ? betterAuth({
      ...base,
      socialProviders: {
        google: { clientId: googleClientId!, clientSecret: googleClientSecret! },
      },
      plugins: [expo()],
    })
  : betterAuth({
      ...base,
      plugins: [...managedPlugins, expo()],
    });
