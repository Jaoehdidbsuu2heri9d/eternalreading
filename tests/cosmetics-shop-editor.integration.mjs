import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { buildCosmeticShopEditorSql, editorFile, migrationFolder } from '../scripts/export-cosmetic-shop-editor.mjs';
import { installCosmeticsShopFixture } from './cosmetics-shop.fixture.mjs';
import { migrationPrefixFixture } from './migration-prefix.fixture.mjs';

const modulePath = process.env.PREMIUM_PGLITE_MODULE;
const { PGlite } = await import(modulePath ? pathToFileURL(modulePath).href : '@electric-sql/pglite');
const db = new PGlite();
const exported = await buildCosmeticShopEditorSql();
const prefix = await migrationPrefixFixture(migrationFolder, 53);
let passed = 0;

async function test(name, run) {
  try {
    await run();
    passed++;
    console.log(`PASS ${name}`);
  } catch (error) {
    console.error(`FAIL ${name}`);
    throw error;
  }
}
async function scalar(sql, values = []) {
  return Object.values((await db.query(sql, values)).rows[0])[0];
}
async function rejectInstall(pattern) {
  await assert.rejects(() => db.exec(exported.sql), pattern);
  await db.exec('ROLLBACK');
}
async function snapshot(tables) {
  const result = {};
  for (const table of tables) result[table] = await scalar(`SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text),'[]'::jsonb) FROM public.${table} t`);
  return result;
}

