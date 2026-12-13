/** Atomic manual installation, checked against a real isolated PostgreSQL engine. */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import {
  buildProfileAnimeEditorSql,
  editorFile,
  migrationFolder,
} from "../scripts/export-profile-anime-editor.mjs";
import {
  immutableShopTables,
  installProfileEffectsFixture,
  snapshotTables,
} from "./profile-anime-effects.fixture.mjs";
import { migrationPrefixFixture } from "./migration-prefix.fixture.mjs";

const modulePath = process.env.PREMIUM_PGLITE_MODULE;
const { PGlite } = await import(
  modulePath ? pathToFileURL(modulePath).href : "@electric-sql/pglite"
);
const db = new PGlite();
const exported = await buildProfileAnimeEditorSql();
const prefix = await migrationPrefixFixture(migrationFolder, 54);
const allTables = ["cosmetics", "frame_categories", "admin_logs", ...immutableShopTables];
let passed = 0;

async function scalar(sql, values = []) {
  return Object.values((await db.query(sql, values)).rows[0])[0];
}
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
async function rejectInstall(pattern) {
  const before = await snapshotTables(db, allTables);
  await assert.rejects(() => db.exec(exported.sql), pattern);
  await db.exec("ROLLBACK");
  assert.deepEqual(await snapshotTables(db, allTables), before);
}

