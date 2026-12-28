import { PGlite } from "@electric-sql/pglite";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { readEditorMigration } from "../scripts/migration-editor-utils.mjs";

const db = new PGlite();
const uid = (i) => "10000000-0000-4000-8000-00000000000" + i;
const a = uid(1),
  b = uid(2),
  c = uid(3);
const { original, previous, target } = await readEditorMigration("0095_eternal_anomaly", 95);
const editor = await readFile("drizzle/manual/0095_eternal_anomaly_editor.sql", "utf8");
assert(editor.includes(original.replaceAll("--> statement-breakpoint\n", "")));
try {
  await db.exec(`
    create role anon; create role authenticated; create schema auth; create schema hunters;
    create table auth.users(id uuid primary key);
    insert into auth.users values ('${a}'),('${b}'),('${c}');
    create function auth.uid() returns uuid language sql as $$ select current_setting('test.uid')::uuid $$;
    create table chapter_reads(user_id uuid,chapter_id uuid,read_on date default current_date,primary key(user_id,chapter_id));
    create table reader_awakenings(user_id uuid,mastery int);
    create table hunters.loadouts(uid uuid,weapon text);
    create table rpg_players(player uuid,role_name text);
    insert into rpg_players values('${a}','mage');
    create table awards(uid uuid, amount int, ref text primary key);
    create function public.coins_apply(uuid,int,text,text,text,uuid,uuid) returns int language sql as $$
      insert into public.awards values($1,$2,$5) returning amount $$;
    create function public.record_chapter_read_with_rewards(p_chapter uuid) returns jsonb language plpgsql as $$
    begin
      if p_chapter is null then return '{"valid":false}'; end if;
      insert into public.chapter_reads(user_id,chapter_id) values(auth.uid(),p_chapter) on conflict do nothing;
      return jsonb_build_object('valid',true,'chapter_added',found,'class_bonus',3);
    end $$;
    create schema drizzle; create table drizzle.__drizzle_migrations(hash text,created_at bigint);
  `);
  for (const m of previous)
    await db.query("insert into drizzle.__drizzle_migrations values ($1,$2)", [
      m.hash,
      m.folderMillis,
    ]);
  for (const i of [91, 92]) await db.exec(previous[i].sql.join("\n"));
  await db.exec(editor);
  assert.equal(
    (
      await db.query(
        "select hash from drizzle.__drizzle_migrations order by created_at desc limit 1",
      )
    ).rows[0].hash,
    target.hash,
  );
  const rpc = async (fn, arg = null) =>
    (await db.query("select public." + fn + "($1) answer", [arg])).rows[0].answer;
  const read = (id) => rpc("record_chapter_read_with_rewards", id);
  const state = (id) => rpc("eternal_anomaly", id);
  const login = (user) => db.exec("set test.uid='" + user + "'; set role authenticated");
  await db.exec("set role anon");
  await assert.rejects(state(), /permission denied/);
  await login(a);
  await assert.rejects(db.exec("select anomaly.strike(auth.uid())"), /permission denied/);
  const start = await state();
  assert.equal(start.state, "active");
  assert.equal(start.maximum, 100);
  assert.deepEqual(start.pending, []);
  assert.equal((await read(null)).anomaly_hit, undefined);
  const first = await read(a);
  assert.equal(first.class_bonus, 3);
  assert(first.reading_drop);
  assert.equal(first.anomaly_hit.skill, "Pulso de Leitura");
  assert.equal((await read(a)).anomaly_hit, undefined);
  await assert.rejects(state(start.id), /Vitória indisponível/);
  await db.exec(`reset role; update system_v2.heroes set
    learned='{"mage-1":5,"necromancer-3":2,"paladin-18":4,"mage-2":1}',
    equipped='{paladin-18,mage-1,necromancer-3}' where owner_id='${a}'`);
  await login(a);
  const second = (await read(b)).anomaly_hit;
  assert.equal(second.skill, "Extração Sombria");
  assert.equal((await read(c)).anomaly_hit.damage, 15);
  const before = await state();
  assert.equal(before.hits, 3);
  assert.equal(before.fighters, 1);
  assert.equal(before.hp, 100 - before.damage);
  await db.exec("reset role; update anomaly.events set hp=2");
  await login(b);
  const last = (await read(a)).anomaly_hit;
  assert.equal(last.damage, 2);
  assert.equal(last.hp, 0);
  assert.equal((await read(b)).anomaly_hit, undefined);
  assert.equal((await state()).fighters, 2);
  await login(c);
  await assert.rejects(state(start.id), /Participação necessária/);
  await login(a);
  const win = await state();
  assert.equal(win.state, "won");
  assert.equal(win.pending.length, 1);
  assert.equal((await state(start.id)).claimed, true);
  await state(start.id);
  await db.exec(
    "reset role; update anomaly.events set ends_at=now()-interval '2 days',next_at=now()-interval '1 day'",
  );
  assert.deepEqual((await db.query("select uid,amount from awards")).rows, [
    { uid: a, amount: win.pending[0].coins },
  ]);
  await login(b);
  const next = await state();
  assert.notEqual(next.id, start.id);
  assert.notEqual(next.boss, start.boss);
  assert.equal(next.pending[0].id, start.id);
  assert.equal((await state(start.id)).pending.length, 0);
  await db.exec("reset role; update anomaly.events set ends_at=now()-interval '1 hour' where id=2");
  await login(c);
  assert.equal((await state()).state, "lost");
  assert.equal((await read(a)).anomaly_hit, undefined);
  await assert.rejects(state(next.id), /Vitória indisponível/);
  await db.exec("reset role; alter table anomaly.events rename to unavailable");
  await login(c);
  assert.equal((await read(b)).chapter_added, true);
  console.log("Anomaly OK");
} finally {
  await db.close();
}
