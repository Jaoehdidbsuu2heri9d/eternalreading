import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { readEditorMigration } from "../scripts/migration-editor-utils.mjs";

export async function verifySupreme(db, login, a, b, c) {
  const one = async (q, args = []) => (await db.query("select (" + q + ") v", args)).rows[0].v;
  const status = () => one("public.eternal_anomaly()");
  const awaken = () => one("public.awaken_supreme()");
  const read = (chapter = crypto.randomUUID()) =>
    one("public.record_chapter_read_with_rewards($1)", [chapter]);
  const { previous, original } = await readEditorMigration("0112_entidade_suprema", 112);
  const sql = await readFile("drizzle/manual/0112_entidade_suprema_editor.sql", "utf8");
  assert(sql.includes(original.replaceAll("--> statement-breakpoint\n", "")));
  await db.exec("reset role;set era.clock='2026-12-30 18:00Z'");
  for (const m of previous.slice(109))
    await db.query("insert into drizzle.__drizzle_migrations values ($1,$2)", [
      m.hash,
      m.folderMillis,
    ]);
  await db.exec(sql.replaceAll("now()", "public.era_clock()"));
  // Earlier fixtures also created encounters on a separate, real-time clock.
  await db.exec("update anomaly.events set cancelled=true where not finale and hp>0");
  await db.exec("update anomaly.events set hp=1 where finale;set role anon");
  await assert.rejects(awaken, /permission denied/);
  await login(a);
  await assert.rejects(awaken, /ainda não foi vencida/);
  await db.exec("reset role;update anomaly.events set hp=0 where finale");
  const old = await one("select id from anomaly.events where finale");
  await login(a);
  assert.equal((await status()).summon, true);
  assert((await status()).pending.some((p) => p.id === old && p.coins === 20));
  const first = await awaken();
  assert.equal(first.maximum, 300000);
  assert.equal(first.endsAt, "infinity");
  assert.equal(first.hp, first.maximum);
  assert.equal(first.supreme, true);
  assert.equal(first.summon, false);
  assert(!first.pending.some((p) => p.id === old));
  assert.equal((await awaken()).id, first.id);
  await login(b);
  assert.equal((await status()).summon, true);
  assert.equal((await awaken()).id, first.id);
  await db.exec("set era.clock='2027-02-12 18:00Z'");
  await login(a);
  assert.equal((await status()).state, "active");
  const chapter = crypto.randomUUID();
  const hit = (await read(chapter)).anomaly_hit;
  assert.equal(hit.id, first.id);
  assert.equal(hit.phase, 1);
  assert.equal(hit.hp, first.maximum - hit.damage);
  assert(!(await read(chapter)).anomaly_hit);
  const claim = () => one("public.eternal_anomaly($1)", [first.id]);
  await assert.rejects(claim, /Vitória indisponível/);
  await db.exec("reset role;update anomaly.events set hp=1 where supreme");
  await login(a);
  const last = (await read()).anomaly_hit;
  assert.equal(last.phase, 5);
  assert.equal(last.hp, 0);
  assert((await status()).pending.some((p) => p.id === first.id && p.coins === 20));
  assert.equal((await claim()).claimed, true);
  await claim();
  await login(c);
  await assert.rejects(claim, /Participação necessária/);
  await assert.rejects(awaken, /encerrado/);
  assert.equal((await status()).summon, false);
  await db.exec("reset role");
  for (const id of [old, first.id])
    assert.equal(
      await one("select amount from awards where ref=$1", ["anomaly:" + id + ":" + a]),
      20,
    );
  console.log("Confronto supremo OK");
}
