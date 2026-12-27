import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { categories, pulse, type Inbox, chime } from "@/lib/pulse";
import { disablePush, enablePush, manager, publicKey } from "@/lib/pulse-push";
export function Preferences({ uid }: { uid: string }) {
  const qc = useQueryClient();
  const prefs = useQuery({
    queryKey: ["notifications", uid, "prefs"],
    queryFn: () => pulse<Inbox>("inbox"),
  });
  const push = useQuery({
    queryKey: ["pulse-device", uid],
    queryFn: async () => {
      const m = await manager();
      if (!m) return "unsupported";
      const d = await m.getSubscription();
      return d && (await pulse("device", { endpoint: d.endpoint })) ? "on" : "off";
    },
  });
  const toggle = useMutation({
    mutationFn: () => (push.data === "on" ? disablePush() : enablePush()),
    onSettled: () => void push.refetch(),
  });
  const save = useMutation({
    mutationFn: async (f: FormData) => {
      const sound = f.has("sound"),
        hours = f.has("hours");
      if (hours && f.get("from") === f.get("to")) throw new Error("Escolha horários diferentes.");
      if (sound) chime();
      await pulse("prefs", {
        sound,
        muted: f.getAll("muted").map(String),
        from: hours ? Number(f.get("from")) : null,
        to: hours ? Number(f.get("to")) : null,
      });
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["notifications", uid] }),
  });
  const d = prefs.data;
  if (!d) return <p>{prefs.error?.message ?? "Carregando…"}</p>;
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <form
        className="panel space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate(new FormData(e.currentTarget));
        }}
      >
        <h2 className="font-bold">Silenciar categorias</h2>
        <p className="text-sm text-muted-foreground">
          Os avisos silenciados continuam no histórico.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          {Object.entries(categories).map(([k, v]) => (
            <label key={k}>
              <input type="checkbox" name="muted" value={k} defaultChecked={d.muted.includes(k)} />
              {v}
            </label>
          ))}
        </div>
        <label>
          <input name="sound" type="checkbox" defaultChecked={d.sound} />
          Som de novos avisos no site
        </label>
        <label>
          <input name="hours" type="checkbox" defaultChecked={d.from != null} />
          Horário silencioso · Brasília
        </label>
        <div className="grid grid-cols-2 gap-2">
          {(["from", "to"] as const).map((k) => (
            <label key={k}>
              {k === "from" ? "Das" : "Até"}
              <select name={k} defaultValue={d[k] ?? (k === "from" ? 22 : 7)}>
                {Array.from({ length: 24 }, (_, i) => (
                  <option key={i} value={i}>
                    {i}h
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
        <button className="cta" disabled={save.isPending}>
          Salvar preferências
        </button>
        <p role="status">{save.error?.message ?? (save.isSuccess ? "Preferências salvas." : "")}</p>
      </form>
      <div className="panel space-y-3 self-start">
        <h2 className="font-bold">Receber fora da Eternal</h2>
        <p className="text-sm">
          Os alertas deste aparelho mostram a categoria. Abra a central para ver os detalhes.
        </p>
        {push.isError ? (
          <p>Não foi possível verificar este navegador.</p>
        ) : !push.data ? (
          <p>Verificando…</p>
        ) : push.data === "unsupported" ? (
          <p>Use um navegador compatível ou abra o aplicativo instalado.</p>
        ) : !publicKey && push.data !== "on" ? (
          <p>A entrega externa ainda não foi ativada pelo site.</p>
        ) : (
          <button className="chip" disabled={toggle.isPending} onClick={() => toggle.mutate()}>
            {push.data === "on" ? "Desativar neste aparelho" : "Ativar neste aparelho"}
          </button>
        )}
        {toggle.error && <p role="alert">{toggle.error.message}</p>}
      </div>
    </div>
  );
}
