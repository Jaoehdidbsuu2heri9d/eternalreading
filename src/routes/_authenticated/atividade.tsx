import { createFileRoute, Link, useLocation } from "@tanstack/react-router";
import { Archive, ChartNoAxesCombined, Users, Orbit } from "lucide-react";
import { useSession } from "@/hooks/useAuth";
import { Legacy } from "@/components/era/Legacy";
import { CommunityHub, Trends } from "@/components/era/Community";
import "@/components/era/era.css";

export const Route = createFileRoute("/_authenticated/atividade")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Primeira Era — Eternal Reading" }] }),
  component: FirstEra,
});
const tabs = [
  ["legado", "Legado", "O fim da primeira era", Archive],
  ["trends", "Trends", "O que a Eternal está lendo", ChartNoAxesCombined],
  ["social", "Social", "Comunidade Eternal", Users],
  ["prestigio", "Ascensão", "Além do nível 100", Orbit],
] as const;
function FirstEra() {
  const { user } = useSession(),
    hash = useLocation({ select: (s) => s.hash });
  const [tab, , title] = tabs.find((t) => t[0] === hash) ?? tabs[0];
  if (!user) return null;
  return (
    <div className="epoch">
      <header>
        <small>ETERNAL READING · PRIMEIRA ERA</small>
        <h1>{title}</h1>
      </header>
      <nav aria-label="Primeira era">
        {tabs.map(([id, name, , Icon]) => (
          <Link
            key={id}
            to="/atividade"
            hash={id}
            activeOptions={{ includeHash: true }}
            aria-current={id === tab ? "page" : undefined}
            data-on={id === tab}
          >
            <Icon size={18} />
            {name}
          </Link>
        ))}
      </nav>
      <div className="epoch-view" key={user.id + tab}>
        {tab === "trends" ? (
          <Trends uid={user.id} />
        ) : tab === "social" ? (
          <CommunityHub uid={user.id} />
        ) : (
          <Legacy uid={user.id} prestige={tab === "prestigio"} />
        )}
      </div>
    </div>
  );
}
