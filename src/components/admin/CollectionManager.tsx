import { useState } from "react";
import { KIND_LABEL } from "@/lib/cosmetics";
import { atelierDb } from "@/lib/atelier";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/common/EButton";
import { Field, Input, Select } from "@/components/common/EInput";
import {
  useCollections,
  writeCollection,
  COLLECTION_CATEGORIES,
  type Collection,
} from "@/lib/cosmetic-collections";

const blank: Collection = {
  name: "",
  slug: "",
  description: "",
  category: "original",
  accent: "#b8e6fb",
  secondary: "#29234a",
  active: false,
  sort: 0,
};
export function CollectionManager() {
  const qc = useQueryClient();
  const list = useCollections(true);
  const [term, setTerm] = useState("");
  const configured = list.data?.some((c) => c.required_slots !== undefined);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<Collection | null>(null);
  const works = useQuery({
    queryKey: ["collection-work-search", term, form?.work_id],
    enabled: !!form && configured === true,
    queryFn: async () => {
      const base = atelierDb
        .from("manga")
        .select("id,title")
        .eq("published", true)
        .is("deleted_at", null);
      const { data, error } = await (form?.work_id
        ? base.eq("id", form.work_id)
        : base
            .ilike("title", "%" + term.trim() + "%")
            .order("title")
            .limit(25));
      if (error) throw error;
      return data as { id: string; title: string }[];
    },
  });
  const save = useMutation({
    mutationFn: (draft: Collection) => writeCollection(draft, editing),
    onSuccess: async () => {
      setForm(null);
      await Promise.all(
        ["cosmetic-collections", "atelier-sets", "collection-works"].map((key) =>
          qc.invalidateQueries({ queryKey: [key] }),
        ),
      );
    },
  });
  function open(item?: Collection) {
    save.reset();
    setTerm("");
    setEditing(!!item);
    setForm(item ?? blank);
  }
  if (list.isPending) return <p role="status">Carregando coleções…</p>;
  if (list.isError)
    return (
      <Button variant="ghost" onClick={() => void list.refetch()}>
        Tentar carregar coleções novamente
      </Button>
    );
  if (!list.data)
    return (
      <p className="mb-4 text-sm text-muted-foreground">
        A gestão de coleções aguarda a instalação da migração 0058.
      </p>
    );
  return (
    <section className="surface-panel mb-5 space-y-3 rounded-2xl p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">Coleções temáticas</h3>
        <Button size="sm" variant="secondary" disabled={save.isPending} onClick={() => open()}>
          + Nova coleção
        </Button>
      </div>
      <div className="flex flex-wrap gap-2">
        {list.data.map((c) => (
          <button
            type="button"
            key={c.slug}
            disabled={save.isPending}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border px-3 text-sm hover:bg-secondary"
            onClick={() => open(c)}
          >
            <span
              className="size-4 rounded-full"
              style={{ background: `linear-gradient(130deg,${c.accent},${c.secondary})` }}
            />
            {c.name}
            {!c.active && " · Oculta"}
          </button>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        Vincule as peças no cadastro de cada item. O primeiro banner em ordem de exibição vira a
        capa. Ocultar a coleção mantém as vendas avulsas e o inventário.
      </p>
      {form && (
        <form
          className="grid min-w-0 gap-3 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (form.required_slots?.length !== 1) save.mutate(form);
          }}
        >
          <Field label="Nome da coleção" htmlFor="group-name">
            <Input
              id="group-name"
              required
              minLength={2}
              maxLength={60}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </Field>
          <Field
            label="Identificador permanente"
            htmlFor="group-slug"
            hint="De 3 a 40 caracteres, em minúsculas, com números ou hífens."
          >
            <Input
              id="group-slug"
              required
              readOnly={editing}
              pattern="[a-z0-9][a-z0-9\-]{1,38}[a-z0-9]"
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase() })}
            />
          </Field>
          {configured && (
            <>
              <Field label="Obra vinculada" htmlFor="work-link">
                {!form.work_id && (
                  <Input
                    aria-label="Buscar obra publicada"
                    value={term}
                    placeholder="Buscar por título"
                    onChange={(e) => setTerm(e.target.value)}
                  />
                )}
                <Select
                  id="work-link"
                  value={form.work_id ?? ""}
                  onChange={(e) => setForm({ ...form, work_id: e.target.value || null })}
                >
                  <option value="">Sem vínculo</option>
                  {works.data?.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.title}
                    </option>
                  ))}
                  {form.work_id && !works.data?.length && (
                    <option value={form.work_id}>Vínculo atual</option>
                  )}
                </Select>
                {works.isError && (
                  <button type="button" onClick={() => void works.refetch()}>
                    Tentar carregar obras
                  </button>
                )}
              </Field>
              <fieldset className="text-xs">
                <legend>
                  Conjunto · marque duas ou mais categorias obrigatórias. Nenhuma usa todas as
                  categorias ativas.
                </legend>
                <div className="flex flex-wrap gap-x-3">
                  {Object.entries(KIND_LABEL).map(([key, name]) => (
                    <label className="inline-flex gap-1 items-center min-h-10" key={key}>
                      <input
                        type="checkbox"
                        checked={form.required_slots?.includes(key) ?? false}
                        onChange={(e) => {
                          const current = form.required_slots ?? [];
                          const next = e.target.checked
                            ? [...current, key]
                            : current.filter((x) => x !== key);
                          setForm({ ...form, required_slots: next.length ? next : null });
                        }}
                      />
                      {name}
                    </label>
                  ))}
                </div>
                {form.required_slots?.length === 1 && (
                  <p role="alert">Escolha pelo menos mais uma categoria.</p>
                )}
              </fieldset>
            </>
          )}
          <Field label="Tema" htmlFor="group-type">
            <Select
              id="group-type"
              value={form.category}
              onChange={(e) =>
                setForm({ ...form, category: e.target.value as Collection["category"] })
              }
            >
              {Object.entries(COLLECTION_CATEGORIES).map(([k, n]) => (
                <option value={k} key={k}>
                  {n}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Ordem" htmlFor="group-sort">
            <Input
              id="group-sort"
              type="number"
              min={0}
              max={100000}
              required
              value={form.sort}
              onChange={(e) => setForm({ ...form, sort: Number(e.target.value) })}
            />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Texto de apresentação" htmlFor="group-intro">
              <Input
                id="group-intro"
                required
                maxLength={220}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </Field>
          </div>
          {(["accent", "secondary"] as const).map((k) => (
            <Field
              key={k}
              htmlFor={"group-" + k}
              label={k === "accent" ? "Cor da luz" : "Cor de fundo"}
            >
              <Input
                id={"group-" + k}
                type="color"
                value={form[k]}
                onChange={(e) => setForm({ ...form, [k]: e.target.value })}
              />
            </Field>
          ))}
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => setForm({ ...form, active: e.target.checked })}
            />
            Mostrar na vitrine
          </label>
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              disabled={save.isPending}
              onClick={() => setForm(null)}
            >
              Cancelar
            </Button>
            <Button disabled={save.isPending} type="submit">
              Salvar coleção
            </Button>
          </div>
        </form>
      )}
      {save.error && <p role="alert">{save.error.message}</p>}
      {save.isSuccess && <p role="status">Coleção salva.</p>}
    </section>
  );
}
