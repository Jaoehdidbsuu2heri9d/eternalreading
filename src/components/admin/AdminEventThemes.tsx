import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarClock, CheckCircle2, Eye, Palette, Plus, Sparkles, WandSparkles } from "lucide-react";

import { Button } from "@/components/common/EButton";
import { supabase } from "@/integrations/supabase/client";

type ThemeRow = {
  id: string;
  name: string;
  description: string;
  event_type: string;
  primary_color: string;
  secondary_color: string;
  accent_color: string;
  background_color: string;
  banner_url: string | null;
  decoration: string;
  effects_intensity: number;
  animations_enabled: boolean;
  starts_at: string | null;
  ends_at: string | null;
  status: "draft" | "scheduled" | "active" | "archived";
  priority: number;
  brand_name?: string | null;
  brand_tagline?: string | null;
  announcement_text?: string | null;
};

const presets = [
  {
    event_type: "halloween", name: "Halloween",
    description: "A comunidade entra em uma era de sombras, portais e energia misteriosa.",
    brand_name: "Eternal: Eclipse Sombrio",
    brand_tagline: "A noite desperta. Sua próxima história começa aqui.",
    announcement_text: "O Eclipse Sombrio começou",
    primary_color: "#a855f7", secondary_color: "#24113c", accent_color: "#f97316",
    background_color: "#10090e", decoration: "bats",
  },
  {
    event_type: "christmas", name: "Natal",
    description: "Luzes, neve e uma atmosfera acolhedora em toda a comunidade.",
    brand_name: "Eternal: Festival das Luzes",
    brand_tagline: "Que cada capítulo ilumine sua jornada.",
    announcement_text: "O Festival das Luzes chegou",
    primary_color: "#dc2626", secondary_color: "#14532d", accent_color: "#facc15",
    background_color: "#0b100e", decoration: "snow",
  },
  {
    event_type: "easter", name: "Páscoa",
    description: "Uma primavera fantástica com flores e cores suaves.",
    brand_name: "Eternal: Jardim de Lendas",
    brand_tagline: "Novos mundos florescem a cada leitura.",
    announcement_text: "O Jardim de Lendas está aberto",
    primary_color: "#a78bfa", secondary_color: "#55345f", accent_color: "#f9a8d4",
    background_color: "#14101a", decoration: "flowers",
  },
  {
    event_type: "new_year", name: "Ano-Novo",
    description: "Uma virada cinematográfica, com luzes e fogos no horizonte.",
    brand_name: "Eternal: Novo Capítulo",
    brand_tagline: "Uma nova era. Infinitas histórias.",
    announcement_text: "Prepare-se para um novo capítulo",
    primary_color: "#eab308", secondary_color: "#334155", accent_color: "#f8fafc",
    background_color: "#09090b", decoration: "fireworks",
  },
  {
    event_type: "valentines", name: "Dia dos Namorados",
    description: "Uma campanha sobre vínculos, amizade e histórias marcantes.",
    brand_name: "Eternal: Laços de Aura",
    brand_tagline: "Toda grande história deixa uma conexão.",
    announcement_text: "O evento Laços de Aura está no ar",
    primary_color: "#ec4899", secondary_color: "#701b45", accent_color: "#fda4af",
    background_color: "#160a12", decoration: "hearts",
  },
  {
    event_type: "eternal_birthday", name: "Aniversário Eternal",
    description: "Uma celebração da comunidade, com brilho e identidade especial.",
    brand_name: "Eternal: Era Lendária",
    brand_tagline: "A história é nossa. O próximo capítulo também.",
    announcement_text: "A Era Lendária começou",
    primary_color: "#8b5cf6", secondary_color: "#3b176e", accent_color: "#f0abfc",
    background_color: "#0c0914", decoration: "sparkles",
  },
  {
    event_type: "carnival", name: "Carnaval",
    description: "Cor, movimento e energia festiva para toda a plataforma.",
    brand_name: "Eternal: Carnaval de Cores",
    brand_tagline: "Entre no ritmo de uma nova aventura.",
    announcement_text: "A folia tomou conta da Eternal",
    primary_color: "#06b6d4", secondary_color: "#6d28d9", accent_color: "#facc15",
    background_color: "#0b1020", decoration: "confetti",
  },
  {
    event_type: "sakura", name: "Festival Sakura",
    description: "Pétalas em movimento e uma estética inspirada nos festivais da primavera.",
    brand_name: "Eternal: Festival Sakura",
    brand_tagline: "Pétalas caem. Lendas permanecem.",
    announcement_text: "O Festival Sakura floresceu",
    primary_color: "#ec80b8", secondary_color: "#63375f", accent_color: "#ffd6e7",
    background_color: "#170d19", decoration: "petals",
  },
  {
    event_type: "summer", name: "Verão",
    description: "Uma temporada luminosa com brilho e atmosfera de aurora.",
    brand_name: "Eternal: Verão Infinito",
    brand_tagline: "A aventura não entra em férias.",
    announcement_text: "O Verão Infinito chegou",
    primary_color: "#0ea5e9", secondary_color: "#155e75", accent_color: "#fbbf24",
    background_color: "#07131b", decoration: "aurora",
  },
  {
    event_type: "autumn", name: "Outono",
    description: "Tons quentes, brasas suaves e uma atmosfera de fantasia.",
    brand_name: "Eternal: Outono Dourado",
    brand_tagline: "Cada folha anuncia uma nova história.",
    announcement_text: "A temporada Outono Dourado começou",
    primary_color: "#d97706", secondary_color: "#78350f", accent_color: "#fcd34d",
    background_color: "#160d08", decoration: "embers",
  },
  {
    event_type: "winter_festival", name: "Festival de Inverno",
    description: "Uma noite de lanternas, céu profundo e luzes flutuantes.",
    brand_name: "Eternal: Noite das Lanternas",
    brand_tagline: "Que a luz encontre seu próximo destino.",
    announcement_text: "A Noite das Lanternas começou",
    primary_color: "#38bdf8", secondary_color: "#1e3a8a", accent_color: "#fef3c7",
    background_color: "#080e1d", decoration: "lanterns",
  },
  {
    event_type: "black_friday", name: "Black Friday",
    description: "Uma campanha de alto contraste com detalhes metálicos.",
    brand_name: "Eternal: Black Edition",
    brand_tagline: "Uma edição especial por tempo limitado.",
    announcement_text: "A Black Edition está no ar",
    primary_color: "#d4af37", secondary_color: "#27272a", accent_color: "#f5e6a8",
    background_color: "#09090b", decoration: "stars",
  },
] as const;

