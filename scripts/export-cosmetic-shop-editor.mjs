import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { migrationFolder, projectRoot, readEditorMigration } from './migration-editor-utils.mjs';

export { migrationFolder };
export const editorFile = resolve(projectRoot, 'drizzle/manual/0053_cosmetic_effects_shop_editor.sql');

/** Export the unchanged shop migration with atomic history bookkeeping. */
export async function buildCosmeticShopEditorSql() {
  const { original, target, expected, previous } = await readEditorMigration('0053_cosmetic_effects_shop', 53);
  const sql = `-- ETERNAL READING — efeitos de perfil e loja — instalação pelo editor SQL
-- Copie e execute este arquivo INTEIRO, uma única vez, no banco do projeto.
-- Gerado por scripts/export-cosmetic-shop-editor.mjs. Não edite este arquivo à mão.
-- Fonte: drizzle/migrations/0053_cosmetic_effects_shop.sql
-- SHA256 da migration original: ${target.hash}
-- Requer o histórico de 0000 a 0052. Altera somente cosméticos e preços em Coins.
-- Se houver erro, pare e encaminhe a mensagem completa. Não execute trechos separados.
-- Não execute outro migrador ao mesmo tempo.

BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '120s';

DO $eternal_0053_preflight$
DECLARE expected record;
BEGIN
  IF to_regclass('drizzle.__drizzle_migrations') IS NULL THEN
    RAISE EXCEPTION 'Histórico Drizzle não encontrado. A instalação foi interrompida sem aplicar 0053.';
  END IF;
  LOCK TABLE drizzle.__drizzle_migrations IN ACCESS EXCLUSIVE MODE;
  IF EXISTS (SELECT 1 FROM drizzle.__drizzle_migrations WHERE hash = '${target.hash}' AND created_at = ${target.folderMillis}) THEN
    RAISE EXCEPTION 'A migration 0053 já está registrada. Não é necessário executá-la novamente.';
  END IF;
  IF (SELECT count(*) FROM drizzle.__drizzle_migrations) <> 53 THEN
    RAISE EXCEPTION 'Histórico diferente do esperado. São necessárias exatamente 53 migrations, de 0000 a 0052. Nada foi aplicado.';
  END IF;
  FOR expected IN SELECT * FROM (VALUES
${expected}
    ) AS entries(tag, hash, created_at)
  LOOP
    IF (SELECT count(*) FROM drizzle.__drizzle_migrations h WHERE h.hash = expected.hash AND h.created_at = expected.created_at) <> 1 THEN
      RAISE EXCEPTION 'Histórico divergente em %. A instalação foi interrompida sem aplicar 0053.', expected.tag;
    END IF;
  END LOOP;
  IF to_regclass('public.cosmetics') IS NULL OR to_regclass('public.user_cosmetics') IS NULL
     OR to_regclass('public.coin_wallets') IS NULL OR to_regclass('public.coin_transactions') IS NULL
     OR to_regclass('public.cosmetic_events') IS NULL OR to_regclass('public.profiles') IS NULL THEN
    RAISE EXCEPTION 'As tabelas existentes da loja estão incompletas. Nada foi aplicado.';
  END IF;
  IF to_regprocedure('public.buy_cosmetic(uuid)') IS NULL
     OR to_regprocedure('public.equip_cosmetic(uuid)') IS NULL
     OR to_regprocedure('public.cosmetic_available(public.cosmetics)') IS NULL
     OR to_regprocedure('public.coins_apply(uuid,integer,text,text,text,uuid,uuid)') IS NULL THEN
    RAISE EXCEPTION 'As funções existentes da loja estão incompletas. Nada foi aplicado.';
  END IF;
  IF to_regprocedure('public.buy_cosmetic_quoted(uuid,integer)') IS NOT NULL
     OR EXISTS (SELECT 1 FROM public.cosmetics WHERE slug IN
       ('profile-effect-aurora','profile-effect-starfall','profile-effect-sakura',
        'profile-effect-embers','profile-effect-prism','profile-effect-eclipse')) THEN
    RAISE EXCEPTION 'Já existem estruturas de cosméticos da 0053 sem o registro esperado. Verifique o estado do banco antes de continuar.';
  END IF;
END
$eternal_0053_preflight$;

-- INÍCIO DA MIGRATION ORIGINAL — conteúdo preservado integralmente
${original}-- FIM DA MIGRATION ORIGINAL

-- O registro só é confirmado junto com todas as alterações acima.
INSERT INTO drizzle.__drizzle_migrations (hash, created_at)
VALUES ('${target.hash}', ${target.folderMillis});

COMMIT;

SELECT '0053_cosmetic_effects_shop' AS migracao,
  EXISTS (SELECT 1 FROM drizzle.__drizzle_migrations
    WHERE hash='${target.hash}' AND created_at=${target.folderMillis}) AS registrada,
  to_regprocedure('public.buy_cosmetic_quoted(uuid,integer)') IS NOT NULL AS compra_cotada_disponivel,
  (SELECT count(*) FROM public.cosmetics WHERE slug IN
    ('profile-effect-aurora','profile-effect-starfall','profile-effect-sakura',
     'profile-effect-embers','profile-effect-prism','profile-effect-eclipse')) AS efeitos_criados;
`;
  return { sql, original, target, previous };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { sql } = await buildCosmeticShopEditorSql();
  if (process.argv.includes('--check')) {
    if (await readFile(editorFile, 'utf8') !== sql) throw new Error('O arquivo do editor precisa ser regenerado.');
    console.log('Exportação da loja confere com a migration e o histórico do repositório.');
  } else {
    await mkdir(dirname(editorFile), { recursive: true });
    await writeFile(editorFile, sql);
    console.log(editorFile);
  }
}
