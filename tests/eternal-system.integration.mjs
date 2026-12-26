import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { readEditorMigration } from "../scripts/migration-editor-utils.mjs";
const db = new PGlite();
const { expected, original } = await readEditorMigration("0084_eternal_system", 84);
const manual = await readFile("drizzle/manual/0084_eternal_system_editor.sql", "utf8");
assert.ok(manual.includes(original));
await db.exec(`
CREATE SCHEMA drizzle;
CREATE TABLE drizzle.__drizzle_migrations AS SELECT hash,created_at::bigint FROM (VALUES ${expected}) q(tag,hash,created_at);
CREATE SCHEMA auth;
CREATE ROLE authenticated;
CREATE ROLE anon;
CREATE TABLE auth.users(id uuid PRIMARY KEY);
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$SELECT current_setting('app.uid')::uuid$$;
CREATE TABLE achievements(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),slug text,goal int);
INSERT INTO achievements(slug,goal) VALUES('primeiro-capitulo',1),('lenda-da-leitura',1000),('outra',2);
CREATE TABLE user_achievements(user_id uuid,achievement_id uuid,unlocked_at timestamptz default now(),primary key(user_id,achievement_id));
CREATE FUNCTION record_chapter_read_result(uuid) RETURNS jsonb LANGUAGE plpgsql AS $$
BEGIN
 INSERT INTO user_achievements(user_id,achievement_id) SELECT auth.uid(),id FROM achievements WHERE goal=1 ON CONFLICT DO NOTHING;
 RETURN jsonb_build_object('valid',true,'chapter_added',FOUND,'loot_drop','kept');
END $$;
INSERT INTO auth.users VALUES ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002');
SET app.uid='00000000-0000-4000-8000-000000000001';
`);
const resume = await readFile("drizzle/manual/eternal_system_retomar_0086.sql", "utf8");
const trial = resume.slice(0, resume.lastIndexOf("COMMIT;"));
async function testResume() {
  await db.exec(trial);
  const { rows } = await db.query("SELECT count(*)::int n FROM drizzle.__drizzle_migrations");
  assert.equal(rows[0].n, 87);
  await db.exec("ROLLBACK");
}
await testResume();
for (const [change, pattern] of [
  [
    "INSERT INTO drizzle.__drizzle_migrations SELECT * FROM drizzle.__drizzle_migrations WHERE created_at=1798236000000",
    /divergente em 0083/,
  ],
  [
    "DELETE FROM drizzle.__drizzle_migrations WHERE created_at=1798236000000",
    /Falta a migração 0083/,
  ],
  [
    "UPDATE drizzle.__drizzle_migrations SET hash='different' WHERE created_at=1798236000000",
    /divergente em 0083/,
  ],
  ["DELETE FROM drizzle.__drizzle_migrations WHERE created_at=1798232400000", /divergente em 0082/],
]) {
  await assert.rejects(db.exec(trial.replace("BEGIN;", "BEGIN; " + change + ";")), pattern);
  await db.exec("ROLLBACK");
}
await db.exec(manual);
await testResume();
const run = async (sql, p = []) => (await db.query(sql, p)).rows;
const save = (code) => run("select * from eternal_system($1)", [code]);
const read = async () =>
  (await run("select record_chapter_read_with_rewards(gen_random_uuid()) as result"))[0].result;
