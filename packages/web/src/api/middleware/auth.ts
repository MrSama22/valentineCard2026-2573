import { ORPCError } from "@orpc/server";
import { base } from "../__core/app";
import { auth } from "../auth";

/** Optional auth: context.user is the session user or null. */
export const withUser = base.use(async ({ context, next }) => {
  const session = await auth.api.getSession({ headers: context.headers });
  return next({
    context: { user: session?.user ?? null, session: session?.session ?? null },
  });
});

/** Signed-in only: context.user is non-null. */
export const authed = base.use(async ({ context, next }) => {
  const session = await auth.api.getSession({ headers: context.headers });
  if (!session) throw new ORPCError("UNAUTHORIZED");
  return next({ context: { user: session.user, session: session.session } });
});

/** Admin only: role is stored on the user row, which callers cannot set. */
export const admin = authed.use(async ({ context, next }) => {
  if ((context.user as { role?: string }).role !== "admin") throw new ORPCError("FORBIDDEN");
  return next();
});
