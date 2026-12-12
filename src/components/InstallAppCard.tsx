import { Link } from "@tanstack/react-router";
import { ArrowDownToLine, ArrowRight, Smartphone } from "lucide-react";
import { usePwaInstall } from "@/components/PwaProvider";

export function InstallAppCard() {
  const pwa = usePwaInstall();
  if (!pwa?.ready || pwa.installed) return null;
  return <section className="mb-6 flex min-w-0 flex-wrap items-center gap-3 rounded-2xl border border-primary/20 bg-primary/5 p-3 sm:p-4" aria-label="Instale a Eternal">
    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Smartphone className="h-6 w-6" aria-hidden /></span>
    <div className="min-w-0 flex-1 basis-36"><h2 className="text-sm font-bold">A Eternal, sempre com você.</h2><p className="mt-1 text-xs text-muted-foreground">Adicione o aplicativo à sua tela inicial. Sem precisar de uma loja de apps.</p></div>
    <Link to="/instalar" className="gradient-eternal inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-primary-foreground"><ArrowDownToLine className="h-4 w-4" aria-hidden /> Instalar app <ArrowRight className="h-3.5 w-3.5" aria-hidden /></Link>
  </section>;
}
