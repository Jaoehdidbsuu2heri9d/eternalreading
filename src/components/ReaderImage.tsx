import {compactPage} from "@/lib/compact-pages";
import { signal } from "@/lib/reader-health";
import { memo, useEffect, useRef, useState } from "react";
import { AlertTriangle, ImageIcon, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/common/EButton";
import { useNearViewport } from "@/hooks/use-near-viewport";

type Page = { id: string; page_number: number; image_url: string };

/** Keep the measured page rectangle, not the decoded image, outside the reading window. */
export const ReaderImage = memo(function ReaderImage({ page, chapterId, light, economy = false, eager, refreshPage, compact = false, compactMemory = false }: {
  compact?:boolean; chapterId?: string; light?: boolean; economy?: boolean; page: Page; eager: boolean; refreshPage: (pageId: string) => Promise<string>; compactMemory?: boolean;
}) {
  const { ref, near } = useNearViewport<HTMLDivElement>(economy ? "100px 0px 280px" : light ? "520px 0px" : "1200px 0px", false, compactMemory);
  const [override, setOverride] = useState<{ original: string; url: string } | null>(null);
  const src = override?.original === page.image_url ? override.url : page.image_url;
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<"loading" | "loaded" | "error">("loading");
  const [retrying, setRetrying] = useState(false);
  const [ratio, setRatio] = useState("2 / 3");
  const mounted = !compactMemory || near || eager;

  const [resource,setResource]=useState<{src:string;url:string;attempt:number}|null>(null);
  useEffect(()=>{
    if(!mounted||!compact)return;
    const ctrl=new AbortController();
    let local="";
    void fetch(src,{signal:ctrl.signal,referrerPolicy:"no-referrer"})
      .then(async res=>{
        if(!res.ok) throw new Error();
        const blob=await compactPage(await res.blob(),ctrl.signal);
        if(ctrl.signal.aborted)return;
        local=URL.createObjectURL(blob);
        setResource({src,url:local,attempt});
      }).catch(()=>{if(!ctrl.signal.aborted)setResource({src,url:src,attempt});});
    return ()=>{ctrl.abort();if(local)URL.revokeObjectURL(local);setResource(null)};
  },[mounted,compact,src,attempt]);
  const image=compact ? (resource?.src===src&&resource.attempt===attempt?resource.url:null) : src;

  // One automatic retry per failed page, only while it is close to the viewport.
  const retried = useRef(false);
  useEffect(() => {
    if (!mounted || status !== "error" || retried.current || retrying) return;
    const recover = () => {
      if (!navigator.onLine || retried.current) return;
      retried.current = true;
      setStatus("loading");
      setAttempt(n => n + 1);
    };
    window.addEventListener("online", recover);
    const timer = window.setTimeout(recover, 1800);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("online", recover);
    };
  }, [mounted, status, retrying]);

  async function retry() {
    retried.current = true;
    setRetrying(true);
    try {
      const url = await refreshPage(page.id);
      setOverride({ original: page.image_url, url });
      setStatus("loading");
      setAttempt((value) => value + 1);
    } catch { setStatus("error"); }
    finally { setRetrying(false); }
  }

  return (
    <div ref={ref} data-reader-page={page.id} data-reader-loaded={status === "loaded" ? "true" : "false"}
      className="relative w-full min-w-0 bg-[#131218]" style={{ aspectRatio: ratio }}>
      {mounted && image && status !== "error" && <img key={attempt} src={image} alt={`Página ${page.page_number}`}
        loading={eager || compactMemory ? "eager" : "lazy"} decoding="async" fetchPriority={eager ? "high" : "auto"}
        className={`absolute inset-0 h-full w-full object-contain ${status === "loaded" ? "" : "opacity-0"}`}
        onLoad={(event) => {
          const { naturalWidth, naturalHeight } = event.currentTarget;
          if (naturalWidth && naturalHeight) setRatio(naturalWidth + " / " + naturalHeight);
          setStatus("loaded");
        }}
        onError={() => {setStatus("error");if(chapterId)signal("image",chapterId,page.page_number);}} />}
      {status !== "error" && (!mounted || status === "loading") && <div className="pointer-events-none absolute inset-0 grid place-items-center">
        <span className="flex items-center gap-2 text-xs text-zinc-500"><ImageIcon className="h-4 w-4" aria-hidden /> Página {page.page_number}</span>
      </div>}
      {status === "error" && <div className="absolute inset-0 grid place-items-center p-3">
        <div role="alert" className="w-full max-w-xs rounded-2xl border border-white/10 bg-[#1b1823] p-4 text-center">
          <AlertTriangle className="mx-auto h-6 w-6 text-amber-300" aria-hidden />
          <p className="mt-2 font-semibold text-white">Página {page.page_number} não carregou</p>
          <p className="mt-1 text-xs text-zinc-400">Confira sua conexão e tente novamente.</p>
          <Button type="button" size="sm" variant="secondary" className="mt-3" onClick={() => void retry()} disabled={retrying}>
            {retrying ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <RefreshCw className="h-4 w-4" aria-hidden />}
            {retrying ? "Recarregando..." : "Recarregar página"}
          </Button>
        </div>
      </div>}
    </div>
  );
});