try {
  await installProfileEffectsFixture(db);
  const user = await scalar("INSERT INTO auth.users VALUES(gen_random_uuid()) RETURNING id");
  await db.query("INSERT INTO profiles(id) VALUES($1)", [user]);
  await scalar("SELECT coins_apply($1,5000,'admin','Fixture balance',NULL,NULL,NULL)", [user]);
  const oldEffect = await scalar("SELECT id FROM cosmetics WHERE slug='profile-effect-aurora'");
  await db.query(
    "INSERT INTO user_cosmetics(user_id,cosmetic_id,equipped,source) VALUES($1,$2,true,'shop')",
    [user, oldEffect],
  );
  const originalCatalog = (await db.query("SELECT * FROM cosmetics ORDER BY slug")).rows;
  const originalState = await snapshotTables(db, immutableShopTables);

  await test("export contains the exact migration bytes and Drizzle hash/timestamp with an exclusive history lock", async () => {
    assert.equal(await readFile(editorFile, "utf8"), exported.sql);
    assert.ok(exported.sql.includes(exported.original));
    assert.equal(exported.previous.length, 54);
    assert.equal(exported.target.folderMillis, 1797166194032);
    assert.equal(exported.previous.at(-1).folderMillis, 1797166194031);
    assert.match(exported.sql, /LOCK TABLE drizzle\.__drizzle_migrations IN ACCESS EXCLUSIVE MODE/);
  });
  await test("missing migration history is refused without creating or inventing records", async () => {
    await rejectInstall(/Histórico Drizzle não encontrado/);
    assert.equal(await scalar("SELECT to_regclass('drizzle.__drizzle_migrations')"), null);
  });
  await db.exec(
    "CREATE SCHEMA drizzle; CREATE TABLE drizzle.__drizzle_migrations(id SERIAL PRIMARY KEY,hash text NOT NULL,created_at bigint);",
  );
  for (const prior of exported.previous)
    await db.query("INSERT INTO drizzle.__drizzle_migrations(hash,created_at) VALUES($1,$2)", [
      prior.hash,
      prior.folderMillis,
    ]);

  await test("a changed 0053 hash blocks the installation before catalog writes", async () => {
    const prior = exported.previous.at(-1);
    await db.query("UPDATE drizzle.__drizzle_migrations SET hash=$1 WHERE created_at=$2", [
      "changed",
      prior.folderMillis,
    ]);
    await rejectInstall(/Histórico divergente em 0053/);
    await db.query("UPDATE drizzle.__drizzle_migrations SET hash=$1 WHERE created_at=$2", [
      prior.hash,
      prior.folderMillis,
    ]);
  });
  await test("a missing earlier record or additional future record cannot be silently skipped", async () => {
    const first = exported.previous[0];
    await db.query("DELETE FROM drizzle.__drizzle_migrations WHERE hash=$1", [first.hash]);
    await rejectInstall(/Histórico diferente do esperado/);
    await db.query("INSERT INTO drizzle.__drizzle_migrations(hash,created_at) VALUES($1,$2)", [
      first.hash,
      first.folderMillis,
    ]);
    await db.query("INSERT INTO drizzle.__drizzle_migrations(hash,created_at) VALUES($1,$2)", [
      "future",
      exported.target.folderMillis + 1,
    ]);
    await rejectInstall(/Histórico diferente do esperado/);
    await db.query("DELETE FROM drizzle.__drizzle_migrations WHERE hash='future'");
  });
  await test("duplicate historical pairs fail even with exactly 54 rows", async () => {
    const first = exported.previous[0],
      second = exported.previous[1];
    await db.query(
      "UPDATE drizzle.__drizzle_migrations SET hash=$1,created_at=$2 WHERE created_at=$3",
      [first.hash, first.folderMillis, second.folderMillis],
    );
    await rejectInstall(/Histórico divergente/);
    await db.query("DELETE FROM drizzle.__drizzle_migrations WHERE hash=$1 AND created_at=$2", [
      first.hash,
      first.folderMillis,
    ]);
    for (const prior of [first, second])
      await db.query("INSERT INTO drizzle.__drizzle_migrations(hash,created_at) VALUES($1,$2)", [
        prior.hash,
        prior.folderMillis,
      ]);
  });
  await test("an absent quoted-purchase function blocks an incomplete 0053 installation", async () => {
    await db.exec(
      "ALTER FUNCTION public.buy_cosmetic_quoted(uuid,integer) RENAME TO fixture_missing_quote",
    );
    try {
      await rejectInstall(/funções existentes da loja estão incompletas/);
    } finally {
      await db.exec(
        "ALTER FUNCTION public.fixture_missing_quote(uuid,integer) RENAME TO buy_cosmetic_quoted",
      );
    }
  });
  await test("an absent category table blocks installation before any effect seed", async () => {
    await db.exec("ALTER TABLE public.frame_categories RENAME TO fixture_missing_categories");
    try {
      await assert.rejects(
        () => db.exec(exported.sql),
        /tabelas existentes da loja estão incompletas/,
      );
      await db.exec("ROLLBACK");
      assert.deepEqual(
        (await db.query("SELECT * FROM cosmetics ORDER BY slug")).rows,
        originalCatalog,
      );
    } finally {
      await db.exec("ALTER TABLE public.fixture_missing_categories RENAME TO frame_categories");
    }
  });
  await test("an existing unregistered 0054 effect is preserved for review rather than replaced", async () => {
    await db.query(
      "INSERT INTO cosmetics(slug,name,description,kind,rarity,preview) VALUES('profile-effect-storm','Preserve this item','Partial item','effect','epic','#fff')",
    );
    await rejectInstall(/Já existem efeitos da 0054 sem o registro esperado/);
    assert.equal(
      await scalar("SELECT name FROM cosmetics WHERE slug='profile-effect-storm'"),
      "Preserve this item",
    );
    await db.query("DELETE FROM cosmetics WHERE slug='profile-effect-storm'");
  });
  await test("a catalog failure rolls back newly inserted categories, effects, audit and migration history", async () => {
    await db.exec(
      "ALTER TABLE cosmetics ADD CONSTRAINT fixture_reject_dragon CHECK (slug <> 'profile-effect-dragon')",
    );
    try {
      await rejectInstall(/fixture_reject_dragon/);
      assert.equal(await scalar("SELECT count(*)::int FROM drizzle.__drizzle_migrations"), 54);
      assert.equal(
        await scalar(
          "SELECT count(*)::int FROM frame_categories WHERE slug IN ('shinobi','manhwa')",
        ),
        0,
      );
    } finally {
      await db.exec("ALTER TABLE cosmetics DROP CONSTRAINT fixture_reject_dragon");
    }
  });
  await test("a final history-write failure rolls back the otherwise complete catalog installation", async () => {
    await db.exec(`CREATE FUNCTION drizzle.fixture_reject_history() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN IF NEW.created_at=${exported.target.folderMillis} THEN RAISE EXCEPTION 'fixture final history failure'; END IF; RETURN NEW; END $$;
      CREATE TRIGGER fixture_reject_history BEFORE INSERT ON drizzle.__drizzle_migrations FOR EACH ROW EXECUTE FUNCTION drizzle.fixture_reject_history();`);
    try {
      await rejectInstall(/fixture final history failure/);
      assert.equal(await scalar("SELECT count(*)::int FROM drizzle.__drizzle_migrations"), 54);
    } finally {
      await db.exec(
        "DROP TRIGGER fixture_reject_history ON drizzle.__drizzle_migrations; DROP FUNCTION drizzle.fixture_reject_history();",
      );
    }
  });
  await test("successful installation adds exactly eight effects and preserves an existing category edit", async () => {
    await db.query(
      "INSERT INTO frame_categories(slug,name,sort) VALUES('shinobi','My Shinobi',45)",
    );
    await db.exec(exported.sql);
    assert.equal(await scalar("SELECT count(*)::int FROM drizzle.__drizzle_migrations"), 55);
    assert.equal(
      await scalar(
        "SELECT hash FROM drizzle.__drizzle_migrations ORDER BY created_at DESC LIMIT 1",
      ),
      exported.target.hash,
    );
    assert.equal(
      Number(await scalar("SELECT max(created_at) FROM drizzle.__drizzle_migrations")),
      exported.target.folderMillis,
    );
    assert.equal(
      await scalar("SELECT count(*)::int FROM cosmetics WHERE slug LIKE 'profile-effect-%'"),
      14,
    );
    assert.equal(
      await scalar("SELECT count(*)::int FROM frame_categories WHERE slug IN ('shinobi','manhwa')"),
      2,
    );
    assert.deepEqual(
      (await db.query("SELECT name,sort FROM frame_categories WHERE slug='shinobi'")).rows[0],
      { name: "My Shinobi", sort: 45 },
    );
    for (const row of originalCatalog)
      assert.deepEqual(
        (await db.query("SELECT * FROM cosmetics WHERE id=$1", [row.id])).rows[0],
        row,
      );
    assert.deepEqual(await snapshotTables(db, immutableShopTables), originalState);
  });
  await test("repeat editor installation is rejected without duplicating data or history", async () => {
    await rejectInstall(/0054 já está registrada/);
    assert.equal(await scalar("SELECT count(*)::int FROM drizzle.__drizzle_migrations"), 55);
  });
  await test("the actual Drizzle migrator recognizes the manual installation without replaying it", async () => {
    const before = await snapshotTables(db, allTables);
    await migrate(drizzle(db), { migrationsFolder: prefix.folder });
    assert.deepEqual(await snapshotTables(db, allTables), before);
    assert.equal(await scalar("SELECT count(*)::int FROM drizzle.__drizzle_migrations"), 55);
  });
  console.log(`${passed} anime profile editor checks passed.`);
} finally {
  await db.close();
  await prefix.cleanup();
}