try {
  await installCosmeticsShopFixture(db);
  const user = await scalar('INSERT INTO auth.users VALUES(gen_random_uuid()) RETURNING id');
  await db.query('INSERT INTO profiles(id) VALUES($1)', [user]);
  await scalar("SELECT coins_apply($1,1000,'admin','Fixture balance',NULL,NULL,NULL)", [user]);
  const frame = await scalar(`INSERT INTO cosmetics(slug,name,description,kind,rarity,preview,coin_price,in_shop,availability,sold,stock)
    VALUES('frame-aura','Aura Serena','Existing item','frame','epic','#aabbcc',200,true,'shop',4,9) RETURNING id`);
  await db.query("INSERT INTO user_cosmetics(user_id,cosmetic_id,equipped,source) VALUES($1,$2,true,'shop')", [user, frame]);
  const immutableTables = ['coin_wallets', 'coin_transactions', 'user_cosmetics', 'subscription_plans', 'premium_catalog', 'premium_loyalty'];
  const initialState = await snapshot(immutableTables);

  await test('shop editor export preserves exact source bytes and the Drizzle hash/timestamp', async () => {
    assert.equal(await readFile(editorFile, 'utf8'), exported.sql);
    assert.ok(exported.sql.includes(exported.original));
    assert.equal(exported.previous.length, 53);
    assert.equal(exported.target.folderMillis, 1797166194031);
    assert.equal(exported.previous.at(-1).folderMillis, 1797166194030);
    assert.match(exported.sql, /LOCK TABLE drizzle\.__drizzle_migrations IN ACCESS EXCLUSIVE MODE/);
  });
  await test('missing history refuses installation without creating a replacement history', async () => {
    await rejectInstall(/Histórico Drizzle não encontrado/);
    assert.equal(await scalar("SELECT to_regclass('drizzle.__drizzle_migrations')"), null);
    assert.equal(await scalar('SELECT coin_price FROM cosmetics WHERE id=$1', [frame]), 200);
  });
  await db.exec('CREATE SCHEMA drizzle; CREATE TABLE drizzle.__drizzle_migrations(id SERIAL PRIMARY KEY,hash text NOT NULL,created_at bigint);');
  for (const migration of exported.previous) await db.query('INSERT INTO drizzle.__drizzle_migrations(hash,created_at) VALUES($1,$2)', [migration.hash, migration.folderMillis]);

  await test('a changed 0052 hash stops before shop writes', async () => {
    const prior = exported.previous.at(-1);
    await db.query('UPDATE drizzle.__drizzle_migrations SET hash=$1 WHERE created_at=$2', ['changed', prior.folderMillis]);
    await rejectInstall(/Histórico divergente em 0052/);
    assert.equal(await scalar('SELECT coin_price FROM cosmetics WHERE id=$1', [frame]), 200);
    await db.query('UPDATE drizzle.__drizzle_migrations SET hash=$1 WHERE created_at=$2', [prior.hash, prior.folderMillis]);
  });
  await test('additional history entries cannot be silently skipped', async () => {
    await db.query('INSERT INTO drizzle.__drizzle_migrations(hash,created_at) VALUES($1,$2)', ['future', exported.target.folderMillis + 1]);
    await rejectInstall(/Histórico diferente do esperado/);
    await db.query('DELETE FROM drizzle.__drizzle_migrations WHERE hash=$1', ['future']);
  });
  await test('duplicate history pairs fail even when the total row count is correct', async () => {
    const first = exported.previous[0], second = exported.previous[1];
    await db.query('UPDATE drizzle.__drizzle_migrations SET hash=$1,created_at=$2 WHERE created_at=$3', [first.hash, first.folderMillis, second.folderMillis]);
    await rejectInstall(/Histórico divergente/);
    await db.query('DELETE FROM drizzle.__drizzle_migrations WHERE hash=$1 AND created_at=$2', [first.hash, first.folderMillis]);
    for (const prior of [first, second]) await db.query('INSERT INTO drizzle.__drizzle_migrations(hash,created_at) VALUES($1,$2)', [prior.hash, prior.folderMillis]);
  });
  await test('an absent original purchase function blocks an incomplete schema', async () => {
    await db.exec('ALTER FUNCTION public.buy_cosmetic(uuid) RENAME TO fixture_missing_buy_cosmetic');
    try { await rejectInstall(/funções existentes da loja estão incompletas/); }
    finally { await db.exec('ALTER FUNCTION public.fixture_missing_buy_cosmetic(uuid) RENAME TO buy_cosmetic'); }
  });
  await test('an unregistered quote function is preserved for review rather than overwritten', async () => {
    await db.exec('CREATE FUNCTION public.buy_cosmetic_quoted(uuid,integer) RETURNS integer LANGUAGE sql AS $$ SELECT 42 $$;');
    await rejectInstall(/Já existem estruturas de cosméticos da 0053/);
    assert.equal(await scalar('SELECT buy_cosmetic_quoted(NULL,NULL)'), 42);
    await db.exec('DROP FUNCTION public.buy_cosmetic_quoted(uuid,integer)');
  });
  await test('an unregistered new effect is preserved for review rather than overwritten', async () => {
    await db.query("INSERT INTO cosmetics(slug,name,description,kind,rarity,preview) VALUES('profile-effect-aurora','Preserve me','Existing partial item','effect','epic','#fff')");
    await rejectInstall(/Já existem estruturas de cosméticos da 0053/);
    assert.equal(await scalar("SELECT name FROM cosmetics WHERE slug='profile-effect-aurora'"), 'Preserve me');
    await db.query("DELETE FROM cosmetics WHERE slug='profile-effect-aurora'");
  });
  await test('failure after repricing rolls back prices, audit, new items, function and history', async () => {
    const before = await snapshot(['cosmetics', 'admin_logs', ...immutableTables]);
    await db.exec("ALTER TABLE cosmetics ADD CONSTRAINT fixture_reject_effects CHECK(slug NOT LIKE 'profile-effect-%')");
    try {
      await rejectInstall(/fixture_reject_effects/);
      assert.deepEqual(await snapshot(['cosmetics', 'admin_logs', ...immutableTables]), before);
      assert.equal(await scalar("SELECT to_regprocedure('public.buy_cosmetic_quoted(uuid,integer)')"), null);
      assert.equal(await scalar('SELECT count(*)::int FROM drizzle.__drizzle_migrations'), 53);
      assert.equal(await scalar("SELECT has_function_privilege('authenticated','public.buy_cosmetic(uuid)','EXECUTE')"), true);
    } finally { await db.exec('ALTER TABLE cosmetics DROP CONSTRAINT fixture_reject_effects'); }
  });
  await test('successful installation registers exactly 0053 and changes only the intended shop data', async () => {
    await db.exec(exported.sql);
    assert.equal(await scalar('SELECT count(*)::int FROM drizzle.__drizzle_migrations'), 54);
    assert.equal(await scalar('SELECT hash FROM drizzle.__drizzle_migrations ORDER BY created_at DESC LIMIT 1'), exported.target.hash);
    assert.equal(Number(await scalar('SELECT max(created_at) FROM drizzle.__drizzle_migrations')), exported.target.folderMillis);
    assert.equal(await scalar("SELECT count(*)::int FROM cosmetics WHERE slug LIKE 'profile-effect-%'"), 6);
    assert.deepEqual((await db.query('SELECT coin_price,sold,stock FROM cosmetics WHERE id=$1', [frame])).rows[0], { coin_price: 300, sold: 4, stock: 9 });
    assert.equal(await scalar("SELECT has_function_privilege('authenticated','public.buy_cosmetic(uuid)','EXECUTE')"), false);
    assert.equal(await scalar("SELECT has_function_privilege('authenticated','public.buy_cosmetic_quoted(uuid,integer)','EXECUTE')"), true);
    assert.deepEqual(await snapshot(immutableTables), initialState);
  });
  await test('repeat installation is rejected without duplicating history, effects or repricing', async () => {
    const before = await snapshot(['cosmetics', 'admin_logs', ...immutableTables]);
    await rejectInstall(/0053 já está registrada/);
    assert.deepEqual(await snapshot(['cosmetics', 'admin_logs', ...immutableTables]), before);
    assert.equal(await scalar('SELECT count(*)::int FROM drizzle.__drizzle_migrations'), 54);
  });
  await test('the real Drizzle migrator recognizes the editor installation without replaying 0053', async () => {
    const before = await snapshot(['cosmetics', 'admin_logs', ...immutableTables]);
    await migrate(drizzle(db), { migrationsFolder: prefix.folder });
    assert.deepEqual(await snapshot(['cosmetics', 'admin_logs', ...immutableTables]), before);
    assert.equal(await scalar('SELECT count(*)::int FROM drizzle.__drizzle_migrations'), 54);
  });
  console.log(`${passed} cosmetic shop editor checks passed.`);
} finally {
  await db.close();
  await prefix.cleanup();
}
