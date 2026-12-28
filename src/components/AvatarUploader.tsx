import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/common/EButton";
import { UserAvatar } from "@/components/UserAvatar";
import { removeAvatar, uploadAvatar, prepareAvatar } from "@/lib/media";
import type { Profile } from "@/lib/types";

/** Troca de foto de perfil: escolher, pré-visualizar, salvar ou cancelar. */
export function AvatarUploader({ profile }: { profile: Profile }) {
  const paid = profile.plan === "eternal" || profile.plan === "eternal_sunshine";
  const [poster, setPoster] = useState<Blob | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const qc = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setBusy(true);
    setMsg(null);
    cancel();
    try {
      const next = await prepareAvatar(f, paid);
      setPoster(next.poster);
      setFile(next.file);
      setPreview(URL.createObjectURL(next.file));
    } catch (error) {
      setMsg({ ok: false, text: error instanceof Error ? error.message : "Imagem inválida." });
    } finally {
      setBusy(false);
    }
  }

  function cancel() {
    setPoster(null);
    setFile(null);
    setPreview(null);
  }

  async function refresh() {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["profile"] }),
      qc.invalidateQueries({ queryKey: ["profile-by-username"] }),
      qc.invalidateQueries({ queryKey: ["reading-leaderboard"] }),
      qc.invalidateQueries({ queryKey: ["daily-reading-leaders"] }),
    ]);
  }

  async function save() {
    if (!file) return;
    setBusy(true);
    try {
      await uploadAvatar(profile.id, file, profile.avatar_path, poster);
      await refresh();
      cancel();
      setMsg({ ok: true, text: "Foto atualizada!" });
    } catch {
      setMsg({ ok: false, text: "Não foi possível enviar a foto." });
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await removeAvatar(profile.id, profile.avatar_path);
      await refresh();
      setMsg({ ok: true, text: "Foto removida." });
    } catch {
      setMsg({ ok: false, text: "Não foi possível remover." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div id="foto" className="surface-panel mb-5 flex scroll-mt-24 flex-col items-center gap-4 rounded-2xl p-4 min-[360px]:flex-row sm:p-6 target:ring-2 target:ring-primary sm:flex-row">
      <UserAvatar userId={profile.id} username={profile.username} avatarPath={profile.avatar_path} avatarUrl={profile.avatar_url} previewSrc={preview} size={96} />
      <div className="min-w-0 flex-1 space-y-2 text-center min-[360px]:text-left">
        <p className="font-medium">Foto de perfil</p>
        <p className="text-xs text-muted-foreground">JPG, PNG ou WebP até 2 MB. {paid ? "GIF até 2 MB e 512 × 512 px." : "Fotos em GIF disponíveis com Eternal e Eternal Sunshine."}</p>
        <input ref={input} type="file" disabled={busy} accept={paid ? "image/jpeg,image/png,image/webp,image/gif,.gif" : "image/jpeg,image/png,image/webp"} className="sr-only" onChange={pick} aria-label="Escolher foto" />
        <div className="flex flex-wrap justify-center gap-2 min-[360px]:justify-start">
          {file ? (
            <>
              <Button className="min-h-11" size="sm" onClick={save} disabled={busy}>{busy ? "Salvando…" : "Salvar foto"}</Button>
              <Button className="min-h-11" size="sm" variant="secondary" onClick={cancel} disabled={busy}>Cancelar</Button>
            </>
          ) : (
            <>
              <Button className="min-h-11" size="sm" disabled={busy} onClick={() => input.current?.click()}>Alterar foto</Button>
              {profile.avatar_path && <Button className="min-h-11" size="sm" variant="ghost" onClick={remove} disabled={busy}>Remover</Button>}
            </>
          )}
        </div>
        {msg && <p role="status" className={msg.ok ? "text-sm text-success" : "text-sm text-destructive"}>{msg.text}</p>}
      </div>
    </div>
  );
}
