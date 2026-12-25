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
  const domain = domainFor(slug, "badge");
  if (!domain) return null;
  return (
    <span
      aria-hidden
      data-domain={domain}
      className={standalone ? "domain-crest" : "domain-crest domain-pin"}
      style={{ width: size, height: size }}
    >
      <SupremeInsignia house={domain} />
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
  const domain = domainFor(slug, "theme");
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
