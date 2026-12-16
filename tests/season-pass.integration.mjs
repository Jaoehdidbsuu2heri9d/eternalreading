import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { buildPassEditorSql, editorFile } from "../scripts/export-pass-editor.mjs";
import { installProfileEffectsFixture } from "./profile-anime-effects.fixture.mjs";

const modulePath = process.env.PREMIUM_PGLITE_MODULE;
const { PGlite } = await import(
  modulePath ? pathToFileURL(modulePath).href : "@electric-sql/pglite"
);
const db = new PGlite();
const scalar = async (sql, args = []) => Object.values((await db.query(sql, args)).rows[0])[0];
const snapshot = () => scalar("SELECT public.get_season_pass()");
const claim = (season, id = null) =>
  scalar("SELECT public.claim_season_reward($1,$2)", [season, id]);
const login = async (uid) => {
  await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)", [uid]);
  await db.exec("SET ROLE authenticated");
};
const createReader = async () => {
  const id = await scalar("INSERT INTO auth.users VALUES(gen_random_uuid()) RETURNING id");
  await db.query("INSERT INTO profiles(id) VALUES($1)", [id]);
  return id;
};
const addReads = async (uid, count, offset = "0 days") => {
  await db.exec("RESET ROLE");
  await db.query(
    `INSERT INTO public.chapter_reads
      SELECT $1, gen_random_uuid(), now() + $3::interval FROM generate_series(1,$2::int)`,
    [uid, count, offset],
  );
  await login(uid);
};
const advance = async (uid) => {
  await db.exec(`RESET ROLE;
    UPDATE pass_private.seasons SET starts_at = starts_at - interval '60 days',
      ends_at = ends_at - interval '60 days' WHERE season=1;
    UPDATE pass_private.seasons SET starts_at = starts_at - interval '60 days',
      ends_at = ends_at - interval '60 days' WHERE season=2;`);
  await login(uid);
};
try {
  await installProfileEffectsFixture(db);
  await db.exec(`
    CREATE SCHEMA drizzle;
    CREATE TABLE drizzle.__drizzle_migrations(id serial PRIMARY KEY, hash text, created_at bigint);
    INSERT INTO public.frame_categories(slug,name) VALUES ('eventos','Eventos');
    CREATE TABLE public.chapter_reads(user_id uuid, chapter_id uuid, read_at timestamptz, PRIMARY KEY(user_id,chapter_id));
  `);
  const { sql, previous, target } = await buildPassEditorSql();
  assert.equal(await readFile(editorFile, "utf8"), sql);
  await assert.rejects(db.exec(sql), /Histórico diferente/);
  await db.exec("ROLLBACK");
  for (const m of previous) {
    await db.query("INSERT INTO drizzle.__drizzle_migrations(hash,created_at) VALUES($1,$2)", [
      m.hash,
      m.folderMillis,
    ]);
  }
  await db.exec(sql);
  assert.equal(
    await scalar("SELECT count(*)::int FROM drizzle.__drizzle_migrations WHERE hash=$1", [
      target.hash,
    ]),
    1,
  );
  await assert.rejects(db.exec(sql), /já está registrada/);
  await db.exec("ROLLBACK");
  const a = await createReader();
  const b = await createReader();
  assert.equal(
    await scalar(`SELECT count(*)::int FROM pass_private.rewards r JOIN cosmetics c ON c.id=r.cosmetic_id
    WHERE c.active AND NOT c.in_shop AND c.coin_price IS NULL AND c.availability='event' AND c.required_plan='free'`),
    20,
  );
  await db.exec("SET ROLE anon");
  await assert.rejects(snapshot(), /permission denied/);
  await assert.rejects(claim(1), /permission denied/);
  await db.exec("RESET ROLE; SET ROLE authenticated");
  await assert.rejects(snapshot(), /login_required/);
  await assert.rejects(claim(1), /login_required/);
  await login(a);
  await assert.rejects(db.query("SELECT * FROM pass_private.rewards"), /permission denied/);
  await assert.rejects(db.query("DELETE FROM user_cosmetics"), /permission denied/);
  await addReads(a, 5, "-1 day");
  await addReads(a, 1, "1 hour");
  const first = await snapshot();
  assert.equal(first.reads, 0);
  assert.equal(first.season, 1);
  assert.deepEqual(
    first.rewards.map((r) => r.chapters),
    [1, 3, 6, 10, 15, 22, 30, 40, 50, 60],
  );
  const [one, two] = first.rewards;
  assert.equal(await claim(1), 0);
  await assert.rejects(scalar("SELECT equip_cosmetic($1)", [one.id]), /not owned/);
  await assert.rejects(scalar("SELECT buy_cosmetic_quoted($1,100)", [one.id]), /not for sale/);
  await addReads(a, 1);
  assert.equal(await claim(1, two.id), 0);
  assert.equal(await claim(1, one.id), 1);
  assert.equal(await claim(1, one.id), 0);
  await scalar("SELECT equip_cosmetic($1)", [one.id]);
  assert.equal((await snapshot()).rewards[0].claimed, true);
  assert.equal((await snapshot()).rewards[0].equipped, true);
  await login(b);
  assert.equal((await snapshot()).rewards[0].claimed, false);
  assert.equal(await claim(1, one.id), 0);
  await addReads(a, 59);
  assert.equal(await claim(1), 9);
  assert.equal(await claim(1), 0);
  assert.equal(
    (await snapshot()).rewards.every((r) => r.claimed),
    true,
  );
  // Simulate the boundary with a fresh reader. Existing inventory must survive it.
  await advance(b);
  const second = await snapshot();
  assert.equal(second.season, 2);
  assert.equal(second.rewards.length, 10);
  await assert.rejects(claim(1), /season_closed/);
  await addReads(b, 60);
  assert.equal(await claim(2, one.id), 0);
  assert.equal(await claim(2), 10);
  await advance(a);
  assert.equal(await snapshot(), null);
  await assert.rejects(claim(2), /season_closed/);
  await scalar("SELECT equip_cosmetic($1)", [first.rewards.at(-1).id]);
  assert.equal(
    await scalar(
      "SELECT count(*)::int FROM user_cosmetics WHERE source='season_pass' AND user_id=$1",
      [a],
    ),
    10,
  );
  assert.equal(await scalar("SELECT count(*)::int FROM coin_transactions"), 0);
  console.log(
    "OK • editor, permissions, time windows, first reads, individual/bulk claims, ownership and equipment",
  );
} finally {
  await db.close();
}