const decorations = [
  ["none", "Sem partículas"], ["bats", "Sombras / morcegos"], ["snow", "Neve"],
  ["flowers", "Flores"], ["petals", "Pétalas Sakura"], ["sparkles", "Brilhos mágicos"],
  ["stars", "Estrelas"], ["hearts", "Corações"], ["confetti", "Confetes"],
  ["fireworks", "Fogos de artifício"], ["embers", "Brasas"], ["aurora", "Aurora"],
  ["lanterns", "Lanternas"], ["ribbons", "Fitas"],
] as const;
const field = "w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";

function toBrasiliaInput(value: string | null) {
  if (!value) return "";
  const parts = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).format(new Date(value));
  return parts.replace(" ", "T");
}
function fromBrasiliaInput(value: string) {
  return value ? new Date(value + ":00-03:00").toISOString() : null;
}
function safeHttpsUrl(value: string | null | undefined) {
  if (!value?.trim()) return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}
function formatEventDate(value: string | null) {
  if (!value) return "Sem data definida";
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "medium", timeStyle: "short", timeZone: "America/Sao_Paulo",
  }).format(new Date(value));
}
function statusLabel(status: ThemeRow["status"]) {
  return { draft: "Rascunho", scheduled: "Programado", active: "Ativo", archived: "Arquivado" }[status];
}

