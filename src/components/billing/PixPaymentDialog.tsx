import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { getSubscriptionPix, checkSubscriptionPix } from "@/lib/billing.functions";
import { getDonationPix } from "@/lib/donations.functions";
import type { PixWatchState } from "@/lib/billing/pix-types";
import { PixPaymentView, type PixViewState } from "./PixPaymentView";

type PixTarget = { userId: string; onClose: () => void } & (
  | { subscriptionId: string; paymentId?: string | null; donationId?: never }
  | { donationId: string; subscriptionId?: never; paymentId?: never }
);

export function PixPaymentDialog({ subscriptionId, donationId, userId, paymentId: requestedPaymentId = null, onClose }: PixTarget) {
  const donationPix = useServerFn(getDonationPix);
  const getPix = useServerFn(getSubscriptionPix);
  const checkPix = useServerFn(checkSubscriptionPix);
  const queryClient = useQueryClient();
  const [now, setNow] = useState(Date.now);
  const [notice, setNotice] = useState<string | null>(null);
  const qr = useQuery({
    queryKey: donationId ? ["donation-pix", userId, donationId] : ["subscription-pix", userId, subscriptionId, requestedPaymentId],
    queryFn: () => donationId !== undefined
      ? donationPix({ data: { donationId, checkOnly: false } })
      : getPix({ data: { subscriptionId, ...(requestedPaymentId ? { paymentId: requestedPaymentId } : {}) } }),
    staleTime: Infinity, gcTime: 0, retry: false, refetchOnWindowFocus: false, refetchOnReconnect: false,
  });
  const charge = qr.data?.kind === "ready" ? qr.data.charge : null;
  const paymentId = charge?.paymentId;
  const watch = useQuery({
    queryKey: donationId ? ["donation-pix-status", userId, donationId, qr.dataUpdatedAt] : ["subscription-pix-status", userId, subscriptionId, paymentId],
    enabled: donationId ? qr.isSuccess : !!paymentId,
    queryFn: async (): Promise<PixWatchState> => {
      if (donationId !== undefined) {
        const row = await supabase.from("donations").select("status").eq("user_id", userId)
          .eq("provider", "asaas_live").eq("id", donationId).maybeSingle();
        if (row.error) throw row.error;
        return row.data?.status === "confirmed" ? "confirmed" : row.data?.status === "pending" ? "awaiting" : "closed";
      }
      const [payment, sub] = await Promise.all([
        supabase.from("payments").select("status").eq("user_id", userId).eq("subscription_id", subscriptionId).eq("provider", "asaas").eq("external_id", paymentId!).maybeSingle(),
        supabase.from("subscriptions").select("status, cancel_at_period_end").eq("id", subscriptionId).eq("user_id", userId).eq("provider", "asaas").maybeSingle(),
      ]);
      if (payment.error) throw payment.error;
      if (sub.error) throw sub.error;
      if (!sub.data) return "closed";
      if (["RECEIVED", "CONFIRMED"].includes(payment.data?.status ?? "")) return "confirmed";
      if (["REFUNDED", "CHARGEBACK_REQUESTED", "CHARGEBACK_DISPUTE", "DELETED"].includes(payment.data?.status ?? "") || sub.data.cancel_at_period_end || !["pending", "active", "past_due"].includes(sub.data.status)) return "closed";
      return "awaiting";
    },
    refetchInterval: query => query.state.data && query.state.data !== "awaiting" ? false : 5000,
    refetchIntervalInBackground: false, gcTime: 0, retry: 1,
  });
  useEffect(() => {
    if (!charge || watch.data === "confirmed" || watch.data === "closed") return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [charge, watch.data]);
  useEffect(() => {
    if (donationId) {
      if (watch.data === "confirmed" || watch.data === "closed") {
        void queryClient.invalidateQueries({ queryKey: ["my-donations", userId] });
        void queryClient.invalidateQueries({ queryKey: ["hall-of-fame"] });
      }
      return;
    }
    if (watch.data !== "confirmed") return;
    void queryClient.invalidateQueries({ queryKey: ["profile", userId] });
    void queryClient.invalidateQueries({ queryKey: ["my-subscription", userId] });
  }, [watch.data, queryClient, userId, donationId]);
  const check = useMutation({
    mutationFn: async () => {
      if (donationId !== undefined) {
        await donationPix({ data: { donationId, checkOnly: true } });
        return;
      }
      if (!paymentId) throw new Error("Nenhuma cobrança selecionada.");
      await checkPix({ data: { subscriptionId, paymentId } });
    },
    onSuccess: async () => {
      const result = await watch.refetch();
      if (result.isError) setNotice("Não foi possível atualizar o status. Tente novamente.");
      else if (result.data === "awaiting") setNotice("O pagamento ainda não foi confirmado. Não pague novamente se já enviou o Pix.");
      else setNotice(null);
    },
    onError: () => setNotice("Não foi possível consultar o pagamento. Tente novamente em instantes."),
  });
  const state: PixViewState = watch.data === "confirmed" ? "confirmed" : watch.data === "closed" ? "closed"
    : qr.isFetching ? "loading" : qr.isError ? "error" : qr.data?.kind === "empty" ? "empty"
    : !charge || watch.isPending ? "loading" : watch.isError ? "error"
    : Math.max(now, qr.dataUpdatedAt) >= Date.parse(charge.expiresAt) ? "expired" : "awaiting";
  const error = qr.isError ? (qr.error instanceof Error ? qr.error.message : "Não foi possível consultar o Pix.") : watch.isError ? "Não foi possível verificar sua cobrança. Atualize o Pix." : notice;
  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
    <DialogContent className="max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-md overflow-y-auto rounded-2xl p-4 sm:p-6">
      <DialogHeader className="pr-7 text-left">
        <DialogTitle className="text-xl">Pagar com Pix</DialogTitle>
        <DialogDescription>{donationId ? "Apoie a Eternal · contribuição única" : "Assinatura Eternal · pagamento seguro"}</DialogDescription>
      </DialogHeader>
      <PixPaymentView donation={!!donationId} key={paymentId ?? "empty"} charge={charge} state={state} busy={check.isPending || qr.isFetching} error={error}
        onRefresh={() => { setNotice(null); void qr.refetch(); if (paymentId) void watch.refetch(); }}
        onCheck={() => { setNotice(null); check.mutate(); }} onClose={onClose}/>
    </DialogContent>
  </Dialog>;
}
