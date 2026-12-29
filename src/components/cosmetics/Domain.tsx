import {starColors} from "../era/StarSeal";
import { BookOpen, MessageCircle, Home } from "lucide-react";
import { usePerformance } from "@/components/PerformanceProvider";
import { goldNames, domainFor, type Domain } from "@/lib/supreme";
import { SupremeInsignia } from "./SupremeArt";
import "./domains.css";

const signatures = {
  ...goldNames,
  rosal: "Luar das Rosas",
  glacio: "Dragão de Safira",
  fenix: "Fênix da Alvorada",
  jubileu: "Clube Eterno · 3 anos",
  umbra: "Monarca do Abismo",
  volta: "Alcateia Neon",
  corvus: "Corte dos Corvos",
  lyra: "Arqueira Celeste",
  tora: "Tigre do Poente",
};

export function DomainBadge({
  slug,
  size,
  standalone = false,
}: {
  slug?: string | null | undefined;
  size: number;
  standalone?: boolean;
}) {
  if(/^era-star-[1-5]-badge$/.test(slug??"")){
    const n=Number(slug!.split("-")[2])
    return <span className={standalone?"domain-crest":"domain-crest domain-pin"} style={{width:size,height:size,color:starColors[n-1]}} aria-hidden>
    <svg viewBox="0 0 50 50" fill="currentColor" stroke="#1f112c"><path d="M25 2 46 10 42 34 25 48 8 34 4 10Z"/><path fill="#271436" d="M25 6 30 18 41 21 30 25 25 38 20 25 9 21 20 18Z"/>
    {Array.from({length:n},(_,i)=><circle key={i} cx={25+5*(i-(n-1)/2)} cy="33" r="2" fill="white"/>)}</svg></span>
  }
  const domain = slug === "first-dawn-badge" ? "dawn" : domainFor(slug, "badge");
  if (!domain) return null;
  return (
    <span
      aria-hidden
      data-domain={domain}
      className={standalone ? "domain-crest" : "domain-crest domain-pin"}
      style={{ width: size, height: size }}
    >
      {domain === "dawn" ? (
        <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2">
          <path fill="#622caf" d="M24 3 41 10 38 30 24 44 10 30 7 10Z" />
          <path fill="#ffe09c" d="m13 16 7 5 4-10 4 10 7-5-4 12H17Z" />
          <path d="M19 32h10l-5 5Z" />
        </svg>
      ) : <SupremeInsignia house={domain} />}
    </span>
  );
}

export function DomainSignature({ domain }: { domain: Domain }) {
  const { mode, ready, reducedMotion, frameMotion, hidden } = usePerformance();
  return (
    <span
      data-domain={domain}
      data-running={ready && !hidden && !reducedMotion && mode !== "light" && frameMotion !== "off"}
      className="domain-signature"
    >
      <SupremeInsignia house={domain} />
      <span>
        <small>{domain === "umbra" ? "Eternal Presence" : "Domínio completo"}</small>
        {signatures[domain]}
      </span>
    </span>
  );
}

export function DomainPreview({ slug }: { slug?: string | null | undefined }) {
  const domain = slug === "first-dawn-theme" ? "dawn" : domainFor(slug, "theme");
  if (!domain) return null;
  return (
    <div className="domain-sample" data-domain={domain} aria-label="Prévia do tema">
      <div className="domain-chrome">
        <Home size={16} aria-hidden />
        Menu <BookOpen size={16} aria-hidden />
        Leitor
        <MessageCircle size={16} aria-hidden />
      </div>
      <div className="domain-sample-track">
        <span className="domain-progress" />
      </div>
      <span className="domain-bubble" data-domain={domain}>
        Vamos ler juntos?
      </span>
    </div>
  );
}
