import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { migrationFolder, projectRoot, readEditorMigration } from "./migration-editor-utils.mjs";

export { migrationFolder };
export const editorFile = resolve(projectRoot, "drizzle/manual/0057_event_chests_editor.sql");

/** Preserve the source migration bytes and register them atomically in Drizzle. */
export async function buildEventChestsEditorSql() {
  const { original, target, expected, previous } = await readEditorMigration(
    "0057_event_chests",
    57,
  );
  const sql = `-- ETERNAL READING — Baús de eventos — instalação pelo editor SQL
-- Copie e execute este arquivo INTEIRO, uma única vez, no banco do projeto.
-- Gerado por scripts/export-event-chests-editor.mjs. Não edite este arquivo à mão.
-- Fonte: drizzle/migrations/0057_event_chests.sql
-- SHA256 da migration original: ${target.hash}
-- Requer o histórico de 0000 a 0056. Adiciona os 13 baús temáticos e suas recompensas.
-- Não reajusta preços existentes nem altera saldos, inventários ou assinaturas.
-- Se houver erro, pare e encaminhe a mensagem completa. Não execute trechos separados.
-- Não execute outro migrador ao mesmo tempo.

BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '120s';

DO $eternal_0057_preflight$
DECLARE expected record;
BEGIN
  IF to_regclass('drizzle.__drizzle_migrations') IS NULL THEN
    RAISE EXCEPTION 'Histórico Drizzle não encontrado. A instalação foi interrompida sem aplicar 0057.';
  END IF;
  LOCK TABLE drizzle.__drizzle_migrations IN ACCESS EXCLUSIVE MODE;
  IF EXISTS (SELECT 1 FROM drizzle.__drizzle_migrations WHERE hash = '${target.hash}' AND created_at = ${target.folderMillis}) THEN
    RAISE EXCEPTION 'A migration 0057 já está registrada. Não é necessário executá-la novamente.';
  END IF;
  IF (SELECT count(*) FROM drizzle.__drizzle_migrations) <> 57 THEN
    RAISE EXCEPTION 'Histórico diferente do esperado. São necessárias exatamente 57 migrations, de 0000 a 0056. Nada foi aplicado.';
  END IF;
  FOR expected IN SELECT * FROM (VALUES
${expected}
    ) AS entries(tag, hash, created_at)
  LOOP
    IF (SELECT count(*) FROM drizzle.__drizzle_migrations h WHERE h.hash = expected.hash AND h.created_at = expected.created_at) <> 1 THEN
      RAISE EXCEPTION 'Histórico divergente em %. A instalação foi interrompida sem aplicar 0057.', expected.tag;
    END IF;
  END LOOP;
  IF to_regclass('public.chapter_reads') IS NULL OR to_regclass('public.site_event_themes') IS NULL
     OR to_regprocedure('public.open_loot_crate(uuid)') IS NULL THEN
    RAISE EXCEPTION 'Catálogo ou funções de acesso ausentes. Nada foi aplicado.';
  END IF;
END
$eternal_0057_preflight$;

-- INÍCIO DA MIGRATION ORIGINAL — conteúdo preservado integralmente
${original}-- FIM DA MIGRATION ORIGINAL

-- O registro só é confirmado junto com as tabelas e funções acima.
INSERT INTO drizzle.__drizzle_migrations (hash, created_at)
VALUES ('${target.hash}', ${target.folderMillis});

COMMIT;

SELECT '0057_event_chests' AS migracao,
  EXISTS (SELECT 1 FROM drizzle.__drizzle_migrations
    WHERE hash='${target.hash}' AND created_at=${target.folderMillis}) AS registrada,
  to_regprocedure('public.get_event_chest()') IS NOT NULL AS progresso,
  (SELECT count(*) FROM public.loot_crate_types WHERE event_kind IS NOT NULL) AS baus_de_evento;
`;
  return { sql, original, target, previous };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { sql } = await buildEventChestsEditorSql();
  if (process.argv.includes("--check")) {
    if ((await readFile(editorFile, "utf8")) !== sql)
      throw new Error("O arquivo do editor precisa ser regenerado.");
    console.log("Exportação Baús de eventos confere com a migration e o histórico do repositório.");
  } else {
    await mkdir(dirname(editorFile), { recursive: true });
    await writeFile(editorFile, sql);
    console.log(editorFile);
  }
}
