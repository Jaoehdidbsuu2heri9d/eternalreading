import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { readEditorMigration } from "../scripts/migration-editor-utils.mjs";

export async function verifyInterferences(db, login, veteran) {
  const one = async (q, args = []) =>
    (await db.query("select (" + q + ") value", args)).rows[0].value;
  const hub = () => one("public.system_v2_hub()");
  const read = (id) => one("public.record_chapter_read_with_rewards($1)", [id]);
  const accept = (id) => one("public.accept_reading_drop($1)", [id]);
  const reject = (id) => one("public.decline_interference($1)", [id]);
  await login(veteran);
  const before = await hub();
  const { original, target } = await readEditorMigration("0107_interferencias_celestes", 107);
  const sql = await readFile("drizzle/manual/0107_interferencias_celestes_editor.sql", "utf8");
  assert(sql.includes(original.replaceAll("--> statement-breakpoint\n", "")));
  await db.exec("reset role");
  await db.exec(
    "set era.clock='2026-12-30 18:00Z'; update anomaly.events set hp=maximum-77 where finale",
  );
  const boss = () => one("select to_jsonb(e) from anomaly.events e where finale");
  const old = await boss();
  await db.exec(sql.replaceAll("now()", "public.era_clock()"));
  assert.deepEqual(await boss(), { ...old, maximum: old.maximum * 3, hp: old.maximum * 3 - 77 });
  assert.equal(await one("select hp from public.rupture_live"), old.maximum * 3 - 77);
  await db.exec("begin;update anomaly.events set finale=false where finale");
  for (const finale of [false, true]) {
    const {
      rows: [e],
    } = await db.query(
      "insert into anomaly.events(boss,maximum,hp,prize,started_at,ends_at,next_at,finale) values('Teste',500,500,20,now()-interval '1 hour',now(),now()+interval '1 hour',$1) returning maximum,hp",
      [finale],
    );
    assert.deepEqual(e, finale ? { maximum: 1500, hp: 1500 } : { maximum: 500, hp: 500 });
  }
  await db.exec("rollback;set era.clock='2027-01-05 12:00Z'");
  assert.equal(
    await one("select hash from drizzle.__drizzle_migrations order by created_at desc limit 1"),
    target.hash,
  );
  assert.equal(
    await one("select count(*)::int from system_v2.catalog where code like 'sky-%'"),
    50,
  );
  assert.equal(
    await one(
      "select count(*)::int from (select sky from divinity.secrets group by sky having count(*)=5) s",
    ),
    10,
  );
  await login(veteran);
  assert.deepEqual(await hub(), { ...before, skies: {} });
  await assert.rejects(one("divinity.interference($1,$1)", [veteran]), /permission denied/);
  const player = crypto.randomUUID();
  await db.exec("reset role;set role anon");
  await assert.rejects(reject(player), /permission denied/);
  await db.exec("reset role");
  await db.query("insert into auth.users values($1)", [player]);
  await db.query("insert into rpg_players values($1,'mage')", [player]);
  await login(player);
  assert.equal((await read(null)).valid, false);
  for (let i = 0; i < 2; i++)
    assert.equal((await read(crypto.randomUUID())).divinity.secret, undefined);
  const chapter = crypto.randomUUID();
  const gift = (await read(chapter)).divinity.secret;
  assert.equal(gift.items[0].code, "sky-1");
  assert.equal((await read(chapter)).chapter_added, false);
  const pending = await hub();
  assert.equal(pending.catalog.filter((c) => c.code.startsWith("sky-")).length, 1);
  assert.deepEqual(
    pending.pending.find((d) => d.id === gift.id),
    gift,
  );
  assert(!pending.learned["sky-1"]);
  const other = pending.pending.find((d) => d.id !== gift.id);
  if (other) assert.equal(await reject(other.id), false);
  await login(veteran);
  assert.equal(await reject(gift.id), false);
  await assert.rejects(accept(gift.id));
  await login(player);
  assert.equal(await reject(gift.id), true);
  await assert.rejects(accept(gift.id));
  assert.deepEqual((await hub()).skies, {});
  for (let i = 0; i < 2; i++)
    assert.equal((await read(crypto.randomUUID())).divinity.secret, undefined);
  await db.exec("reset role");
  await db.query("update divinity.souls set secret_misses=9, last_vision=total where uid=$1", [
    player,
  ]);
  await login(player);
  const retry = (await read(crypto.randomUUID())).divinity.secret;
  assert.notEqual(retry.id, gift.id);
  assert(await accept(retry.id));
  assert(await accept(retry.id));
  assert.equal(await reject(retry.id), false);
  const code = retry.items[0].code;
  const s = await hub();
  assert.equal(s.learned[code], 1);
  assert.deepEqual(s.skies[code], retry.items[0].secret);
  const upgraded = await one("public.system_v2_hub('upgrade',$1,$2)", [code, s.revision]);
  assert.equal(upgraded.learned[code], 2);
  const equipped = await one("public.system_v2_hub('equip',$1,$2)", [code, upgraded.revision]);
  const { stat, boost } = retry.items[0].secret;
  assert.equal(equipped.stats[stat - 1], s.stats[stat - 1] + boost + 1);
  assert(equipped.equipped.includes(code));
  // Exercise every gate and rare roll on an isolated, deterministic simulation.
  await db.exec("reset role;begin");
  const draw = await one("pg_get_functiondef('divinity.interference(uuid,uuid)'::regprocedure)");
  await db.exec(draw.replaceAll("random()", "0.0"));
  await db.query(
    "update divinity.souls set total=700,choices='{1,1,1,1,1}',stage=5,pets='{1,2}' where uid=$1",
    [player],
  );
  await db.query(
    "insert into chapter_reads(user_id,chapter_id,manga_id,read_on) select $1,gen_random_uuid(),case when i<=60 then $2::uuid else gen_random_uuid() end,current_date-i from generate_series(1,70) i",
    [player, veteran],
  );
  for (let i = 0; i < 49; i++) {
    await db.query("update divinity.souls set total=total+3 where uid=$1", [player]);
    const result = await one("divinity.interference($1,$2)", [player, veteran]);
    if (!i) assert.equal(result.items[0].code, "sky-50");
    assert.equal(result.items.length, 1);
  }
  assert.equal(
    await one("select count(*)::int from system_v2.drops where owner_id=$1 and milestone<0", [
      player,
    ]),
    50,
  );
  await login(player);
  const all = await hub();
  assert.equal(Object.keys(all.skies).length, 50);
  const claimed = await one("public.system_v2_hub('accept_pending','',$1)", [all.revision]);
  assert.equal(Object.keys(claimed.learned).filter((k) => k.startsWith("sky-")).length, 50);
  assert.equal(claimed.learned[code], 2);
  await db.exec("rollback");
  console.log("Interferências OK");
}
