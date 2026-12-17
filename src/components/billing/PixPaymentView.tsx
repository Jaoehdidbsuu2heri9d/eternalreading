import { useRef, useState } from "react";
import { Check, Clock3, Copy, QrCode, RefreshCw, ShieldCheck } from "lucide-react";
import { Button } from "@/components/common/EButton";
import { formatBRL } from "@/lib/billing-ui";
import type { PixCharge } from "@/lib/billing/pix-types";

export type PixViewState = "loading" | "error" | "empty" | "awaiting" | "confirmed" | "closed" | "expired";
type Props = {
  donation?: boolean;
  charge: PixCharge | null;
  state: PixViewState;
  busy: boolean;
  error: string | null;
  onRefresh: () => void;
  onCheck: () => void;
  onClose: () => void;
};

export function PixPaymentView({ donation, charge, state, busy, error, onRefresh, onCheck, onClose }: Props) {
  const field = useRef<HTMLTextAreaElement>(null);
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "manual">("idle");
  async function copy() {
    if (!charge || state !== "awaiting") return;
    try {
      await navigator.clipboard.writeText(charge.payload);
      setCopyStatus("copied");
    } catch {
      field.current?.focus();
      field.current?.select();
      setCopyStatus("manual");
    }
  }
  if (state === "confirmed") return <div className="space-y-4 py-4 text-center">
    <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-500/10 text-emerald-400"><Check className="h-7 w-7" aria-hidden/></div>
    <div role="status"><h3 className="text-xl font-bold">Pagamento confirmado</h3><p className="mt-2 text-sm text-muted-foreground">{donation ? "Obrigado por apoiar a Eternal! Sua contribuição foi confirmada." : "O servidor registrou a confirmação do Asaas. Confira seu plano em Minha assinatura."}</p></div>
    <Button type="button" className="w-full" onClick={onClose}>Concluir</Button>
  </div>;
  if (state !== "awaiting" || !charge) return <div className="space-y-4 py-4">
    <div role={state === "error" ? "alert" : "status"} className="min-w-0 text-center">
      <QrCode className="mx-auto mb-3 h-9 w-9 text-muted-foreground" aria-hidden/>
      <h3 className="text-lg font-bold">{state === "loading" ? "Buscando sua cobrança" : state === "empty" ? "Nenhum Pix em aberto" : state === "closed" ? "Cobrança encerrada" : state === "expired" ? "Código Pix expirado" : "Não foi possível carregar o Pix"}</h3>
      <p className="mt-2 break-words text-sm text-muted-foreground">{error || (state === "loading" ? "Consultando o pagamento existente no Asaas." : donation && (state === "empty" || state === "closed") ? "Confira o status em Minhas contribuições. Não pague novamente se já enviou o Pix." : state === "empty" ? "Não encontramos uma cobrança pendente. Confira o status em Minha assinatura." : state === "closed" ? "Não utilize o código anterior. Confira sua assinatura." : "Atualize para consultar a mesma cobrança, sem criar outra.")}</p>
    </div>
    {state !== "loading" && state !== "closed" && <Button type="button" className="w-full" variant="secondary" disabled={busy} onClick={onRefresh}><RefreshCw className="h-4 w-4" aria-hidden/> Atualizar Pix</Button>}
    <Button type="button" className="w-full" variant="ghost" onClick={onClose}>Voltar</Button>
  </div>;
  return <div className="min-w-0 space-y-4">
    <div className="border-y border-border py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><p className="text-xs text-muted-foreground">Valor desta cobrança</p><p className="mt-1 text-3xl font-bold tabular-nums">{formatBRL(charge.amountCents)}</p></div>
        <span role="status" className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Clock3 className="h-4 w-4" aria-hidden/> Aguardando pagamento</span>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Vencimento: {charge.dueDate.split("-").reverse().join("/")}</p>
    </div>
    <div className="flex flex-col items-center gap-3">
      <div className="w-full max-w-[208px] rounded-xl bg-white p-3">
        <img src={"data:image/png;base64," + charge.encodedImage} alt="QR Code Pix da cobrança" width={184} height={184} className="aspect-square h-auto w-full object-contain"/>
      </div>
      <p className="text-center text-sm text-muted-foreground">Escaneie com o app do seu banco ou copie o código abaixo. Confira o valor e o recebedor no banco antes de confirmar.</p>
    </div>
    <div className="space-y-2">
      <label htmlFor="subscription-pix-payload" className="block text-sm font-semibold">Pix Copia e Cola</label>
      <textarea id="subscription-pix-payload" ref={field} readOnly value={charge.payload} rows={2} onFocus={event => event.currentTarget.select()} className="w-full resize-none break-all rounded-lg border border-border bg-secondary px-3 py-2 font-mono text-xs text-foreground focus-visible:ring-2 focus-visible:ring-ring"/>
      <Button type="button" className="w-full" onClick={() => void copy()}>{copyStatus === "copied" ? <Check className="h-4 w-4" aria-hidden/> : <Copy className="h-4 w-4" aria-hidden/>}{copyStatus === "copied" ? "Código copiado" : "Copiar código Pix"}</Button>
      <p role="status" className="text-xs text-muted-foreground">{copyStatus === "manual" ? "Código selecionado. Use a opção Copiar do dispositivo." : copyStatus === "copied" ? "Cole o código no Pix Copia e Cola do banco." : donation ? "Contribuição única, sem renovação automática." : "Não é débito automático. Você paga uma nova cobrança a cada mês."}</p>
    </div>
    <p className="text-xs text-muted-foreground">QR Code válido até {new Date(charge.expiresAt).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}.</p>
    {error && <p role="alert" className="break-words text-sm text-destructive">{error}</p>}
    <Button type="button" variant="outline" className="w-full" disabled={busy} onClick={onCheck}>{busy ? "Consultando…" : "Já paguei — verificar"}</Button>
    <div className="flex items-start gap-2 border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden/><span>Pagamento processado pelo Asaas. {donation ? "Sua contribuição não altera a assinatura." : "Os benefícios só são liberados após a confirmação do servidor."}</span></div>
  </div>;
}
