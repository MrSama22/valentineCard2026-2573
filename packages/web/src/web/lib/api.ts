import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import { createTanstackQueryUtils } from "@orpc/tanstack-query";
import type { AppRouterClient } from "../../api";
import { authClient, isManagedAuth } from "./auth";

const link = new RPCLink({
  url: `${window.location.origin}/api/rpc`,
  headers: () => {
    // Managed sign-in only exists inside Runable. Other hosts use the session cookie,
    // so do not call the managed-auth token endpoint (it would 404 on every request).
    if (!isManagedAuth) return {};
    const token = authClient.managedAuth.getToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  },
});

/** Direct typed client: await client.projects.mine() */
export const client: AppRouterClient = createORPCClient(link);

/** TanStack Query helpers: useQuery(orpc.projects.mine.queryOptions()) */
export const orpc = createTanstackQueryUtils(client);