assert.deepEqual(await read(), {
  valid: true,
  chapter_added: true,
  loot_drop: "kept",
  awakening: "primeiro-capitulo",
});
assert.equal((await read()).awakening, undefined);
await assert.rejects(save("lenda-da-leitura"), /Condição/);
await save("primeiro-capitulo");
await db.exec(
  "insert into user_achievements(user_id,achievement_id) select auth.uid(),id from achievements on conflict do nothing",
);
await assert.rejects(save("outra"), /Condição/);
await db.exec("SET ROLE authenticated");
await assert.rejects(run("delete from reader_awakenings"), /permission denied/);
const rows = await save("lenda-da-leitura");
assert.equal(rows.filter((x) => x.accepted).length, 2);
assert.deepEqual(
  rows.filter((x) => x.equipped).map((x) => x.code),
  ["lenda-da-leitura"],
);
assert.ok((await save("")).every((x) => x.accepted && !x.equipped));
await db.exec("SET app.uid='00000000-0000-4000-8000-000000000002'");
assert.deepEqual(await save(null), []);
await assert.rejects(save("primeiro-capitulo"), /Condição/);
await db.exec("RESET ROLE");
const update = await readEditorMigration("0085_awakening_paths", 85);
const expansion = await readFile("drizzle/manual/0085_awakening_paths_editor.sql", "utf8");
assert.ok(expansion.includes(update.original));
await db.exec(expansion);
await testResume();
const codes = (await run("select awakening_codes() codes"))[0].codes;
assert.equal(new Set(codes).size, 46);
await assert.rejects(save("imparavel"), /Condição/);
await run(
  "insert into achievements(slug,goal) select s,1 from unnest($1::text[]) s where not exists(select from achievements where slug=s)",
  [codes],
);
const batch = await read();
assert.equal(batch.awakenings.length, 45);
assert.equal(batch.loot_drop, "kept");
await db.exec("SET ROLE authenticated");
for (const code of batch.awakenings) {
  const inventory = await save(code);
  assert.deepEqual(
    inventory.filter((r) => r.equipped).map((r) => r.code),
    [code],
  );
}
await db.exec("SET app.uid='00000000-0000-4000-8000-000000000001'");
assert.equal((await save(null)).filter((r) => r.accepted).length, 2);
await assert.rejects(save("outra"), /Condição/);
await db.exec(`RESET ROLE;
CREATE TABLE profiles (id uuid primary key,xp integer default 0,level integer default 1);
INSERT INTO profiles(id) SELECT id FROM auth.users;
CREATE TABLE xp_history(user_id uuid,amount integer,balance_after integer,source text,reason text);
CREATE TABLE chapter_reads(user_id uuid,chapter_id uuid,manga_id uuid,primary key(user_id,chapter_id));
CREATE TABLE coin_wallets(user_id uuid primary key,balance int default 0,earned int default 0,spent int default 0,updated_at timestamptz);
CREATE TABLE coin_transactions(user_id uuid,amount int,balance_after int,source text,reason text,cosmetic_id uuid,actor_id uuid,ref text unique);
CREATE OR REPLACE FUNCTION record_chapter_read_result(uuid) RETURNS jsonb LANGUAGE plpgsql AS $$
BEGIN
 INSERT INTO chapter_reads VALUES(auth.uid(),$1,gen_random_uuid()) ON CONFLICT DO NOTHING;
 RETURN jsonb_build_object('valid',true,'chapter_added',FOUND);
END $$;`);
const ledger = await readFile("drizzle/migrations/0010_coins_shop_effects.sql", "utf8");
await db.exec(
  ledger.slice(
    ledger.indexOf("CREATE OR REPLACE FUNCTION public.coins_apply"),
    ledger.indexOf("GRANT EXECUTE ON FUNCTION public.coins_apply"),
  ),
);
const mastery = await readEditorMigration("0086_class_mastery", 86);
const editor = await readFile("drizzle/manual/0086_class_mastery_editor.sql", "utf8");
assert.ok(editor.includes(mastery.original));
for (const sql of [original, update.original, mastery.original]) assert.ok(resume.includes(sql));
await db.exec(editor);
await db.exec(resume);
assert.equal(
  (
    await run(
      "select count(distinct (t.books,t.pages)) n from unnest(awakening_codes()) c cross join lateral class_targets(c) t",
    )
  )[0].n,
  46,
);
await db.exec("SET ROLE authenticated");
await assert.rejects(run("select class_read_bonus(gen_random_uuid())"), /permission denied/);
assert.equal((await read()).class_bonus, undefined);
await save("primeiro-capitulo");
const selectBranch = (b) => run("select * from class_progress($1,'primeiro-capitulo')", [b]);
await assert.rejects(selectBranch("fortune"), /missão/);
const first = async () =>
  (
    await run(
      "select record_chapter_read_with_rewards('00000000-0000-4000-8000-000000001234') result",
    )
  )[0].result;
assert.equal((await first()).class_bonus.xp, 1);
assert.equal((await first()).class_bonus, undefined);
await read();
assert.equal((await read()).class_bonus.xp, 4);
await read();
assert.equal((await read()).class_bonus.evolved, true);
await selectBranch("fortune");
assert.equal((await read()).class_bonus.coins, 2);
await selectBranch("sage");
assert.equal((await read()).class_bonus.xp, 4);
await save("lenda-da-leitura");
for (let i = 0; i < 3; i++) await read();
assert.equal((await read()).class_bonus.coins, 0);
await save("primeiro-capitulo");
for (let i = 0; i < 8; i++) await read();
const badge = (
  await run("select * from class_badges(array['00000000-0000-4000-8000-000000000001'::uuid])")
)[0];
assert.equal(badge.mastery, 2);
assert.equal(badge.branch, "sage");
await db.exec("RESET ROLE");
assert.equal((await run("select count(*)::int n from coin_transactions"))[0].n, 10);
assert.equal((await run("select count(*)::int n from xp_history"))[0].n, 10);
await db.exec("UPDATE class_read_receipts SET day=day-1; SET ROLE authenticated");
assert.equal((await read()).class_bonus.xp, 5);
assert.equal((await selectBranch("fortune"))[0].used, 1);
await save("");
assert.equal((await read()).class_bonus, undefined);
assert.deepEqual(
  await run("select * from class_badges(array['00000000-0000-4000-8000-000000000001'::uuid])"),
  [],
);
await db.close();
console.log("Eternal System OK");
