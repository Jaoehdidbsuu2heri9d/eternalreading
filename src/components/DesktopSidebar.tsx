import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Bell,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Compass,
  CreditCard,
  Crown,
  Ticket,
  Package,
  Medal,
  Flame,
  Gem,
  LibraryBig,
  Home,
  MessageSquare,
  UsersRound,
  Orbit,
  Radar,
  Sparkles,
  Swords,
  Trophy,
  HeartHandshake,
} from "lucide-react";
import { Logo } from "@/components/Logo";
import { useGlobalEventTheme } from "@/hooks/useGlobalEventTheme";

const groups = [
  {
    label: "Leitura",
    items: [
      { to: "/inicio", label: "Início", Icon: Home },
      { to: "/explorar", label: "Explorar obras", Icon: Compass },
      { to: "/atualizacoes", label: "Lançamentos", Icon: Radar },
      { to: "/favoritos", label: "Minha biblioteca", Icon: LibraryBig },
      { to: "/historico", label: "Histórico", Icon: Clock3 },
      { to: "/pulse", label: "Notícias e correio", Icon: Bell },
    ],
  },
  {
    label: "Comunidade",
    items: [
      { to: "/faccoes", label: "Guildas", Icon: Swords },
      { to: "/amigos", label: "Amigos e mensagens", Icon: UsersRound },
      { to: "/feed", label: "Eternal Feed", Icon: MessageSquare },
      { to: "/vida", label: "Eternal Life", Icon: Orbit },
      { to: "/ranking", label: "Ranking", Icon: Trophy },
      { to: "/awards", label: "The Eternal Awards", Icon: Medal },
      { to: "/hall-da-fama", label: "Hall da Fama", Icon: Crown },
    ],
  },
  {
    label: "Jornada",
    items: [
      { to: "/atividade", label: "Primeira Era", Icon: Sparkles },
      { to: "/rpg", label: "Eternal RPG", Icon: Gem },
      { to: "/conquistas", label: "Conquistas", Icon: Crown },
      { to: "/passe", label: "Passe de temporada", Icon: Ticket },
      { to: "/sequencia", label: "Dragãozinho", Icon: Flame },
    ],
  },
  {
    label: "Loja e apoio",
    items: [
      { to: "/loja", label: "Loja & Baús", Icon: Package },
      { to: "/imortais", label: "Salão dos Imortais", Icon: Gem },
      { to: "/assinatura", label: "Assinatura Eternal", Icon: CreditCard },
      { to: "/apoiar", label: "Apoiar Eternal", Icon: HeartHandshake },
    ],
  },
] as const;

export function DesktopSidebar({ username }: { username?: string }) {
  const [collapsed, setCollapsed] = useState(false);
  const { data: theme } = useGlobalEventTheme();
  const brandName = theme?.brand_name?.trim() || "Eternal";

  return (
    <aside
      className={`eternal-sidebar sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-white/[0.07] bg-[#100e17]/95 px-3 py-5 backdrop-blur-2xl transition-[width] duration-300 xl:flex ${collapsed ? "w-[76px]" : "w-[248px]"}`}
      aria-label="Navegação lateral"
    >
      <div className={`mb-5 flex items-center ${collapsed ? "justify-center" : "justify-between"}`}>
        <Logo to="/inicio" compact={collapsed} className="max-w-[174px]" />
        <button
          type="button"
          onClick={() => setCollapsed((value) => !value)}
          className={`grid h-8 w-8 place-items-center rounded-xl text-white/70 transition hover:bg-white/[0.07] hover:text-white ${collapsed ? "absolute right-[-13px] top-7 z-10 border border-white/10 bg-[#191522]" : ""}`}
          aria-label={collapsed ? "Expandir navegação" : "Recolher navegação"}
          title={collapsed ? "Expandir navegação" : "Recolher navegação"}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>

      <nav aria-label="Navegação principal" className="min-h-0 flex-1 space-y-5 overflow-y-auto overflow-x-hidden">
        {groups.map((group) => (
          <section key={group.label}>
            {!collapsed && (
              <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">{group.label}</p>
            )}
            <div className="space-y-1">
              {group.items.map(({ to, label, Icon }) => (
                <Link
                  key={to}
                  to={to}
                  title={collapsed ? label : undefined}
                  aria-label={label}
                  activeOptions={{ exact: to === "/inicio" }}
                  className={`group relative flex h-11 items-center gap-3 rounded-xl px-3 text-[13px] font-medium text-white/75 transition-colors duration-200 hover:bg-white/[0.055] hover:text-white ${collapsed ? "justify-center px-0" : ""}`}
                  activeProps={{ className: "bg-violet-500/[0.14] text-violet-100 shadow-[inset_2px_0_0_#a78bfa]" }}
                >
                  <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden />
                  {!collapsed && <span className="truncate">{label}</span>}
                </Link>
              ))}
            </div>
          </section>
        ))}
      </nav>

      <Link
        to="/me-surpreenda"
        aria-label="Me surpreenda"
        title={collapsed ? "Me surpreenda" : undefined}
        className={`mt-5 flex min-h-12 items-center gap-3 rounded-2xl border border-violet-400/20 bg-gradient-to-br from-violet-500/15 to-fuchsia-500/[0.06] px-3 text-sm font-semibold text-violet-100 transition hover:border-violet-300/40 hover:from-violet-500/20 ${collapsed ? "justify-center px-0" : ""}`}
      >
        <Sparkles className="h-[18px] w-[18px] shrink-0" />
        {!collapsed && <span>Me surpreenda</span>}
      </Link>
      {username && !collapsed && (
        <Link to="/perfil/$username" params={{ username }} className="mt-3 flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-muted-foreground transition hover:bg-white/[0.05] hover:text-white/80">
          <BookOpen className="h-4 w-4" /> <span className="truncate">Seu espaço na {brandName}</span>
        </Link>
      )}
    </aside>
  );
}
