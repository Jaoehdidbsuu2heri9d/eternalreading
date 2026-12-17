import { useState, type CSSProperties } from "react";
import { Link } from "@tanstack/react-router";
import { Check, Crown, Eye, Flame, Flower2, Layers3, LockKeyhole, Moon, Palette, Save, Sparkles, Sun, Trash2 } from "lucide-react";
import { Button } from "@/components/common/EButton";
import { Field, Input } from "@/components/common/EInput";
import { DragonMascot } from "@/components/DragonSequenceWidget";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PREMIUM_THEMES, PREMIUM_SKINS, canUsePremiumVisual, hasCurrentVisualEntitlement, resolvePremiumAppearance, type PremiumTheme, type PremiumThemeId, type PremiumSkinId } from "@/lib/premium/presentation";
import type { PremiumHub, PremiumPreset } from "@/lib/premium/types";
import "./personalization.css";

export type PreferenceInput = { themeId: PremiumThemeId | null; skinId: PremiumSkinId | null };

type PersonalizationProps = {
  hub: PremiumHub;
  busy: boolean;
  onSavePreferences: (data: PreferenceInput) => void;
  onSavePreset: (name: string) => void;
  onApplyPreset: (id: string) => void;
  onDeletePreset: (id: string) => void;
};

/** Real callbacks in the app; exported separately so responsive tests need no billing session. */
export function PremiumPersonalizationView({ hub, busy, onSavePreferences, onSavePreset, onApplyPreset, onDeletePreset }: PersonalizationProps) {
  const [themePreview, setThemePreview] = useState<PremiumTheme | null>(null);
  const [skinPreview, setSkinPreview] = useState<PremiumSkinId | null | undefined>(undefined);
  const [presetName, setPresetName] = useState("");
  const [deleting, setDeleting] = useState<PremiumPreset | null>(null);
  const entitled = hasCurrentVisualEntitlement(hub.available, hub.plan, hub.validUntil);
  const appearance = resolvePremiumAppearance({ available: hub.available, plan: hub.plan, validUntil: hub.validUntil, ...hub.preferences });
  const skinId = skinPreview === undefined ? appearance.skin?.id ?? null : skinPreview;
  const skin = PREMIUM_SKINS.find((item) => item.id === skinId);
  const canApplySkin = entitled && (!skin || canUsePremiumVisual(hub.plan, skin.plan));
  const presetLimit = hub.plan === "free" ? 0 : hub.allowances[hub.plan].presets;
  const saveTheme = (themeId: PremiumThemeId | null) => onSavePreferences({ themeId, skinId: appearance.skin?.id ?? null });
  const saveSkin = () => onSavePreferences({ themeId: appearance.theme?.id ?? null, skinId });

  return <div className="premium-personalization" aria-busy={busy}>
    {!hub.available ? <p className="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">Você já pode conhecer os estilos. A aplicação de temas, skins e combinações será liberada quando a atualização do Salão estiver disponível.</p> : !entitled ? <p className="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">Conheça os estilos do Salão. Para aplicar, é necessário um plano Eternal ativo. <Link to="/planos" className="font-semibold text-primary underline underline-offset-4">Conhecer planos</Link></p> : null}

    <section className="premium-personalization__section" aria-labelledby="premium-themes-title">
      <div className="premium-personalization__heading">
        <div><h2 id="premium-themes-title">Um mundo com a sua cor</h2><p>Escolha a atmosfera que acompanha sua navegação. Temas de eventos continuam em destaque; a aparência do leitor permanece como você configurou.</p></div>
        {appearance.theme ? <Button variant="ghost" disabled={busy || !entitled} onClick={() => saveTheme(null)} className="shrink-0">Restaurar tema Eternal</Button> : null}
      </div>
      <div className="premium-theme-grid">
        {PREMIUM_THEMES.map((theme) => <button type="button" key={theme.id} className="premium-theme-tile" data-active={appearance.theme?.id === theme.id} onClick={() => setThemePreview(theme)} aria-label={`Visualizar tema ${theme.name}${appearance.theme?.id === theme.id ? ", aplicado" : ""}`}>
          <ThemePreview theme={theme} />
          <span className="premium-theme-tile__caption"><strong>{theme.name}</strong><small className="inline-flex items-center gap-1">{appearance.theme?.id === theme.id ? <><Check className="h-3 w-3" aria-hidden /> Aplicado</> : theme.plan === "eternal_sunshine" ? "Sunshine" : "Eternal"}</small></span>
        </button>)}
      </div>
      <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground"><Eye className="h-4 w-4 shrink-0" aria-hidden /> Toque em um tema para ver a prévia antes de aplicar.</p>
    </section>

    <section className="premium-personalization__section" aria-labelledby="premium-skins-title">
      <div className="premium-personalization__heading"><div><h2 id="premium-skins-title">Seu Fagulha, outra magia</h2><p>Um novo visual para a mesma companhia. A evolução, a sequência e os pontos continuam sendo conquistados com leitura.</p></div><Link to="/sequencia" className="inline-flex min-h-11 items-center text-sm font-semibold text-primary underline-offset-4 hover:underline">Visitar Fagulha</Link></div>
      <div className="premium-skin-studio">
        <div className="premium-skin-studio__stage" style={{ "--skin-glow": skin?.palette.glow ?? "#a78bfa" } as CSSProperties}>
          <div className="premium-skin-art"><DragonMascot stage={3} happy skinId={skinId} /></div>
          <h3>{skin?.name ?? "Fagulha original"}</h3><p>{skin?.description ?? "Suas cores acompanham a evolução e a guilda."}</p>
          <p className="!text-[11px]">Prévia no estágio 4. Seu estágio atual é preservado.</p>
        </div>
        <div className="flex min-w-0 flex-col justify-center gap-4">
          <div className="premium-skin-options" aria-label="Escolher prévia do Fagulha">
            <button type="button" className="premium-skin-option" aria-pressed={skinId === null} onClick={() => setSkinPreview(null)}><span className="premium-skin-option__gem" style={{ background: "#a78bfa" }} aria-hidden /><span><strong>Original</strong><small>Disponível para todos</small></span></button>
            {PREMIUM_SKINS.map((item) => <button key={item.id} type="button" className="premium-skin-option" aria-pressed={skinId === item.id} onClick={() => setSkinPreview(item.id)}><span className="premium-skin-option__gem" style={{ background: `linear-gradient(135deg, ${item.palette.light}, ${item.palette.body})` }} aria-hidden /><span><strong>{item.name.replace("Fagulha ", "")}</strong><small>{appearance.skin?.id === item.id ? "Aplicado" : item.plan === "eternal_sunshine" ? "Sunshine" : "Eternal"}</small></span></button>)}
          </div>
          <Button disabled={busy || !canApplySkin || (appearance.skin?.id ?? null) === skinId} onClick={saveSkin}>{busy ? "Salvando…" : !canApplySkin && skin ? <><LockKeyhole className="h-4 w-4" aria-hidden /> Exclusivo {skin.plan === "eternal_sunshine" ? "Sunshine" : "Eternal"}</> : (appearance.skin?.id ?? null) === skinId ? <><Check className="h-4 w-4" aria-hidden /> Visual aplicado</> : "Aplicar visual"}</Button>
        </div>
      </div>
    </section>

    <section className="premium-personalization__section" aria-labelledby="premium-presets-title">
      <div className="premium-personalization__heading"><div><h2 id="premium-presets-title">Seu guarda-roupa de perfis</h2><p>Salve os cosméticos equipados como uma combinação e troque quando quiser. Os itens são conferidos novamente ao aplicar.</p></div><span className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-2 text-xs text-muted-foreground"><Layers3 className="h-4 w-4" aria-hidden /> {hub.presets.length} salvas{presetLimit > 0 ? ` · limite de ${presetLimit}` : ""}</span></div>
      <form onSubmit={(event) => { event.preventDefault(); if (entitled && !busy && presetName.trim() && hub.presets.length < presetLimit) onSavePreset(presetName.trim()); }} className="grid items-end gap-3 sm:grid-cols-[1fr_auto]">
        <Field label="Nome da combinação" htmlFor="premium-preset-name" hint="Monte seu perfil em Personalizar e salve a combinação aqui."><Input id="premium-preset-name" value={presetName} onChange={(event) => setPresetName(event.target.value)} maxLength={40} placeholder="Ex.: Guardião da noite" disabled={!entitled || busy} required /></Field>
        <Button type="submit" className="sm:mb-6" disabled={!entitled || busy || !presetName.trim() || hub.presets.length >= presetLimit}><Save className="h-4 w-4" aria-hidden /> Salvar combinação atual</Button>
      </form>
      <Link to="/personalizar" className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary hover:underline"><Palette className="h-4 w-4" aria-hidden /> Abrir Personalizar</Link>
      {entitled && hub.presets.length >= presetLimit ? <p className="mt-2 text-xs text-muted-foreground">Você usou os espaços do seu plano. Remova uma combinação para salvar outra.</p> : null}
      {hub.presets.length ? <ul className="premium-preset-list">{hub.presets.map((preset, index) => <li key={preset.id} className="premium-preset"><div className="min-w-0"><p className="premium-preset__name">{preset.name}</p><p className="premium-preset__details">{preset.cosmeticIds.length} {preset.cosmeticIds.length === 1 ? "cosmético salvo" : "cosméticos salvos"}{entitled && index >= presetLimit ? " · Fora do limite do plano atual" : ""}</p></div><div className="premium-preset__actions"><Button variant="secondary" disabled={!entitled || busy || index >= presetLimit} onClick={() => onApplyPreset(preset.id)}>Aplicar</Button><Button variant="ghost" className="min-h-11 min-w-11 px-3" disabled={busy} onClick={() => setDeleting(preset)} aria-label={`Remover combinação ${preset.name}`}><Trash2 className="h-4 w-4" aria-hidden /></Button></div></li>)}</ul> : <p className="mt-2 rounded-xl border border-dashed border-border p-5 text-sm text-muted-foreground">Seu primeiro visual está esperando um nome. Equipe seus cosméticos favoritos e salve a combinação.</p>}
    </section>

    <Dialog open={themePreview !== null} onOpenChange={(open) => { if (!open) setThemePreview(null); }}>
      <DialogContent className="max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-lg overflow-y-auto rounded-2xl p-5 sm:p-6 [&>button:last-child]:min-h-11 [&>button:last-child]:min-w-11 [&>button:last-child]:grid [&>button:last-child]:place-items-center [&>button:last-child]:right-2 [&>button:last-child]:top-2">
        {themePreview ? <><DialogHeader><DialogTitle className="pr-6">{themePreview.name}</DialogTitle><DialogDescription>{themePreview.description}</DialogDescription></DialogHeader><div className="overflow-hidden rounded-xl border border-border"><ThemePreview theme={themePreview} /></div><p className="text-sm text-muted-foreground">Personaliza as cores da navegação, dos painéis e dos botões. Eventos da comunidade têm prioridade.</p><Button disabled={busy || !entitled || !canUsePremiumVisual(hub.plan, themePreview.plan) || appearance.theme?.id === themePreview.id} onClick={() => { saveTheme(themePreview.id); setThemePreview(null); }}>{appearance.theme?.id === themePreview.id ? "Tema aplicado" : !entitled || !canUsePremiumVisual(hub.plan, themePreview.plan) ? `Disponível no ${themePreview.plan === "eternal_sunshine" ? "Sunshine" : "Eternal"}` : "Aplicar tema"}</Button></> : null}
      </DialogContent>
    </Dialog>
    <Dialog open={deleting !== null} onOpenChange={(open) => { if (!open) setDeleting(null); }}>
      <DialogContent className="w-[calc(100%_-_2rem)] max-w-md rounded-2xl [&>button:last-child]:min-h-11 [&>button:last-child]:min-w-11 [&>button:last-child]:grid [&>button:last-child]:place-items-center [&>button:last-child]:right-2 [&>button:last-child]:top-2"><DialogHeader><DialogTitle className="pr-6">Remover combinação?</DialogTitle><DialogDescription className="break-words">A combinação “{deleting?.name}” será removida. Os cosméticos continuam no inventário e no perfil atual.</DialogDescription></DialogHeader><div className="flex flex-wrap justify-end gap-2"><Button variant="ghost" onClick={() => setDeleting(null)}>Manter combinação</Button><Button variant="danger" disabled={busy} onClick={() => { if (deleting) onDeletePreset(deleting.id); setDeleting(null); }}>Remover combinação</Button></div></DialogContent>
    </Dialog>
  </div>;
}

export function ThemePreview({ theme }: { theme: PremiumTheme }) {
  const Icon = { crown: Crown, sun: Sun, moon: Moon, aurora: Sparkles, flame: Flame, bloom: Flower2 }[theme.ornament];
  return <div className="premium-theme-preview" style={{ background: theme.background, color: theme.primary }} aria-hidden="true"><div className="premium-theme-preview__rail" style={{ background: theme.surface }}><i /><i /><i /><i /></div><div className="premium-theme-preview__content"><div className="premium-theme-preview__title" /><div className="premium-theme-preview__hero" style={{ background: theme.surface, color: theme.accent }}><span /><Icon /></div><div className="premium-theme-preview__books"><i /><i /><i /><i /></div></div></div>;
}
