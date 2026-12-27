import { PGlite } from "@electric-sql/pglite";
import assert from "node:assert/strict";
import { readEditorMigration } from "../scripts/migration-editor-utils.mjs";
import { readFile } from "node:fs/promises";
const db = new PGlite();
const uid = "00000000-0000-4000-8000-000000000001",
  other = "00000000-0000-4000-8000-000000000002";
try {
  await db.exec(`
CREATE ROLE anon; CREATE ROLE authenticated;
CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid PRIMARY KEY);
INSERT INTO auth.users VALUES('${uid}'),('${other}');
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$SELECT current_setting('test.uid')::uuid$$;
CREATE FUNCTION public.has_role(uuid,text) RETURNS boolean LANGUAGE sql AS $$SELECT $1='${other}'::uuid$$;
CREATE TABLE chapter_reads(user_id uuid,chapter_id uuid,manga_id uuid,read_on date DEFAULT (now() AT TIME ZONE 'America/Sao_Paulo')::date);
CREATE TABLE chapters(id uuid PRIMARY KEY,manga_id uuid,number numeric,deleted_at timestamptz,status text,published_at timestamptz);
CREATE TABLE manga(id uuid PRIMARY KEY,title text);
CREATE TABLE chapter_pages(chapter_id uuid,page_number integer);
CREATE TABLE reading_history(user_id uuid,chapter_id uuid,read_at timestamptz,progress int);
CREATE TABLE factions(slug text,name text);
CREATE TABLE user_factions(user_id uuid,faction_slug text);
CREATE TABLE guild_weeks(week date,slug text,person uuid,score int);
CREATE FUNCTION public.guild_war() RETURNS TABLE(slug text,opponent text) LANGUAGE sql AS $$SELECT 'red','blue'$$;
INSERT INTO factions VALUES('red','A'),('blue','B');
INSERT INTO user_factions VALUES('${uid}','red');
INSERT INTO guild_weeks VALUES(date_trunc('week',now() AT TIME ZONE 'America/Sao_Paulo')::date,'red','${uid}',45);
INSERT INTO manga VALUES('${uid}','Obra');
INSERT INTO chapters VALUES('${other}','${uid}',2,NULL,'published',now());
INSERT INTO reading_history VALUES('${uid}','${other}',now()-interval '2 days',23);
INSERT INTO chapter_pages VALUES('${other}',1);
CREATE SCHEMA drizzle;CREATE TABLE drizzle.__drizzle_migrations(hash text,created_at bigint);
`);
  const { previous, original } = await readEditorMigration("0071_rpg_operations", 71);
  for (const m of previous)
    await db.query("insert into drizzle.__drizzle_migrations values ($1,$2)", [
      m.hash,
      m.folderMillis,
    ]);
  const sql = await readFile(
    new URL("../drizzle/manual/0071_rpg_operations_editor.sql", import.meta.url),
    "utf8",
  );
  assert.ok(sql.includes(original));
  await db.exec(sql);
  await db.exec(`SET test.uid='${uid}'; SET ROLE authenticated;`);
  const value = async (expr) => (await db.query("SELECT " + expr + " AS x")).rows[0].x;
  const hub = (action = "view", code = "") => value(`rpg_hub('${action}','${code}')`);
  assert.equal((await hub()).total, 0);
  await assert.rejects(hub("class", "fake"));
  await hub("class", "mage");
  await assert.rejects(hub("claim", "daily"));
  await assert.rejects(hub("skill", "halo"));
  await hub("skill", "sigil");
  await assert.rejects(hub("skill", "aura"));
  await assert.rejects(value("admin_operations()"));
  await assert.rejects(value("record_upload(100,90,1)"));
  await assert.rejects(db.exec("UPDATE rpg_players SET stars=500"));
  await db.exec(`RESET ROLE;INSERT INTO chapter_reads(user_id,chapter_id,manga_id) SELECT '${uid}',gen_random_uuid(),gen_random_uuid() FROM generate_series(1,15);
INSERT INTO chapter_reads(user_id,chapter_id,manga_id) SELECT '${other}',gen_random_uuid(),gen_random_uuid() FROM generate_series(1,485); SET ROLE authenticated;`);
  for (const reward of ["daily", "weekly", "boss", "secret"]) {
    await hub("claim", reward);
    await assert.rejects(hub("claim", reward));
  }
  await db.exec("RESET ROLE");
  const skills = await readEditorMigration("0087_rpg_skills", 87);
  for (const m of skills.previous.slice(72))
    await db.query("insert into drizzle.__drizzle_migrations values ($1,$2)", [
      m.hash,
      m.folderMillis,
    ]);
  const upgrade = await readFile("drizzle/manual/0087_rpg_skills_editor.sql", "utf8");
  assert.ok(upgrade.includes(skills.original));
  await assert.rejects(
    db.exec(
      upgrade.replace(
        "BEGIN;",
        "BEGIN; DELETE FROM drizzle.__drizzle_migrations WHERE created_at=1798246800000;",
      ),
    ),
    /0086_class_mastery/,
  );
  await db.exec("ROLLBACK");
  await db.exec(upgrade);
  await db.exec("SET ROLE authenticated");
  assert.deepEqual((await hub()).skills, ["sigil"]);
  await assert.rejects(hub("skill", "meteor"));
  await assert.rejects(hub("skill", "siege"));
  assert.equal((await hub("skill", "spark")).world, 502);
  await assert.rejects(hub("skill", "spark"));
  assert.equal((await hub("skill", "rupture")).bossBonus, 6);
  assert.equal((await hub("skill", "meteor")).bossBonus, 6);
  assert.equal((await hub("skill", "scout")).strike, 47);
  assert.equal((await hub("skill", "breach")).strike, 51);
  assert.equal((await hub("skill", "siege")).strike, 58);
  await db.exec(`RESET ROLE;INSERT INTO chapter_reads(user_id,chapter_id,manga_id)
    SELECT '${uid}',gen_random_uuid(),gen_random_uuid() FROM generate_series(1,5); SET ROLE authenticated;`);
  assert.equal((await hub()).bossBonus, 14);
  assert.equal((await hub()).world, 519);
  await hub("skill", "aura");
  await hub("skill", "halo");
  await hub("honor", "secret");
  assert.equal((await value(`rpg_card('${uid}')`)).stage, 1);
  await assert.rejects(hub("raid", "fake"));
  await db.exec(`RESET ROLE; BEGIN; UPDATE guild_weeks SET score=500;
    INSERT INTO chapter_reads(user_id,chapter_id,manga_id)
    SELECT '${uid}',gen_random_uuid(),gen_random_uuid() FROM generate_series(1,20); SET ROLE authenticated;`);
  assert.equal((await hub("raid", "blue")).attack, 300);
  await db.exec("ROLLBACK; SET ROLE authenticated;");
  assert.equal((await hub("raid", "blue")).attack, 58);
  await assert.rejects(hub("raid", "blue"));
  await value(`reader_signal('active','${other}')`);
  await value(`reader_signal('image','${other}',1)`);
  await db.exec(`SET test.uid='${other}'`);
  await value("record_upload(100,80,1)");
  const report = await value("admin_operations()");
  assert.equal(report.online, 1);
  assert.equal(report.errors[0].page_no, 1);
  assert.equal(report.dropoff[0].stopped, 1);
  assert.equal(report.storage.stored, 80);
  console.log("RPG, boss, invasions, health, storage and permissions OK");
} finally {
  await db.close();
}
