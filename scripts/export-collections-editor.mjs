import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { migrationFolder, projectRoot, readEditorMigration } from "./migration-editor-utils.mjs";

export { migrationFolder };
export const editorFile = resolve(
  projectRoot,
  "drizzle/manual/0058_cosmetic_collections_editor.sql",
);

/** Preserve the source migration bytes and register them atomically in Drizzle. */
export async function buildCollectionsEditorSql() {
  const { original, target, expected, previous } = await readEditorMigration(
    "0058_cosmetic_collections",
    58,
  );
  const sql = `-- ETERNAL READING — Coleções de cosméticos — instalação pelo editor SQL
-- Copie e execute este arquivo INTEIRO, uma única vez, no banco do projeto.
-- Gerado por scripts/export-collections-editor.mjs. Não edite este arquivo à mão.
-- Fonte: drizzle/migrations/0058_cosmetic_collections.sql
-- SHA256 da migration original: ${target.hash}
-- Requer o histórico de 0000 a 0057. Adiciona coleções e o editor de visuais.
-- Não reajusta preços existentes nem altera saldos, inventários ou assinaturas.
-- Se houver erro, pare e encaminhe a mensagem completa. Não execute trechos separados.
-- Não execute outro migrador ao mesmo tempo.

BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '120s';

DO $eternal_0058_preflight$
DECLARE expected record;
BEGIN
  IF to_regclass('drizzle.__drizzle_migrations') IS NULL THEN
    RAISE EXCEPTION 'Histórico Drizzle não encontrado. A instalação foi interrompida sem aplicar 0058.';
  END IF;
  LOCK TABLE drizzle.__drizzle_migrations IN ACCESS EXCLUSIVE MODE;
  IF EXISTS (SELECT 1 FROM drizzle.__drizzle_migrations WHERE hash = '${target.hash}' AND created_at = ${target.folderMillis}) THEN
    RAISE EXCEPTION 'A migration 0058 já está registrada. Não é necessário executá-la novamente.';
  END IF;
  IF (SELECT count(*) FROM drizzle.__drizzle_migrations) <> 58 THEN
    RAISE EXCEPTION 'Histórico diferente do esperado. São necessárias exatamente 58 migrations, de 0000 a 0057. Nada foi aplicado.';
  END IF;
  FOR expected IN SELECT * FROM (VALUES
${expected}
    ) AS entries(tag, hash, created_at)
  LOOP
    IF (SELECT count(*) FROM drizzle.__drizzle_migrations h WHERE h.hash = expected.hash AND h.created_at = expected.created_at) <> 1 THEN
      RAISE EXCEPTION 'Histórico divergente em %. A instalação foi interrompida sem aplicar 0058.', expected.tag;
    END IF;
  END LOOP;
  IF to_regclass('public.cosmetics') IS NULL OR to_regclass('public.user_cosmetics') IS NULL
     OR to_regprocedure('public.buy_cosmetic_quoted(uuid,integer)') IS NULL THEN
    RAISE EXCEPTION 'Catálogo ou funções de acesso ausentes. Nada foi aplicado.';
  END IF;
END
$eternal_0058_preflight$;

-- INÍCIO DA MIGRATION ORIGINAL — conteúdo preservado integralmente
${original}-- FIM DA MIGRATION ORIGINAL

-- O registro só é confirmado junto com as tabelas e funções acima.
INSERT INTO drizzle.__drizzle_migrations (hash, created_at)
VALUES ('${target.hash}', ${target.folderMillis});

COMMIT;

SELECT '0058_cosmetic_collections' AS migracao,
  EXISTS (SELECT 1 FROM drizzle.__drizzle_migrations
    WHERE hash='${target.hash}' AND created_at=${target.folderMillis}) AS registrada,
  to_regprocedure('public.save_cosmetic_outfit(uuid[],uuid[])') IS NOT NULL AS editor,
  (SELECT count(*) FROM public.cosmetics WHERE collection_slug IS NOT NULL) AS itens;
`;
  return { sql, original, target, previous };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { sql } = await buildCollectionsEditorSql();
  if (process.argv.includes("--check")) {
    if ((await readFile(editorFile, "utf8")) !== sql)
      throw new Error("O arquivo do editor precisa ser regenerado.");
    console.log(
      "Exportação Coleções de cosméticos confere com a migration e o histórico do repositório.",
    );
  } else {
    await mkdir(dirname(editorFile), { recursive: true });
    await writeFile(editorFile, sql);
    console.log(editorFile);
  }
}
