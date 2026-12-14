import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDownToLine, CheckCircle2, Monitor, ShieldCheck, Smartphone, Wifi, WifiOff } from "lucide-react";
import { Button } from "@/components/common/EButton";
import { usePwaInstall } from "@/components/PwaProvider";

export const Route = createFileRoute("/_authenticated/instalar")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Instalar aplicativo — Eternal Reading" }, { name: "description", content: "Leve a Eternal Reading para sua tela inicial." }] }),
  component: InstallPage,
});

const instructions = {
  ios: ["Abra o site no Safari.", "Toque em Compartilhar (ou Mais > Compartilhar).", "Escolha Adicionar à Tela de Início.", "Ative Abrir como App da Web, se aparecer, e toque em Adicionar."],
  android: ["Abra a Eternal no Chrome ou em outro navegador compatível.", "Abra o menu de três pontos do navegador.", "Escolha Instalar app ou Adicionar à tela inicial e confirme."],
  desktop: ["Abra a Eternal no Chrome ou Edge.", "Procure o ícone de instalação na barra de endereços ou no menu do navegador.", "Escolha Instalar Eternal Reading e confirme. No Safari do Mac, use Arquivo > Adicionar ao Dock, quando disponível."],
};

function InstallPage() {
  const pwa = usePwaInstall();
  return <div className="mx-auto w-full min-w-0 max-w-3xl px-3 pb-12 pt-5 sm:px-6 sm:pt-8">
    <header className="overflow-hidden rounded-[1.5rem] border border-primary/25 bg-gradient-to-br from-card via-card to-primary/10 p-5 sm:p-8">
      <div className="flex flex-wrap items-center gap-4"><img src="/pwa/icon-192.png" alt="Ícone Eternal Reading" width={88} height={88} className="h-[88px] w-[88px] shrink-0 rounded-2xl shadow-xl" /><div className="min-w-0 flex-1 basis-36"><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-primary">Eternal App</p><h1 className="mt-1 text-2xl font-black sm:text-4xl">Sua jornada, a um toque.</h1><p className="mt-2 text-sm text-muted-foreground">Instale a Eternal Reading como aplicativo no seu dispositivo.</p></div></div>
      {!pwa?.ready ? <p role="status" className="mt-5 text-sm text-muted-foreground">Verificando seu navegador...</p> : pwa.installed ? <p role="status" className="mt-5 flex items-center gap-2 text-sm font-semibold text-emerald-400"><CheckCircle2 className="h-5 w-5" /> Você já está usando a Eternal instalada.</p>
        : pwa.embedded ? <div className="mt-5 space-y-3"><p className="text-sm text-muted-foreground">A prévia está dentro de outra página. Abra o site em uma aba própria para instalar.</p><a href="/instalar" target="_blank" rel="noopener noreferrer" className="gradient-eternal inline-flex min-h-11 items-center rounded-xl px-4 text-sm font-semibold text-primary-foreground">Abrir em nova aba</a></div>
        : pwa.canPrompt ? <Button type="button" className="mt-5 w-full sm:w-auto" disabled={pwa.prompting || !pwa.online} onClick={() => void pwa.requestInstall()}><ArrowDownToLine className="h-5 w-5" />{pwa.prompting ? "Abrindo instalação..." : "Instalar Eternal Reading"}</Button>
        : <p className="mt-5 rounded-xl border border-border bg-background/40 p-3 text-sm text-muted-foreground">A instalação direta depende do navegador. Use o passo a passo abaixo se o botão nativo não estiver disponível.</p>}
      {pwa?.notice && <p role="status" className="mt-3 text-sm text-muted-foreground">{pwa.notice}</p>}
      {pwa?.ready && !pwa.online && <p role="status" className="mt-3 flex items-center gap-2 text-sm text-amber-300"><WifiOff className="h-4 w-4" /> Conecte-se à internet antes de instalar.</p>}
    </header>
    {pwa?.ready && !pwa.installed && <section className="mt-5 rounded-2xl border border-border bg-card p-5 sm:p-6">
      <h2 className="flex items-center gap-2 text-lg font-bold">{pwa.platform === "desktop" ? <Monitor className="h-5 w-5 text-primary" /> : <Smartphone className="h-5 w-5 text-primary" />} Como instalar {pwa.platform === "ios" ? "no iPhone ou iPad" : pwa.platform === "android" ? "no Android" : "no computador"}</h2>
      <ol className="mt-4 space-y-3">{instructions[pwa.platform].map((step, index) => <li key={step} className="flex gap-3 text-sm"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary/10 font-bold text-primary">{index + 1}</span><span className="min-w-0 pt-1">{step}</span></li>)}</ol>
    </section>}
    <section className="mt-5 grid gap-3 sm:grid-cols-2">
      <div className="rounded-2xl border border-border bg-card p-4"><ShieldCheck className="h-6 w-6 text-primary" /><h2 className="mt-2 font-bold">Sua conta continua protegida</h2><p className="mt-1 text-sm text-muted-foreground">O aplicativo usa o mesmo login, biblioteca e progresso. O navegador pode solicitar login novamente.</p></div>
      <div className="rounded-2xl border border-border bg-card p-4"><Wifi className="h-6 w-6 text-primary" /><h2 className="mt-2 font-bold">Leitura conectada</h2><p className="mt-1 text-sm text-muted-foreground">Capítulos precisam de internet. Não armazenamos obras nem dados privados no cache do aplicativo.</p></div>
    </section>
    <p className="mt-5 text-xs text-muted-foreground">{pwa?.worker === "error" ? "O modo de reconexão não pôde ser preparado neste navegador. A instalação pode continuar pelo menu do navegador." : "Disponibilidade varia conforme navegador e dispositivo. Não é necessário baixar APK."}</p>
    <Link to="/inicio" className="mt-5 inline-flex min-h-11 items-center rounded-xl border border-border px-4 text-sm font-semibold">Voltar para a Eternal</Link>
  </div>;
}
