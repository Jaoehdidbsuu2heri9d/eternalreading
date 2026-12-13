import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { migrationFolder, projectRoot, readEditorMigration } from './migration-editor-utils.mjs';

export { migrationFolder, projectRoot };
export const editorFile = resolve(projectRoot, 'drizzle/manual/0052_premium_immortals_editor.sql');

/** Export the unchanged repository migration with atomic history bookkeeping. */
export async function buildPremiumEditorSql() {
  const index = 52;
  const { original, target, expected, previous } = await readEditorMigration('0052_premium_immortals', index);
  const sql = `-- ETERNAL READING — Salão dos Imortais — instalação pelo editor SQL
-- Copie e execute este arquivo INTEIRO, uma única vez, no banco do projeto.
-- Gerado por scripts/export-premium-editor.mjs. Não edite este arquivo à mão.
-- Fonte: drizzle/migrations/0052_premium_immortals.sql
-- SHA256 da migration original: ${target.hash}
-- Se houver erro, pare e encaminhe a mensagem completa. Não execute trechos separados.
-- Não execute outro migrador ao mesmo tempo.

BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '120s';

DO $eternal_0052_preflight$
DECLARE expected record;
BEGIN
  IF to_regclass('drizzle.__drizzle_migrations') IS NULL THEN
    RAISE EXCEPTION 'Histórico Drizzle não encontrado. A instalação foi interrompida sem aplicar 0052.';
  END IF;
  LOCK TABLE drizzle.__drizzle_migrations IN ACCESS EXCLUSIVE MODE;
  IF EXISTS (SELECT 1 FROM drizzle.__drizzle_migrations WHERE hash = '${target.hash}' AND created_at = ${target.folderMillis}) THEN
    RAISE EXCEPTION 'A migration 0052 já está registrada. Não é necessário executá-la novamente.';
  END IF;
  IF (SELECT count(*) FROM drizzle.__drizzle_migrations) <> ${index} THEN
    RAISE EXCEPTION 'Histórico diferente do esperado. São necessárias exatamente 52 migrations, de 0000 a 0051. Nada foi aplicado.';
  END IF;
  FOR expected IN SELECT * FROM (VALUES
${expected}
    ) AS entries(tag, hash, created_at)
  LOOP
    IF (SELECT count(*) FROM drizzle.__drizzle_migrations h WHERE h.hash = expected.hash AND h.created_at = expected.created_at) <> 1 THEN
      RAISE EXCEPTION 'Histórico divergente em %. A instalação foi interrompida sem aplicar 0052.', expected.tag;
    END IF;
  END LOOP;
  IF EXISTS (SELECT 1 FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace
    WHERE n.nspname='public' AND c.relname IN ('premium_settings','premium_benefit_versions','premium_catalog','premium_cycles','premium_cosmetic_claims','premium_preferences','premium_presets','premium_loyalty')) THEN
    RAISE EXCEPTION 'Já existem estruturas premium sem o registro esperado. É necessário verificar o estado do banco antes de continuar.';
  END IF;
END
$eternal_0052_preflight$;

-- INÍCIO DA MIGRATION ORIGINAL — conteúdo preservado integralmente
${original}-- FIM DA MIGRATION ORIGINAL

-- O registro só é confirmado junto com todas as alterações acima.
INSERT INTO drizzle.__drizzle_migrations (hash, created_at)
VALUES ('${target.hash}', ${target.folderMillis});

COMMIT;

SELECT '0052_premium_immortals' AS migracao,
  EXISTS (SELECT 1 FROM drizzle.__drizzle_migrations
    WHERE hash='${target.hash}' AND created_at=${target.folderMillis}) AS registrada,
  to_regclass('public.premium_settings') IS NOT NULL AS estrutura_disponivel;
`;
  return { sql, original, target, previous };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { sql } = await buildPremiumEditorSql();
  if (process.argv.includes('--check')) {
    if (await readFile(editorFile, 'utf8') !== sql) throw new Error('O arquivo do editor precisa ser regenerado.');
    console.log('Exportação SQL confere com a migration e o histórico do repositório.');
  } else {
    await mkdir(dirname(editorFile), { recursive: true });
    await writeFile(editorFile, sql);
    console.log(editorFile);
  }
}
