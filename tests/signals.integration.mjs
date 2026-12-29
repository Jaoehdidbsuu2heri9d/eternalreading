import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { readEditorMigration } from "../scripts/migration-editor-utils.mjs";
export async function verifySigns(db, id, login) {
  const veteran = crypto.randomUUID();
  await db.exec(`reset role; create role service_role;
 create table public.user_roles(user_id uuid,role text);
 insert into auth.users(id) values ('${id}');
 insert into public.rpg_players(player,role_name) values ('${id}','mage');`);
  await db.exec(`insert into auth.users(id) values ('${veteran}');
    insert into public.rpg_players(player,role_name) values ('${veteran}','mage');
    insert into chapter_reads(user_id,chapter_id) select '${veteran}',gen_random_uuid() from generate_series(1,38);`);
  await login(veteran);
  const hub = async () => (await db.query("select public.system_v2_hub() h")).rows[0].h;
  const { revision } = await hub();
  const beta = (
    await db.query("select public.system_v2_hub('accept_pending',null,$1) h", [revision])
  ).rows[0].h;
  assert(Object.keys(beta.learned).length > 0);
  await db.exec("reset role");
  for (const [tag, index] of [
    ["0099_guildas_editoriais", 99],
    ["0100_sinais_do_vazio", 100],
  ]) {
    const { original } = await readEditorMigration(tag, index);
    const sql = await readFile("drizzle/manual/" + tag + "_editor.sql", "utf8");
    assert(sql.includes(original.replaceAll("--> statement-breakpoint\n", "")));
    await db.exec(sql);
  }
  await login(veteran);
  const migrated = await hub();
  assert.deepEqual(migrated.learned, beta.learned);
  assert.deepEqual(migrated.unlocked, beta.unlocked);
  assert.deepEqual(
    migrated.pending.map((d) => d.goal),
    [38, 8],
  );
  await login(id);
  const read = async (chapter) =>
    (await db.query("select public.record_chapter_read_with_rewards($1) result", [chapter])).rows[0]
      .result;
  await assert.rejects(db.query("select system_v2.confirm_before_signs(gen_random_uuid())"));
  assert.equal((await read(null)).valid, false);
  let before = 0;
  for (const [goal, signal] of [
    [8, "watcher"],
    [38, "intrusion"],
    [78, "footsteps"],
    [152, "silence"],
    [218, "eclipse"],
    [330, "debt"],
    [550, "vow"],
    [700, "interference"],
    [900, "origin"],
  ]) {
    await db.exec(
      `reset role;insert into chapter_reads(user_id,chapter_id) select '${id}',gen_random_uuid() from generate_series(1,${goal - before - 2});select system_v2.discover('${id}');`,
    );
    await login(id);
    const chapter = crypto.randomUUID();
    const warning = await read(chapter);
    assert.equal(warning.system_omen, signal);
    assert.equal(warning.class_bonus, 3);
    assert.equal((await read(chapter)).system_omen, undefined);
    const reward = await read(crypto.randomUUID());
    assert.equal(reward.system_omen, undefined);
    const drop = reward.reading_drop;
    assert.equal(drop.goal, goal);
    assert.equal(drop.items[0].rarity, 11);
    assert.equal(drop.items.length, [38, 218, 700].includes(goal) ? 4 : 1);
    for (let click = 0; click < 2; click++)
      await db.query("select public.accept_reading_drop($1)", [drop.id]);
    const hero = (await db.query("select public.system_v2_hub() h")).rows[0].h;
    assert(!hero.pending.some((d) => d.id === drop.id));
    for (const item of drop.items)
      assert(
        item.kind === "class" ? hero.unlocked.includes(item.code) : hero.learned[item.code] === 1,
      );
    if (goal === 8) {
      const worn = (
        await db.query("select public.system_v2_hub('equip','veil-sight',$1) h", [hero.revision])
      ).rows[0].h;
      assert(worn.equipped.includes("veil-sight"));
    }
    before = goal;
  }
  console.log("Sinais OK");
}
