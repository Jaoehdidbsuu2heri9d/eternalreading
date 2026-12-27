import { PGlite } from "@electric-sql/pglite";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { readEditorMigration } from "../scripts/migration-editor-utils.mjs";
const db = new PGlite();
const a = "00000000-0000-4000-8000-000000000001",
  b = "00000000-0000-4000-8000-000000000002";
const { previous, original } = await readEditorMigration("0090_eternal_hunters", 90);
const sql = await readFile(
  new URL("../drizzle/manual/0090_eternal_hunters_editor.sql", import.meta.url),
  "utf8",
);
assert(sql.includes(original));
const value = async (expr) => (await db.query("select " + expr + " x")).rows[0].x;
try {
  await db.exec(`create role anon;create role authenticated;create schema auth;
create table auth.users(id uuid primary key);
insert into auth.users values('${a}'),('${b}');
create function auth.uid() returns uuid language sql as $$select current_setting('test.uid')::uuid$$;
create table profiles(id uuid,username text);
insert into profiles values('${a}','lua'),('${b}','sol');
create table chapter_reads(user_id uuid,manga_id uuid,read_on date,read_at timestamptz);
create table reader_awakenings(user_id uuid,active bool,mastery int);
create table rpg_players(player uuid,role_name text,skills text[]);
insert into rpg_players values('${a}','mage','{spark}'),('${b}','mage','{}');
create table rpg_raids(week date,player uuid,attacker text,damage int);
create table guild_weeks(week date,person uuid,slug text,score int);
create table factions(slug text,name text,active boolean default true);
insert into factions values('guild','Guilda');
create table user_factions(user_id uuid,faction_slug text);
create view lastweek as select date_trunc('week',now() at time zone 'America/Sao_Paulo')::date-7 d;
insert into chapter_reads select '${a}','${a}',d,(d+time '02:00') at time zone 'America/Sao_Paulo' from lastweek,generate_series(1,250);
insert into guild_weeks select d,'${a}','guild',450 from lastweek;
insert into rpg_raids select d,'${a}','guild',50 from lastweek;
create schema drizzle;create table drizzle.__drizzle_migrations(hash text,created_at bigint);`);
  for (const m of previous)
    await db.query("insert into drizzle.__drizzle_migrations values ($1,$2)", [
      m.hash,
      m.folderMillis,
    ]);
  await db.exec(sql);
  await db.exec(`set test.uid='${a}';set role anon`);
  await assert.rejects(value("hunters_hub()"), /permission denied/);
  await db.exec("reset role; set role authenticated");
  await assert.rejects(db.exec("delete from hunters.loadouts"), /permission denied/);
  assert.equal((await value("hunters_hub('war')")).crowns.length, 6);
  assert.equal((await value("hunters_hub('ranking')"))[0].power, 2775);
  assert.equal((await value("hunters_hub('weapon','lance')")).weapon, "lance");
  await assert.rejects(value("hunters_hub('awaken','oracle')"), /indisponível/);
  assert.equal((await value("hunters_hub('awaken','reaper')")).second, "reaper");
  await assert.rejects(value("hunters_hub('awaken','sentinel')"), /indisponível/);
  const after = await value("hunters_hub('rebirth','1')");
  assert.equal(after.stars, 1);
  assert.equal(after.cycle, 0);
  assert.equal(after.history.length, 1);
  await assert.rejects(value("hunters_hub('rebirth','1')"), /indisponível/);
  await db.exec(`set test.uid='${b}'`);
  await assert.rejects(value("hunters_hub('weapon','lance')"), /bloqueada/);
  await assert.rejects(value("hunters_hub('weapon','scythe')"), /bloqueada/);
  const marks = await value(`hunter_marks(array['${a}','${b}']::uuid[])`);
  assert.equal(marks[a].stage, 3);
  assert.equal(marks[a].champion, true);
  assert.equal(marks[a].titles.length, 6);
  assert(!marks[b]);
  assert.equal((await value("hunters_hub('war')")).wars[0].damage, 500);
  console.log("Hunters OK");
} finally {
  await db.close();
}
