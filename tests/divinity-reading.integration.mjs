import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { readEditorMigration } from "../scripts/migration-editor-utils.mjs";

export async function verifyReadingOnly(db, login, veteran) {
  const one = async (q, args = []) =>
    (await db.query("select (" + q + ") value", args)).rows[0].value;
  const call = (op = "hub", n = 0) => one("public.divine_system($1,$2)", [op, n]);
  const read = (chapter = crypto.randomUUID()) =>
    one("public.record_chapter_read_with_rewards($1)", [chapter]);
  const { original, target } = await readEditorMigration("0108_divindades_por_leitura", 108);
  const sql = await readFile("drizzle/manual/0108_divindades_por_leitura_editor.sql", "utf8");
  assert(sql.includes(original.replaceAll("--> statement-breakpoint\n", "")));
  await login(veteran);
  const snapshot = await one("select to_jsonb(h) from public.divine_system() h");
  const [deferred, player, rival] = Array.from({ length: 3 }, () => crypto.randomUUID());
  await db.exec("reset role");
  for (const user of [deferred, player, rival]) {
    await db.query("insert into auth.users(id) values($1)", [user]);
    await db.query("insert into divinity.souls(uid,total,shards) values($1,180,25)", [user]);
  }
  await db.query(
    "update divinity.souls set visions='{choose:1,ascend:1,pledge:2,pet:1}',pets='{1}',companion=1 where uid=$1",
    [deferred],
  );
  await db.exec(sql);
  assert.equal(
    await one("select hash from drizzle.__drizzle_migrations order by created_at desc limit 1"),
    target.hash,
  );
  await db.exec("set role anon");
  await assert.rejects(call(), /permission denied/);
  await login(veteran);
  const after = await call();
  for (const key of Object.keys(snapshot))
    if (key !== "offers") assert.deepEqual(after[key], snapshot[key], key);

  await login(player);
  await assert.rejects(one("divinity.divine_system('ascend',1,null)"), /permission denied/);
  for (const [op, id] of [
    ["pledge", 1],
    ["decline", 1],
    ["ascend", 1],
    ["summon", 1],
    ["choose", 11],
    ["authority", 1],
  ]) {
    await assert.rejects(call(op, id));
  }
  assert.deepEqual((await call()).offers, [false, false, false, false, false]);
  assert.deepEqual((await call()).visions, []);
  assert.equal((await call()).shards, 25);
  assert.equal((await read(null)).valid, false);
  const chapter = crypto.randomUUID();
  const issued = (await read(chapter)).divinity.encounter;
  assert(issued.guaranteed);
  assert.equal((await read(chapter)).chapter_added, false);
  assert.deepEqual((await call()).visions, [issued.kind + ":" + issued.id]);
  assert.equal((await read()).divinity.encounter, undefined);

  await login(deferred);
  assert.deepEqual((await call()).offers, [false, true, false, false, false]);
  await assert.rejects(call("pledge", 1));
  await call("decline", 2);
  await assert.rejects(call("pledge", 2));
  await call("recall");
  assert.equal((await call("pledge", 2)).patron, 2);
  assert.equal((await call("ascend", 1)).stage, 1);
  assert.deepEqual((await call("choose", 13)).choices, [3]);
  await assert.rejects(call("choose", 13));
  await assert.rejects(call("choose", 21));
  await assert.rejects(call("ascend", 2));
  assert.equal((await call("equip", 0)).companion, 0);
  assert.equal((await call("equip", 1)).companion, 1);
  await db.exec("reset role");
  await db.query(
    "update divinity.souls set total=190, stage=5,choices='{1,1,1,1,1}',pets='{1,2,3,4,5}' where uid=$1",
    [deferred],
  );
  await login(deferred);
  await assert.rejects(call("mission"));
  assert.equal((await read()).divinity.encounter.kind, "mission");
  assert.equal((await call("mission", 2)).mastered, true);
  await assert.rejects(call("mission", 2));
  await assert.rejects(call("authority", 1));

  await db.exec("reset role;set era.clock='2027-02-01 15:00Z'");
  await db.query("update divinity.souls set misses=7,last_vision=total-3 where uid=$1", [deferred]);
  await login(deferred);
  const throne = (await read()).divinity.encounter;
  assert.equal(throne.kind, "authority");
  assert.equal((await call()).throne_offer, throne.id);
  await assert.rejects(call("authority", (throne.id % 5) + 1));
  await db.exec("reset role");
  await db.query("insert into divinity.thrones values(divinity.week(),$1,$2)", [throne.id, rival]);
  await login(deferred);
  assert.equal((await call()).throne_offer, null);
  await assert.rejects(call("authority", throne.id));
  await db.exec("reset role");
  await db.query("update divinity.souls set misses=7,last_vision=total-3 where uid=$1", [deferred]);
  await login(deferred);
  const replacement = (await read()).divinity.encounter;
  assert.notEqual(replacement.id, throne.id);
  await db.exec("set era.clock='2027-02-08 15:00Z'");
  await assert.rejects(call("authority", replacement.id));
  await db.exec("reset role");
  await db.query("update divinity.souls set misses=7,last_vision=total-3 where uid=$1", [deferred]);
  await login(deferred);
  const renewed = (await read()).divinity.encounter;
  assert.equal((await call("authority", renewed.id)).throne_offer, null);
  await assert.rejects(call("authority", renewed.id));
  console.log("Divindades por leitura OK");
}
