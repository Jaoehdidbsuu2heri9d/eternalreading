import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { buildPremiumEditorSql, editorFile, migrationFolder } from '../scripts/export-premium-editor.mjs';
import { migrationPrefixFixture } from './migration-prefix.fixture.mjs';

const modulePath = process.env.PREMIUM_PGLITE_MODULE;
const { PGlite } = await import(modulePath ? pathToFileURL(modulePath).href : '@electric-sql/pglite');
const db = new PGlite();
const exported = await buildPremiumEditorSql();
const prefix = await migrationPrefixFixture(migrationFolder, 52);
let passed = 0;
async function test(name, run) {
  await run();
  passed++;
  console.log(`PASS ${name}`);
}
async function scalar(sql, values = []) {
  return Object.values((await db.query(sql, values)).rows[0])[0];
}
async function rejectInstall(pattern) {
  await assert.rejects(() => db.exec(exported.sql), pattern);
  await db.exec('ROLLBACK');
}

try {
  await db.exec(await readFile(new URL('./premium-db.fixture.sql', import.meta.url), 'utf8'));
  await test('editor export preserves the exact migration bytes and Drizzle metadata', async () => {
    assert.equal(await readFile(editorFile, 'utf8'), exported.sql);
    assert.ok(exported.sql.includes(exported.original));
    assert.equal(exported.previous.length, 52);
  });
  await test('missing migration history never bootstraps an unverified database', async () => {
    await rejectInstall(/Histórico Drizzle não encontrado/);
    assert.equal(await scalar("SELECT to_regclass('public.premium_settings')"), null);
  });
  await db.exec('CREATE SCHEMA drizzle; CREATE TABLE drizzle.__drizzle_migrations(id SERIAL PRIMARY KEY, hash text NOT NULL, created_at bigint);');
  for (const migration of exported.previous) await db.query('INSERT INTO drizzle.__drizzle_migrations(hash,created_at) VALUES($1,$2)', [migration.hash, migration.folderMillis]);
  await test('a changed historical hash stops before creating premium tables', async () => {
    await db.query('UPDATE drizzle.__drizzle_migrations SET hash=$1 WHERE created_at=$2', ['invalid', exported.previous[0].folderMillis]);
    await rejectInstall(/Histórico divergente/);
    assert.equal(await scalar("SELECT to_regclass('public.premium_settings')"), null);
    await db.query('UPDATE drizzle.__drizzle_migrations SET hash=$1 WHERE created_at=$2', [exported.previous[0].hash, exported.previous[0].folderMillis]);
  });
  await test('newer or additional migrations require a fresh review', async () => {
    await db.query('INSERT INTO drizzle.__drizzle_migrations(hash,created_at) VALUES($1,$2)', ['future', exported.target.folderMillis + 1]);
    await rejectInstall(/Histórico diferente do esperado/);
    await db.query('DELETE FROM drizzle.__drizzle_migrations WHERE hash=$1', ['future']);
  });
  await test('partial premium structures are preserved instead of being overwritten', async () => {
    await db.exec('CREATE TABLE public.premium_settings(existing_value text); INSERT INTO public.premium_settings VALUES(\'preserve\');');
    await rejectInstall(/Já existem estruturas premium/);
    assert.equal(await scalar('SELECT existing_value FROM public.premium_settings'), 'preserve');
    await db.exec('DROP TABLE public.premium_settings');
  });
  await test('failure after DDL rolls back both new objects and history registration', async () => {
    await db.exec("ALTER TABLE public.cosmetics ADD CONSTRAINT fixture_reject_rewards CHECK(slug NOT LIKE 'imortal-%')");
    await rejectInstall(/fixture_reject_rewards/);
    assert.equal(await scalar("SELECT to_regclass('public.premium_settings')"), null);
    assert.equal(await scalar('SELECT count(*)::int FROM drizzle.__drizzle_migrations'), 52);
    await db.exec('ALTER TABLE public.cosmetics DROP CONSTRAINT fixture_reject_rewards');
  });
  await test('successful editor execution registers exactly the applied source migration', async () => {
    await db.exec(exported.sql);
    assert.equal(await scalar('SELECT count(*)::int FROM drizzle.__drizzle_migrations'), 53);
    assert.equal(await scalar('SELECT hash FROM drizzle.__drizzle_migrations ORDER BY created_at DESC LIMIT 1'), exported.target.hash);
    assert.equal(Number(await scalar('SELECT max(created_at) FROM drizzle.__drizzle_migrations')), exported.target.folderMillis);
    assert.equal(await scalar('SELECT count(*)::int FROM premium_catalog'), 16);
    assert.equal(await scalar('SELECT count(*)::int FROM premium_loyalty'), 4);
  });
  await test('repeating the editor export cannot duplicate its history or cosmetics', async () => {
    await rejectInstall(/0052 já está registrada/);
    assert.equal(await scalar('SELECT count(*)::int FROM drizzle.__drizzle_migrations'), 53);
    assert.equal(await scalar('SELECT count(*)::int FROM cosmetics'), 20);
  });
  await test('the real Drizzle migrator recognizes the editor installation without replaying SQL', async () => {
    await migrate(drizzle(db), { migrationsFolder: prefix.folder });
    assert.equal(await scalar('SELECT count(*)::int FROM drizzle.__drizzle_migrations'), 53);
    assert.equal(await scalar('SELECT count(*)::int FROM cosmetics'), 20);
  });
  console.log(`${passed} editor migration checks passed.`);
} finally {
  await db.close();
  await prefix.cleanup();
}
