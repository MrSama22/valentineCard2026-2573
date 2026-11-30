import { authClient } from "./auth";

// Finish a returning managed sign-in before the app mounts. Top-level await makes
// main.tsx wait for it; a no-op when there is no pending sign-in.
try {
  await authClient.managedAuth.handleRedirect();
} catch (err) {
  console.error("Sign-in redirect failed", err);
}
