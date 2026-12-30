import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { readEditorMigration } from "../scripts/migration-editor-utils.mjs";
export async function verifyDivinity(db, a, b, c, login) {
  const { original, target } = await readEditorMigration("0105_era_das_divindades", 105);
  const sql = await readFile("drizzle/manual/0105_era_das_divindades_editor.sql", "utf8");
  assert(sql.includes(original.replaceAll("--> statement-breakpoint\n", "")));
  const one = async (q, args = []) =>
    (await db.query("select (" + q + ") as value", args)).rows[0].value;
  const previous = () => one("select to_jsonb(h) from system_v2.heroes h where owner_id=$1", [a]);
  await db.exec(`reset role; create table public.genres(id uuid primary key,name text);
 insert into public.genres values ('${c}','Fantasia');
 alter table chapter_reads alter column manga_id set default '${a}';
 alter table reader_awakenings add column accepted_at timestamptz default now();
 set era.clock='2026-12-30 23:05Z';`);
  const snapshot = await previous();
  await db.exec(sql.replaceAll("now()", "public.era_clock()"));
  assert.equal(
    await one("select hash from drizzle.__drizzle_migrations order by created_at desc limit 1"),
    target.hash,
  );
  assert.deepEqual(await previous(), snapshot);
  const call = (op = "hub", n = 0, w = null) => one("public.divine_system($1,$2,$3)", [op, n, w]);
  const read = (id = crypto.randomUUID()) =>
    one("public.record_chapter_read_with_rewards($1)", [id]);
  await db.exec("set role anon");
  await assert.rejects(call(), /permission denied/);
  await login(a);
  await assert.rejects(one("select count(*) from divinity.souls"), /permission denied/);
  let s = await call();
  assert(s.total >= snapshot.peak && s.total >= 500);
  assert(s.legacy.arts.length > 0);
  await assert.rejects(call("ascend", 5));
  for (let i = 1; i <= 5; i++) s = await call("ascend", i);
  assert.equal(s.stage, 5);
  await call("decline", 1);
  await assert.rejects(call("pledge", 1));
  await call("recall");
  await call("pledge", 1);
  await assert.rejects(call("pledge", 2));
  await call("choose", 12);
  await assert.rejects(call("choose", 12));
  s = await call("choose", 22);
  assert.equal(s.affinity, -2);
  await call("summon", 1);
  await assert.rejects(call("summon", 1));
  await call("forbid", 1);
  const id = crypto.randomUUID(),
    hit = await read(id);
  assert(hit.valid && hit.chapter_added && hit.divinity?.damage > 0);
  assert(hit.anomaly_hit?.celestial > 0);
  assert(!(await read(id)).divinity);
  s = await call();
  assert.equal(s.bond[0], 1);
  assert.equal(s.taint, 45);
  assert(s.territories[0].held);
  await call("cleanse");
  await assert.rejects(call("purify"));
  for (let i = 0; i < 5; i++) await read();
  s = await call("purify");
  assert.equal(s.taint, 0);
  await call("mission");
  await assert.rejects(call("mission"));
  s = await call("authority", 2);
  assert(s.authority[2].mine);
  await assert.rejects(call("authority", 3));
  const marks = await one("public.divine_marks($1)", [[a]]);
  assert.equal(marks[a].seat, 2);
  assert.equal(marks[a].pet, 1);
  await db.exec("reset role");
  await db.query("insert into divinity.siege values(divinity.today(),$1,149)", [c]);
  await db.query("update divinity.siege set damage=1 where uid=$1", [a]);
  await login(a);
  await call("siege");
  await assert.rejects(call("siege"));
  await login(b);
  await call();
  await db.exec("reset role");
  await db.query("update divinity.souls set stage=3,mastered=true where uid=$1", [b]);
  await login(b);
  await assert.rejects(call("authority", 2), /ocupada/);
  await assert.rejects(call("siege"));
  await db.exec("reset role");
  assert.deepEqual(await previous(), snapshot);
  const gate = await one("divinity.portal($1,$2)", [a, a]);
  await db.query(
    "insert into chapter_reads(user_id,chapter_id,manga_id,read_on) select $1,gen_random_uuid(),$2,divinity.week()+i%3 from generate_series(1,55) i",
    [a, a],
  );
  await login(a);
  assert((await call("portal", 0, a)).claimed);
  await assert.rejects(call("portal", 0, a));
  await db.exec("reset role;set era.clock='2027-01-05 12:00Z'");
  await login(a);
  s = await call();
  assert.equal(s.stage, 5);
  assert(!s.authority[2]);
  assert(!s.invasion.live);
  assert(!(await call("work", 0, a)).claimed);
  assert.notEqual((await call("work", 0, a)).tier, gate.tier);
  await db.exec("reset role");
  const newcomer = crypto.randomUUID();
  await db.query("insert into auth.users(id) values($1)", [newcomer]);
  await login(newcomer);
  assert.equal((await call()).total, 0);
  await assert.rejects(call("pledge", 1));
  await assert.rejects(call("ascend", 1));
  await assert.rejects(call("summon", 1));
  const intro = await read();
  assert.equal(intro.divinity.damage, 0);
  assert.equal(intro.divinity.story, 1);
  assert.equal(intro.divinity.choice, true);
  await call("choose", 11);
  await read();
  assert.equal((await read()).divinity.ready, true);
  assert.equal((await call("ascend", 1)).stage, 1);
  await call("forbid", 1);
  await db.exec("reset role");
  await db.query("update divinity.souls set taint=95 where uid=$1", [newcomer]);
  await login(newcomer);
  assert.equal((await read()).divinity.sealed, true);
  assert.equal((await call()).forbidden, false);
  await assert.rejects(call("forbid", 1));
  // A failed optional event must not roll back chapter validation.
  await db.exec("reset role;alter table divinity.souls rename to paused");
  await login(newcomer);
  const saved = await read();
  assert(saved.valid && saved.chapter_added && !saved.divinity);
  await db.exec("reset role;alter table divinity.paused rename to souls");
  await login(newcomer);
  assert.equal((await call()).total, 5);
  console.log("Divindades OK");
  const update = await readEditorMigration("0106_encontros_divinos", 106);
  const editor = await readFile("drizzle/manual/0106_encontros_divinos_editor.sql", "utf8");
  assert(editor.includes(update.original.replaceAll("--> statement-breakpoint\n", "")));
  const before = await call();
  await db.exec("reset role");
  await db.exec(editor.replaceAll("now()", "public.era_clock()"));
  assert.equal(
    await one("select hash from drizzle.__drizzle_migrations order by created_at desc limit 1"),
    update.target.hash,
  );
  await login(newcomer);
  await assert.rejects(one("divinity.advance($1,$2)", [newcomer, a]), /permission denied/);
  const { visions, last_vision, misses, ...after } = await call();
  assert.deepEqual(after, before);
  assert.deepEqual([visions, last_vision, misses], [[], 0, 0]);
  // Only a familiar is eligible. The grant costs no fragments and leaves the active slot alone.
  await call("decline", 1);
  await call("decline", 3);
  const gift = (await read()).divinity.encounter;
  assert.equal(gift.kind, "pet");
  assert.equal(gift.id, 1);
  assert.deepEqual((await call()).pets, [1]);
  assert.equal((await call()).shards, before.shards);
  assert.equal((await call()).companion, 0);
  await assert.rejects(call("summon", 1));
  assert.equal((await call("equip", 1)).companion, 1);

  // The next story is eligible at 8, but the two chapters after the gift are protected.
  assert.equal((await read()).divinity.encounter, undefined);
  assert.equal((await read()).divinity.encounter, undefined);
  for (let attempt = 1; attempt <= 8; attempt++) {
    const roll = (await read()).divinity.encounter;
    if (roll) {
      assert.equal(roll.guaranteed, attempt === 8);
      assert.equal((await call()).misses, 0);
      break;
    }
    assert(attempt < 8);
    assert.equal((await call()).misses, attempt);
  }

  const player = crypto.randomUUID();
  await db.exec("reset role");
  await db.query("insert into auth.users(id) values($1)", [player]);
  await login(player);
  const first = crypto.randomUUID();
  assert.deepEqual((await read(first)).divinity.encounter, {
    kind: "choose",
    id: 1,
    total: 1,
    stage: 0,
    chance: 20,
    guaranteed: true,
  });
  assert.equal((await read(first)).chapter_added, false);
  assert.equal((await call()).total, 1);
  assert.equal((await read()).divinity.encounter, undefined);
  assert.equal((await read()).divinity.encounter, undefined);
  await db.exec("reset role");
  await db.query("update divinity.souls set misses=7,declined='{1}' where uid=$1", [player]);
  await login(player);
  const rise = (await read()).divinity.encounter;
  assert.equal(rise.kind, "ascend");
  assert.equal(rise.guaranteed, true);
  assert.equal((await call()).misses, 0);
  await call("ascend", 1);
  await call("recall");
  await call("pledge", 1);
  await call("choose", 11);
  await db.exec("reset role");
  await db.query(
    "update divinity.souls set total=8,misses=7,pets='{1}',visions=array_append(visions,'choose:2') where uid=$1",
    [player],
  );
  await db.query("update system_v2.heroes set allocation='{0,0,0,0,0,60}' where owner_id=$1", [
    player,
  ]);
  await login(player);
  const relic = (await read()).divinity.encounter;
  assert.equal(relic.kind, "mission");
  assert.equal(relic.chance, 30);
  assert.equal((await call("mission")).mastered, true);
  assert.equal((await call()).patron, 1);
  console.log("Encontros OK");
}