export function AdminEventThemes() {
  const qc = useQueryClient();
  const [selected, setSelected] = useState<ThemeRow | null>(null);
  const [notice, setNotice] = useState("");
  const themes = useQuery({
    queryKey: ["admin-event-themes"],
    queryFn: async () => {
      const { data, error } = await (supabase as any).from("site_event_themes")
        .select("*").order("priority", { ascending: false }).order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as ThemeRow[];
    },
  });
  const refreshThemeQueries = () => {
    void qc.invalidateQueries({ queryKey: ["admin-event-themes"] });
    void qc.invalidateQueries({ queryKey: ["global-event-theme"] });
  };

  const save = useMutation({
    mutationFn: async (row: ThemeRow) => {
      if (row.starts_at && row.ends_at && Date.parse(row.ends_at) <= Date.parse(row.starts_at)) {
        throw new Error("A data final precisa ser posterior à data inicial.");
      }
      if (row.banner_url && !safeHttpsUrl(row.banner_url)) {
        throw new Error("O banner precisa usar um endereço HTTPS válido.");
      }
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Entre novamente para continuar.");
      const { id, ...fields } = row;
      const payload = {
        ...fields,
        brand_name: row.brand_name?.trim() || null,
        brand_tagline: row.brand_tagline?.trim() ?? "",
        announcement_text: row.announcement_text?.trim() ?? "",
        banner_url: safeHttpsUrl(row.banner_url),
        updated_by: auth.user.id,
        ...(id ? {} : { created_by: auth.user.id }),
      };
      const result = id
        ? await (supabase as any).from("site_event_themes").update(payload).eq("id", id).select().single()
        : await (supabase as any).from("site_event_themes").insert(payload).select().single();
      if (result.error) throw result.error;
      return result.data as ThemeRow;
    },
    onSuccess: (data) => {
      setSelected(data);
      setNotice("Campanha salva. A prévia global será atualizada quando o evento estiver no período configurado.");
      refreshThemeQueries();
    },
    onError: (error) => setNotice("Não foi possível salvar: " + (error as Error).message),
  });

  const activate = useMutation({
    mutationFn: async (row: ThemeRow) => {
      const now = Date.now();
      if (row.starts_at && Date.parse(row.starts_at) > now) {
        throw new Error("Este evento ainda está programado para uma data futura. Ele será ativado automaticamente no início.");
      }
      if (row.ends_at && Date.parse(row.ends_at) <= now) {
        throw new Error("Este evento já terminou. Ajuste a data final antes de ativá-lo.");
      }
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Sessão expirada.");
      const { error: expireError } = await (supabase as any).from("site_event_themes")
        .update({ status: "archived", updated_by: auth.user.id }).eq("status", "active").neq("id", row.id);
      if (expireError) throw expireError;
      const { error } = await (supabase as any).from("site_event_themes")
        .update({ status: "active", updated_by: auth.user.id }).eq("id", row.id);
      if (error) throw error;
    },
    onSuccess: () => {
      setNotice("Evento ativado globalmente. A identidade, as cores e os efeitos já podem aparecer para os leitores.");
      refreshThemeQueries();
    },
    onError: (error) => setNotice("Não foi possível ativar: " + (error as Error).message),
  });

  const deactivate = useMutation({
    mutationFn: async (row: ThemeRow) => {
      const { error } = await (supabase as any).from("site_event_themes").update({ status: "archived" }).eq("id", row.id);
      if (error) throw error;
    },
    onSuccess: () => {
      setNotice("Evento encerrado. O visual padrão será restaurado para todos os leitores.");
      refreshThemeQueries();
    },
    onError: (error) => setNotice("Não foi possível desativar: " + (error as Error).message),
  });

  const usePreset = (preset: (typeof presets)[number]) => setSelected({
    id: "",
    ...preset,
    banner_url: null,
    effects_intensity: 2,
    animations_enabled: true,
    starts_at: null,
    ends_at: null,
    status: "draft",
    priority: 10,
  });

  const createBlank = () => setSelected({
    id: "",
    name: "Novo evento",
    description: "",
    event_type: "custom",
    brand_name: "Eternal",
    brand_tagline: "",
    announcement_text: "",
    primary_color: "#8b5cf6",
    secondary_color: "#312e81",
    accent_color: "#f59e0b",
    background_color: "#09070e",
    banner_url: null,
    decoration: "sparkles",
    effects_intensity: 1,
    animations_enabled: true,
    starts_at: null,
    ends_at: null,
    status: "draft",
    priority: 0,
  });

  const now = Date.now();
  const active = themes.data?.find((theme) =>
    theme.status === "active" &&
    (!theme.starts_at || Date.parse(theme.starts_at) <= now) &&
    (!theme.ends_at || Date.parse(theme.ends_at) > now)
  );

  return (
    <section className="space-y-7">
      <div className="relative overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-violet-950/65 via-card to-fuchsia-950/25 p-5 sm:p-8">
        <div aria-hidden className="pointer-events-none absolute -right-12 -top-16 h-56 w-56 rounded-full bg-primary/15 blur-3xl" />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-4">
            <span className="rounded-2xl bg-primary/15 p-3 text-primary"><Palette className="h-6 w-6" /></span>
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Direção de arte global</p>
              <h2 className="mt-1 text-2xl font-black sm:text-3xl">Eventos & Mundos</h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                Transforme a experiência inteira da Eternal em cada festival: identidade, cores, superfícies, banners,
                partículas, animações e calendário. O tema volta ao padrão automaticamente quando termina.
              </p>
            </div>
          </div>
          <Button size="sm" onClick={createBlank}><Plus className="mr-1 h-4 w-4" /> Criar evento</Button>
        </div>
        <div className="relative mt-6 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
            <p className="text-[10px] font-bold uppercase tracking-widest text-white/50">Evento em exibição</p>
            <p className="mt-2 text-lg font-black text-white">{active?.name ?? "Tema padrão"}</p>
            <p className="mt-1 text-xs text-white/60">{active ? active.brand_name || "Eternal" : "Nenhuma campanha global ativa"}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
            <p className="text-[10px] font-bold uppercase tracking-widest text-white/50">Biblioteca</p>
            <p className="mt-2 text-lg font-black text-white">{themes.data?.length ?? "—"} campanhas</p>
            <p className="mt-1 text-xs text-white/60">Presets e eventos personalizados</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
            <p className="text-[10px] font-bold uppercase tracking-widest text-white/50">Agendamento</p>
            <p className="mt-2 text-lg font-black text-white">{themes.data?.filter((theme) => theme.status === "scheduled").length ?? "—"} programados</p>
            <p className="mt-1 text-xs text-white/60">Início e encerramento automáticos</p>
          </div>
        </div>
      </div>

      <div>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-primary">Comece por aqui</p>
            <h3 className="mt-1 text-lg font-black">Mundos sazonais prontos</h3>
            <p className="mt-1 text-xs text-muted-foreground">Escolha uma direção visual e personalize a identidade antes de publicar.</p>
          </div>
          <span className="text-xs text-muted-foreground">{presets.length} experiências base</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {presets.map((preset) => (
            <article key={preset.event_type} className="group overflow-hidden rounded-2xl border border-border bg-card transition duration-300 hover:-translate-y-0.5 hover:border-primary/40">
              <div className="relative h-28 overflow-hidden" style={{ background: "radial-gradient(circle at 82% 18%, " + preset.accent_color + "88, transparent 34%), linear-gradient(120deg, " + preset.background_color + ", " + preset.secondary_color + ")" }}>
                <span className="absolute -right-4 -top-10 h-36 w-36 rounded-full border opacity-25" style={{ borderColor: preset.accent_color, boxShadow: "0 0 38px " + preset.accent_color }} />
                <div className="relative flex h-full items-end justify-between p-4">
                  <span className="rounded-full border border-white/20 bg-black/35 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white">{preset.decoration}</span>
                  <Sparkles className="h-5 w-5 text-white/80" />
                </div>
              </div>
              <div className="p-4">
                <h4 className="font-bold">{preset.name}</h4>
                <p className="mt-1 min-h-10 text-xs leading-relaxed text-muted-foreground">{preset.description}</p>
                <Button className="mt-3 w-full" size="sm" variant="outline" onClick={() => usePreset(preset)}>
                  <WandSparkles className="mr-1 h-4 w-4" /> Personalizar experiência
                </Button>
              </div>
            </article>
          ))}
        </div>
      </div>

      {selected ? (
        <form className="space-y-5 rounded-3xl border border-primary/20 bg-card p-4 shadow-xl shadow-black/10 sm:p-6"
          onSubmit={(event) => { event.preventDefault(); save.mutate(selected); }}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-primary">Editor de campanha</p>
              <h3 className="mt-1 text-xl font-black">{selected.id ? "Editar experiência" : "Criar experiência"}</h3>
              <p className="mt-1 text-xs text-muted-foreground">As alterações aparecem na prévia enquanto você edita.</p>
            </div>
            <Button type="button" size="sm" variant="ghost" onClick={() => setSelected(null)}>Fechar editor</Button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1.5 text-sm">
              <span className="block font-semibold">Nome interno do evento</span>
              <input required maxLength={80} className={field} value={selected.name} onChange={(event) => setSelected({ ...selected, name: event.target.value })} />
            </label>
            <label className="space-y-1.5 text-sm">
              <span className="block font-semibold">Categoria / festival</span>
              <select className={field} value={selected.event_type} onChange={(event) => setSelected({ ...selected, event_type: event.target.value })}>
                {[...presets.map((preset) => ({ value: preset.event_type, label: preset.name })), { value: "custom", label: "Personalizado" }].map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="rounded-2xl border border-primary/15 bg-primary/[0.035] p-4">
            <div className="mb-3 flex items-center gap-2"><Sparkles className="h-4 w-4 text-primary" /><h4 className="text-sm font-bold">Identidade temporária da Eternal</h4></div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1.5 text-sm">
                <span className="block font-semibold">Nome exibido no site</span>
                <input maxLength={48} className={field} value={selected.brand_name ?? ""} placeholder="Ex.: Eternal: Festival Sakura" onChange={(event) => setSelected({ ...selected, brand_name: event.target.value || null })} />
              </label>
              <label className="space-y-1.5 text-sm">
                <span className="block font-semibold">Frase da campanha</span>
                <input maxLength={120} className={field} value={selected.brand_tagline ?? ""} placeholder="Uma nova era de histórias..." onChange={(event) => setSelected({ ...selected, brand_tagline: event.target.value })} />
              </label>
            </div>
            <label className="mt-3 block space-y-1.5 text-sm">
              <span className="font-semibold">Texto do aviso global</span>
              <input maxLength={180} className={field} value={selected.announcement_text ?? ""} placeholder="O festival começou — descubra o novo visual." onChange={(event) => setSelected({ ...selected, announcement_text: event.target.value })} />
            </label>
          </div>

          <label className="block space-y-1.5 text-sm">
            <span className="font-semibold">Descrição do evento</span>
            <textarea className={field} rows={2} maxLength={500} value={selected.description} onChange={(event) => setSelected({ ...selected, description: event.target.value })} />
          </label>

          <label className="block space-y-1.5 text-sm">
            <span className="font-semibold">Banner global (URL HTTPS, opcional)</span>
            <input className={field} type="url" placeholder="https://..." value={selected.banner_url ?? ""} onChange={(event) => setSelected({ ...selected, banner_url: event.target.value || null })} />
            <span className="text-[11px] text-muted-foreground">A imagem aparece no topo de todas as páginas durante o evento. Use uma arte horizontal otimizada.</span>
          </label>

          <div>
            <div className="mb-3">
              <h4 className="text-sm font-bold">Paleta que transforma a interface</h4>
              <p className="mt-1 text-xs text-muted-foreground">Principal, superfícies, cards, bordas e destaques recebem as cores do evento.</p>
            </div>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {([
                { key: "primary_color", label: "Principal" },
                { key: "secondary_color", label: "Superfícies" },
                { key: "accent_color", label: "Destaque" },
                { key: "background_color", label: "Fundo geral" },
              ] as const).map((color) => (
                <label key={color.key} className="space-y-2 rounded-xl border border-border bg-background/45 p-3 text-sm">
                  <span className="block font-semibold">{color.label}</span>
                  <input type="color" className="h-11 w-full cursor-pointer rounded-lg bg-transparent" value={selected[color.key]} onChange={(event) => setSelected({ ...selected, [color.key]: event.target.value })} />
                  <span className="text-xs tabular-nums text-muted-foreground">{selected[color.key]}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1.5 text-sm">
              <span className="block font-semibold">Efeito sazonal</span>
              <select className={field} value={selected.decoration} onChange={(event) => setSelected({ ...selected, decoration: event.target.value })}>
                {decorations.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <label className="space-y-2 text-sm">
              <span className="flex items-center justify-between font-semibold"><span>Intensidade visual</span><strong className="text-primary">{selected.effects_intensity}/3</strong></span>
              <input type="range" min="0" max="3" className="w-full accent-primary" value={selected.effects_intensity} onChange={(event) => setSelected({ ...selected, effects_intensity: Number(event.target.value) })} />
              <span className="block text-[11px] text-muted-foreground">Controla a quantidade e a presença das partículas.</span>
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1.5 text-sm">
              <span className="block font-semibold">Começa em (horário de Brasília)</span>
              <input type="datetime-local" className={field} value={toBrasiliaInput(selected.starts_at)} onChange={(event) => {
                const startsAt = fromBrasiliaInput(event.target.value);
                const scheduled = startsAt && Date.parse(startsAt) > Date.now();
                setSelected({ ...selected, starts_at: startsAt, status: scheduled ? "scheduled" : selected.status === "scheduled" ? "draft" : selected.status });
              }} />
            </label>
            <label className="space-y-1.5 text-sm">
              <span className="block font-semibold">Termina em (horário de Brasília)</span>
              <input type="datetime-local" className={field} value={toBrasiliaInput(selected.ends_at)} onChange={(event) => setSelected({ ...selected, ends_at: fromBrasiliaInput(event.target.value) })} />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background/45 p-3">
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input type="checkbox" className="h-4 w-4 accent-primary" checked={selected.animations_enabled} onChange={(event) => setSelected({ ...selected, animations_enabled: event.target.checked })} />
              Ativar animações do festival
            </label>
            <label className="flex items-center gap-2 text-sm">
              <span className="text-muted-foreground">Prioridade</span>
              <input type="number" min="0" max="1000" className="w-20 rounded-lg border border-border bg-background px-2 py-1.5" value={selected.priority} onChange={(event) => setSelected({ ...selected, priority: Number(event.target.value) })} />
            </label>
          </div>

          <div className="overflow-hidden rounded-2xl border border-white/10" style={{ background: selected.background_color, color: "#fff" }}>
            <div className="relative min-h-44 overflow-hidden p-4 sm:p-5" style={{ background: "radial-gradient(circle at 86% 12%, " + selected.accent_color + "55, transparent 35%), linear-gradient(110deg, " + selected.secondary_color + ", " + selected.background_color + ")" }}>
              {safeHttpsUrl(selected.banner_url) ? <img src={safeHttpsUrl(selected.banner_url) ?? ""} alt="" className="absolute inset-0 h-full w-full object-cover opacity-35" /> : null}
              <div className="relative">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10px] font-black uppercase tracking-[0.2em]" style={{ color: selected.accent_color }}>{selected.brand_name?.trim() || "Eternal"}</span>
                  <span className="rounded-full border border-white/20 bg-black/20 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider">Prévia · evento</span>
                </div>
                <h4 className="mt-4 text-2xl font-black sm:text-3xl">{selected.name}</h4>
                <p className="mt-1 max-w-xl text-xs text-white/75">{selected.brand_tagline || selected.description || "A frase da campanha aparece aqui."}</p>
                <div className="mt-5 flex flex-wrap gap-2">
                  {["Início", "Explorar", "Comunidade", "Ranking"].map((item) => <span key={item} className="rounded-lg border border-white/15 bg-black/20 px-3 py-2 text-[10px] font-semibold">{item}</span>)}
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2">
                  {[1, 2, 3].map((item) => <span key={item} className="h-9 rounded-xl border border-white/10" style={{ background: "color-mix(in srgb, " + selected.secondary_color + " 70%, " + selected.primary_color + " 30%)" }} />)}
                </div>
              </div>
            </div>
          </div>

          {selected.status === "scheduled" ? <p className="rounded-xl border border-sky-400/20 bg-sky-400/[0.06] p-3 text-xs text-sky-200">Este evento será aplicado automaticamente no início programado. Não é necessário ativá-lo manualmente no dia.</p> : null}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={save.isPending}>{save.isPending ? "Salvando..." : "Salvar campanha"}</Button>
            <Button type="button" variant="outline" disabled={!selected.id || save.isPending || activate.isPending || selected.status === "scheduled"} onClick={() => activate.mutate(selected)}>
              <Sparkles className="mr-1 h-4 w-4" /> Ativar globalmente
            </Button>
          </div>
        </form>
      ) : null}

      {notice ? <p role="status" className="rounded-xl border border-border bg-card p-3 text-sm">{notice}</p> : null}

      <div>
        <div className="mb-3 flex items-center gap-2"><CalendarClock className="h-5 w-5 text-primary" /><h3 className="text-lg font-black">Calendário de campanhas</h3></div>
        <div className="space-y-2">
          {(themes.data ?? []).map((theme) => (
            <article key={theme.id} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-bold">{theme.name}</p>
                  <span className="rounded-full bg-surface-2 px-2.5 py-1 text-[10px] font-bold">{statusLabel(theme.status)}</span>
                  {theme.status === "active" ? <CheckCircle2 className="h-4 w-4 text-emerald-400" /> : null}
                  {theme.animations_enabled ? <span className="rounded-full border border-primary/20 px-2 py-1 text-[9px] font-semibold text-primary">Efeitos ligados</span> : null}
                </div>
                <p className="mt-1 truncate text-xs text-muted-foreground">{theme.brand_name || "Eternal"} · {theme.description}</p>
                <p className="mt-1 text-[10px] text-muted-foreground">Início: {formatEventDate(theme.starts_at)} · Fim: {formatEventDate(theme.ends_at)}</p>
              </div>
              <div className="flex shrink-0 gap-2">
                <Button size="sm" variant="outline" onClick={() => setSelected(theme)}><Eye className="mr-1 h-3.5 w-3.5" /> Editar</Button>
                {theme.status === "active" ? (
                  <Button size="sm" variant="secondary" disabled={deactivate.isPending} onClick={() => deactivate.mutate(theme)}>Encerrar</Button>
                ) : (
                  <Button size="sm" disabled={activate.isPending || theme.status === "scheduled"} onClick={() => activate.mutate(theme)}>Ativar</Button>
                )}
              </div>
            </article>
          ))}
          {themes.isLoading ? <p className="text-sm text-muted-foreground">Carregando campanhas...</p> : null}
          {themes.isError ? <p role="alert" className="rounded-xl border border-destructive/25 p-4 text-sm text-destructive">Não foi possível carregar o calendário. Verifique as permissões do painel e tente novamente.</p> : null}
          {!themes.isLoading && !themes.isError && !themes.data?.length ? <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">Nenhuma campanha cadastrada ainda. Escolha um mundo sazonal para começar.</p> : null}
        </div>
      </div>

      <p className="rounded-xl border border-border bg-card/60 p-3 text-xs leading-relaxed text-muted-foreground">
        O calendário usa o fuso de Brasília. Eventos programados entram automaticamente no ar quando a data começa
        e o visual padrão retorna quando a data final chega. Visitantes e leitores recebem apenas campanhas dentro
        da janela pública; rascunhos e arquivos permanecem restritos ao dono.
      </p>
    </section>
  );
}
