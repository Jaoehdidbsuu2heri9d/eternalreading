import { AppUpdate } from "./AppUpdate";
declare const __ETERNAL_BUILD__: string;
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";

type InstallPrompt = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform?: string }>;
};
type Platform = "ios" | "android" | "desktop";
type WorkerState = "idle" | "registering" | "registered" | "unavailable" | "error";
type PwaState = {
  ready: boolean; installed: boolean; embedded: boolean; platform: Platform;
  online: boolean; canPrompt: boolean; prompting: boolean; worker: WorkerState;
  notice: string; requestInstall: () => Promise<void>;
};
const PwaContext = createContext<PwaState | null>(null);

export function detectPlatform(nav: Pick<Navigator, "userAgent" | "platform" | "maxTouchPoints">): Platform {
  if (/iPhone|iPad|iPod/i.test(nav.userAgent) || (nav.platform === "MacIntel" && nav.maxTouchPoints > 1)) return "ios";
  return /Android/i.test(nav.userAgent) ? "android" : "desktop";
}

export function PwaProvider({ children }: { children: ReactNode }) {
  const promptRef = useRef<InstallPrompt | null>(null);
  const inProgress = useRef(false);
  const [ready, setReady] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [embedded, setEmbedded] = useState(false);
  const [platform, setPlatform] = useState<Platform>("desktop");
  const [online, setOnline] = useState(true);
  const [canPrompt, setCanPrompt] = useState(false);
  const [prompting, setPrompting] = useState(false);
  const [worker, setWorker] = useState<WorkerState>("idle");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    const standalone = window.matchMedia("(display-mode: standalone)");
    const fullscreen = window.matchMedia("(display-mode: fullscreen)");
    const minimal = window.matchMedia("(display-mode: minimal-ui)");
    const isStandalone = () => standalone.matches || fullscreen.matches || minimal.matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    const check = () => setInstalled((current) => current || isStandalone());
    const connection = () => setOnline(navigator.onLine);
    const onPrompt = (event: Event) => {
      if (window.top !== window.self || isStandalone()) return;
      event.preventDefault();
      promptRef.current = event as InstallPrompt;
      setCanPrompt(true);
      setNotice("");
    };
    const onInstalled = () => { promptRef.current = null; setCanPrompt(false); setInstalled(true); setNotice("Eternal instalada!"); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    window.addEventListener("online", connection);
    window.addEventListener("offline", connection);
    const media = [standalone, fullscreen, minimal];
    media.forEach((item) => item.addEventListener?.("change", check));
    queueMicrotask(() => {
      if (!active) return;
      check(); connection();
      const frame = window.top !== window.self;
      setEmbedded(frame);
      setPlatform(detectPlatform(navigator));
      setReady(true);

      // Never install a worker inside the Lovable preview iframe or during HMR.
      if (import.meta.env.PROD && !frame && window.isSecureContext && "serviceWorker" in navigator) {
        setWorker("registering");
        void navigator.serviceWorker.register("/eternal-sw.js", { scope: "/", updateViaCache: "none" })
          .then(() => { if (active) setWorker("registered"); })
          .catch((error) => { console.warn("Eternal PWA: service worker indisponível", error); if (active) setWorker("error"); });
      } else setWorker("unavailable");
    });

    return () => {
      active = false;
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
      window.removeEventListener("online", connection);
      window.removeEventListener("offline", connection);
      media.forEach((item) => item.removeEventListener?.("change", check));
    };
  }, []);

  async function requestInstall() {
    const event = promptRef.current;
    if (!event || inProgress.current || !navigator.onLine || window.top !== window.self) return;
    inProgress.current = true;
    setPrompting(true);
    setNotice("");
    try {
      // Must be invoked in the user's click handler, not after a timer or fetch.
      await event.prompt();
      const choice = await event.userChoice;
      setNotice(choice.outcome === "accepted" ? "Solicitação aceita pelo navegador. Procure a Eternal na tela inicial ou na lista de aplicativos." : "Instalação cancelada. Você pode usar o menu do navegador quando quiser.");
    } catch {
      setNotice("O navegador não abriu a instalação. Use as instruções abaixo.");
    } finally {
      // The native prompt is single-use. A future event can provide a new one.
      if (promptRef.current === event) { promptRef.current = null; setCanPrompt(false); }
      inProgress.current = false;
      setPrompting(false);
    }
  }

  return <PwaContext.Provider value={{ ready, installed, embedded, platform, online, canPrompt, prompting, worker, notice, requestInstall }}>
    {children}
    {import.meta.env.PROD && ready && online && !embedded && <AppUpdate version={__ETERNAL_BUILD__} />}
  </PwaContext.Provider>;
}
export function usePwaInstall() { return useContext(PwaContext); }
