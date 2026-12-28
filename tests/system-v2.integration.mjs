import { PGlite } from "@electric-sql/pglite";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { readEditorMigration } from "../scripts/migration-editor-utils.mjs";
const db = new PGlite();
const { previous, original } = await readEditorMigration("0091_eternal_system_v2", 91);
const sql = await readFile(
  new URL("../drizzle/manual/0091_eternal_system_v2_editor.sql", import.meta.url),
  "utf8",
);
assert(sql.includes(original));
const a = "00000000-0000-4000-8000-000000000001",
  b = "00000000-0000-4000-8000-000000000002";
try {
  await db.exec(`create role anon;create role authenticated;create schema auth;create schema hunters;
create table auth.users(id uuid primary key);
insert into auth.users values('${a}'),('${b}');
create function auth.uid() returns uuid language sql as $$select current_setting('test.uid')::uuid$$;
create table chapter_reads(user_id uuid);
insert into chapter_reads select '${a}' from generate_series(1,300);
create table reader_awakenings(user_id uuid,mastery int);
insert into reader_awakenings values('${a}',2);
create table hunters.loadouts(uid uuid,weapon text);
insert into hunters.loadouts values('${a}','book');
create table rpg_players(player uuid,role_name text,skills text[],points int);
insert into rpg_players values('${a}','mage','{spark}',7),('${b}','paladin','{}',0);
create schema drizzle;create table drizzle.__drizzle_migrations(hash text,created_at bigint);`);
  for (const m of previous)
    await db.query("insert into drizzle.__drizzle_migrations values ($1,$2)", [
      m.hash,
      m.folderMillis,
    ]);
  await db.exec(sql);
  let state;
  const act = async (action = "view", code = "", revision = state?.revision ?? null) => {
    state = (await db.query("select public.system_v2_hub($1,$2,$3) as h", [action, code, revision]))
      .rows[0].h;
    return state;
  };
  await db.exec(`set test.uid='${a}';set role anon`);
  await assert.rejects(act(), /permission denied/);
  await db.exec("set role authenticated");
  await assert.rejects(db.exec("select * from system_v2.heroes"), /permission denied/);
  await act();
  assert.equal(state.catalog.filter((x) => x.school).length, 100);
  assert.equal(state.catalog.length, 119);
  assert.equal(state.stats[3], 51);
  assert.equal(state.points, 103);
  await act("allocate", "3:10");
  assert.equal(state.points, 93);
  await assert.rejects(act("allocate", "3:10", 0), /alterada/);
  await assert.rejects(act("allocate", "3:-1"), /inválido/);
  await act("reset");
  assert.equal(state.points, 103);
  await act("awaken", "hidden");
  await assert.rejects(act("awaken", "hidden"), /indisponível/);
  await act("equip", "hidden");
  assert.equal(state.stats[3], 69);
  await assert.rejects(act("equip", "mage-1"), /indisponível/);
  for (const [start, limit] of [
    [1, 4],
    [9, 3],
    [15, 1],
    [18, 1],
  ]) {
    for (let i = start; i <= start + limit; i++) {
      await act("learn", "mage-" + i);
      if (i === start + limit) await assert.rejects(act("equip", "mage-" + i), /ocupados/);
      else await act("equip", "mage-" + i);
    }
  }
  await act("learn", "paladin-18");
  await assert.rejects(act("equip", "paladin-18"), /incompatível/);
  await act("equip", "mage-1");
  for (let i = 0; i < 4; i++) await act("upgrade", "mage-1");
  assert.equal(state.fragments, 140);
  await assert.rejects(act("upgrade", "mage-1"), /indisponível/);
  for (const key of ["leather", "mail", "eye", "bell"]) {
    await act("claim", key);
    await act("equip", key);
  }
  assert.deepEqual(state.worn, { armor: "mail", accessory: "eye", relic: "bell" });
  await act("upgrade", "mail");
  assert.equal(state.stones, 59);
  await db.exec(`set test.uid='${b}'`);
  await act();
  assert.equal(state.catalog.length, 118);
  assert.equal(state.equipped.length, 0);
  await assert.rejects(act("awaken", "hidden"), /indisponível/);
  await assert.rejects(act("claim", "bell"), /indisponível/);
  for (const id of ["mage", "paladin", "assassin", "necromancer", "monarch"])
    await act("learn", id + "-1");
  await assert.rejects(act("learn", "mage-9"), /indisponível/);
  await assert.rejects(act("upgrade", "mage-1"), /indisponível/);
  await db.exec(`reset role;set test.uid='${a}'`);
  assert.deepEqual(
    (await db.query(`select role_name,skills,points from rpg_players where player='${a}'`)).rows[0],
    { role_name: "mage", skills: ["spark"], points: 7 },
  );
  await db.exec(
    `update rpg_players set role_name='paladin' where player='${a}';delete from chapter_reads;set role authenticated`,
  );
  await act();
  assert.equal(state.reads, 300);
  assert.equal(state.learned["mage-1"], 5);
  assert.equal(state.weapon, "book");
  assert.equal(state.mantle, "hidden");
  console.log("System V2 OK");
} finally {
  await db.close();
}
