import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { readEditorMigration } from "../scripts/migration-editor-utils.mjs";

export async function verifyAid(db, a, b, login) {
  const { original, target, previous } = await readEditorMigration("0104_socorro_divino", 104);
  const sql = await readFile("drizzle/manual/0104_socorro_divino_editor.sql", "utf8");
  assert(sql.includes(original.replaceAll("--> statement-breakpoint\n", "")));
  const sig = previous[102];
  await db.exec("reset role");
  await db.query("insert into drizzle.__drizzle_migrations values ($1,$2)", [
    sig.hash,
    sig.folderMillis,
  ]);
  // Both the catch-up and normal paths must produce the same schema.
  await db.exec(sql.replace("COMMIT;", "ROLLBACK;"));
  await db.exec(await readFile("drizzle/manual/0103_avaliacoes_das_obras_editor.sql", "utf8"));
  await db.exec(sql.replaceAll("now()", "public.era_clock()"));
  assert.equal(
    (
      await db.query(
        "select hash from drizzle.__drizzle_migrations order by created_at desc limit 1",
      )
    ).rows[0].hash,
    target.hash,
  );
  await db.exec(
    "set era.clock='2026-12-30 10:00Z'; update anomaly.events set hp=maximum where finale",
  );
  const id = (await db.query("select id from anomaly.events where finale")).rows[0].id;
  await db.query("update system_v2.heroes set peak=10 where owner_id=$1", [b]);
  await db.query("update anomaly.contributions set hits=3 where encounter=$1 and uid=$2", [id, a]);
  const ask = async (n) =>
    (await db.query("select public.ask_divine_aid($1,$2) d", [id, n])).rows[0].d;
  const read = async (chapter = crypto.randomUUID()) =>
    (await db.query("select public.record_chapter_read_with_rewards($1) r", [chapter])).rows[0].r;
  await db.exec("set role anon");
  await assert.rejects(ask(4), /permission denied/);
  await login(a);
  assert.equal(await ask(3), 0);
  const immune = (await read()).anomaly_hit;
  assert.equal(immune.guard, 8);
  assert.equal(immune.divineLoss, undefined);
  assert.equal(await ask(4), 0);
  await login(b);
  for (let i = 0; i < 3; i++) assert.equal((await read()).anomaly_hit.divineLoss, undefined);
  const chapter = crypto.randomUUID();
  const hit = (await read(chapter)).anomaly_hit;

  assert.equal(hit.hitNumber, 4);
  assert.equal(hit.divineLoss, 8 - hit.guard);
  await login(a);
  assert.equal(await ask(4), 0);
  await login(b);
  assert.equal(await ask(3), 0);
  assert.equal(await ask(4), hit.divineLoss);
  assert.equal(await ask(4), hit.divineLoss);
  assert(!(await read(chapter)).anomaly_hit);
  const next = (await read()).anomaly_hit;
  assert.equal(next.divineAid, hit.divineLoss);
  assert.equal(hit.hp - next.damage, next.hp);
  assert.equal(await ask(4), 0);
  assert.equal((await read()).anomaly_hit.divineAid, undefined);
  console.log("Socorro divino OK");
}
