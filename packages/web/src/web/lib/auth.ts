import { createAuthClient } from "better-auth/react";
import { managedAuthClient } from "@runablehq/managed-auth/client";

/**
 * Inside Runable the app uses the platform's managed Google sign-in.
 * On any other host, set VITE_AUTH_MODE=google (and GOOGLE_CLIENT_ID/SECRET on the server)
 * and the app talks to Google directly.
 */
export const isManagedAuth = import.meta.env.VITE_AUTH_MODE !== "google";

// Both Runable values are injected into the app env and exposed to the browser by Vite.
export const authClient = createAuthClient({
  baseURL: window.location.origin,
  basePath: "/api/auth",
  plugins: isManagedAuth
    ? [
        managedAuthClient({
          applicationId: import.meta.env.VITE_APPLICATION_ID,
          issuer: import.meta.env.VITE_RUNABLE_AUTH_ISSUER,
        }),
      ]
    : [],
});

export type SignInError = { code?: string; message?: string } | null;

/** Starts Google sign-in with whichever provider this deployment is configured for. */
export async function signInWithGoogle(): Promise<{ error: SignInError }> {
  if (isManagedAuth) {
    const result = await authClient.managedAuth.signIn({ provider: "google" });
    return { error: result.error ? { code: result.error.code, message: result.error.message } : null };
  }

  const result = await authClient.signIn.social({
    provider: "google",
    callbackURL: `${window.location.origin}/`,
  });
  return { error: result.error ? { code: result.error.code, message: result.error.message } : null };
}
