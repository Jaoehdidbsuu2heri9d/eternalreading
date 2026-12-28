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
  await db.exec(`reset role;
    create function public.record_chapter_read_with_rewards(p_chapter uuid) returns jsonb language plpgsql as $$
    begin
      if p_chapter is null then return '{"valid":true,"chapter_added":false}'; end if;
      insert into public.chapter_reads values(auth.uid());
      return '{"valid":true,"chapter_added":true,"class_bonus":{"xp":3}}';
    end $$;`);
  const next = await readEditorMigration("0092_reading_drops", 92);
  const manual = await readFile(
    new URL("../drizzle/manual/0092_reading_drops_editor.sql", import.meta.url),
    "utf8",
  );
  assert(manual.includes(next.original));
  await db.exec(manual);
  await db.exec("set role authenticated");
  await act();
  assert.equal(state.learned["mage-1"], 5);
  assert.equal(state.mantle, "hidden");
  assert(!state.pending.flatMap((d) => d.items).some((i) => i.code === "mage-1"));
  await act("allocate", "1:1");
  assert(Array.isArray(state.pending));
  await assert.rejects(act("learn", "mage-7"), /descoberta/);
  await assert.rejects(act("awaken", "abyss"), /descoberta/);
  await db.exec(
    `reset role;set test.uid='${b}';insert into chapter_reads select '${b}' from generate_series(1,99);set role authenticated`,
  );
  const read = async (id) =>
    (await db.query("select public.record_chapter_read_with_rewards($1) as result", [id])).rows[0]
      .result;
  const accept = (id) => db.query("select public.accept_reading_drop($1)", [id]);
  assert.equal((await read(null)).reading_drop, undefined);
  const result = await read(a);
  assert.equal(result.class_bonus.xp, 3);
  const drop = result.reading_drop;
  assert.equal(drop.goal, 100);
  assert.equal(drop.items[0].code, "abyss");
  assert.equal(drop.items.length, 4);
  assert.equal((await read(null)).reading_drop, undefined);
  await act();
  assert(state.pending.some((d) => d.id === drop.id));
  await db.exec(`set test.uid='${a}'`);
  await assert.rejects(accept(drop.id), /indisponível/);
  await db.exec(`set test.uid='${b}'`);
  await accept(drop.id);
  await act();
  const rev = state.revision;
  await accept(drop.id);
  await act();
  assert.equal(state.revision, rev);
  assert(!state.pending.some((d) => d.id === drop.id));
  assert(state.unlocked.includes("abyss"));
  for (const item of drop.items.slice(1)) assert.equal(state.learned[item.code], 1);
  await act("equip", "abyss");
  await act("equip", "necromancer-3");
  assert.equal(state.mantle, "abyss");
  await db.exec(
    `reset role;delete from rpg_players where player='${b}';insert into chapter_reads select '${b}' from generate_series(1,149);set role authenticated`,
  );
  const last = (await read(a)).reading_drop;
  assert(last && last.goal < 250);
  await accept(last.id);
  await db.exec(`set test.uid='${a}'`);
  await act();
  await act("accept_pending");
  assert.equal(state.pending.length, 0);
  assert.equal(Object.keys(state.learned).length, 100);
  assert.equal(state.unlocked.length, 7);
  assert.equal(state.learned["mage-1"], 5);
  console.log("System V2 OK");
} finally {
  await db.close();
}
