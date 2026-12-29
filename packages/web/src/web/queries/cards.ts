import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { client, orpc } from "../lib/api";

// Card data hooks. Components call these, never the client directly.

export function useMyCards(enabled: boolean) {
  return useQuery({ ...orpc.projects.mine.queryOptions(), enabled });
}

export function useReferralStatus(enabled: boolean) {
  return useQuery({ ...orpc.projects.referralStatus.queryOptions(), enabled });
}

/** Polls every 3 s until the card is unlocked (used after returning from Mercado Pago). */
export function useCardStatus(id: string | null, poll: boolean) {
  return useQuery({
    queryKey: ["projects", "status", id],
    enabled: !!id,
    queryFn: () => client.projects.status({ id: id! }),
    refetchInterval: (q) => (poll && !q.state.data?.unlocked ? 3000 : false),
  });
}

export function usePublicCard(slug: string) {
  return useQuery(orpc.projects.getPublic.queryOptions({ input: { slug } }));
}

export function useSaveCard() {
  const qc = useQueryClient();
  return useMutation({
    ...orpc.projects.save.mutationOptions(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: orpc.projects.mine.queryKey() });
    },
  });
}

export function useDeleteCard() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => client.projects.remove({ id }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: orpc.projects.mine.queryKey() });
    },
  });
}

export function useCheckout() {
  return useMutation({
    mutationFn: (projectId: string) => client.payments.checkout({ projectId }),
  });
}

export function useAdminFunnel(enabled: boolean) {
  return useQuery({ ...orpc.analytics.funnel.queryOptions(), enabled, retry: false });
}

export function usePrice() {
  return useQuery(orpc.payments.price.queryOptions());
}

/** Signed in: the price that applies to this person and their referral progress. */
export function useMyPrice(enabled: boolean) {
  return useQuery({ ...orpc.payments.myPrice.queryOptions(), enabled });
}
