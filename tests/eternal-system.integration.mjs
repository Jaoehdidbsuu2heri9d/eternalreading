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
await db.exec(manual);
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
await db.close();
console.log("Eternal System OK");
