import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { readEditorMigration } from "../scripts/migration-editor-utils.mjs";

export async function verifyPacts(db, login) {
  const me = crypto.randomUUID(),
    stranger = crypto.randomUUID(),
    work = "64000000-0000-4000-8000-000000000006",
    other = "64000000-0000-4000-8000-00000000000c";
  await db.exec(`reset role;
 create table public.user_achievements(user_id uuid,achievement_id uuid);
 insert into auth.users(id) values ('${me}'),('${stranger}');
 insert into public.rpg_players(player,role_name) values ('${me}','mage');
 insert into public.manga(id,title,published) values ('${work}','Jardim',true),('${other}','Mar',true);
 alter table chapter_reads alter column manga_id set default '${work}';
 insert into public.chapter_reads(user_id,chapter_id,manga_id,read_on)
 select '${me}',gen_random_uuid(),m,'2026-01-01' from unnest(array['${work}','${other}']::uuid[]) m cross join generate_series(1,2);
 insert into public.user_achievements select '${me}',gen_random_uuid() from generate_series(1,50);`);
  const { original } = await readEditorMigration("0101_pactos_divinos", 101);
  const sql = await readFile("drizzle/manual/0101_pactos_divinos_editor.sql", "utf8");
  assert(sql.includes(original.replaceAll("--> statement-breakpoint\n", "")));
  await db.exec(sql);
  const call = async (w = null, g = null, i = null) =>
    (await db.query("select public.system_pacts($1,$2,$3) d", [w, g, i])).rows[0].d;
  const read = async (id = crypto.randomUUID()) =>
    (await db.query("select public.record_chapter_read_with_rewards($1) r", [id])).rows[0].r;
  const hub = async () => (await db.query("select public.system_v2_hub() s")).rows[0].s;
  await login(me);
  await assert.rejects(db.query("select system_v2.pact_progress(auth.uid(),null)"));
  const log = await call();
  assert.equal(log.length, 7);
  assert.equal(log.flatMap((p) => p.arts).length, 28);
  assert.equal(log[1].arts[0].current, 2);
  await assert.rejects(call(null, 1, 1));
  await assert.rejects(call(work, 0, 1));
  await assert.rejects(call(null, 0, 0));
  await assert.rejects(call(null, 0, 5));
  const chapter = crypto.randomUUID();
  const event = await read(chapter);
  assert.equal(event.pact_sign.title, "Jardim");
  assert.equal(event.pact_sign.slot, 1);
  assert.equal((await read(chapter)).pact_sign, undefined);
  await assert.rejects(call(other, 1, 1));
  await assert.rejects(call(work, 2, 1));
  assert.equal((await call(work, 1, 1))[0].arts[0].level, 1);
  const revision = (await hub()).revision;
  await call(null, 1, 1);
  assert.equal((await hub()).revision, revision);
  for (let i = 0; i < 6; i++) await read();
  assert.equal((await read()).pact_sign.slot, 2);
  await db.exec(
    `reset role;insert into chapter_reads(user_id,chapter_id,read_on) select '${me}',gen_random_uuid(),'2026-01-02' from generate_series(1,20)`,
  );
  await login(me);
  for (const i of [2, 3, 4]) await call(work, 1, i);
  for (const i of [1, 2, 3, 4]) await call(null, 0, i);
  const hero = await hub();
  assert(hero.unlocked.includes("pact-0") && hero.unlocked.includes("pact-1"));
  assert.equal(hero.learned["pact-1-4"], 1);
  assert(!hero.pending.some((p) => p.items.some((i) => i.code.startsWith("pact-"))));
  const worn = (
    await db.query("select public.system_v2_hub('equip','pact-1-4',$1) d", [hero.revision])
  ).rows[0].d;
  assert(worn.equipped.includes("pact-1-4"));
  await login(stranger);
  await assert.rejects(call(work, 1, 1));
  await assert.rejects(call(null, 0, 1));
  assert.equal((await call(work))[0].complete, false);
  await db.exec("reset role; set role anon");
  await assert.rejects(call());
  console.log("Pactos OK");
}
