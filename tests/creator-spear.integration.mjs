import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { readEditorMigration } from "../scripts/migration-editor-utils.mjs";

export async function verifySpear(db, login, a, b, c) {
  const one = async (q, args = []) => (await db.query("select (" + q + ") v", args)).rows[0].v;
  const { previous, original } = await readEditorMigration("0124_lanca_do_criador", 124);
  const sql = await readFile("drizzle/manual/0124_lanca_do_criador_editor.sql", "utf8");
  assert(sql.includes(original.replaceAll("--> statement-breakpoint\n", "")));
  await db.exec("reset role");
  for (const m of previous.slice(119))
    await db.query("insert into drizzle.__drizzle_migrations values ($1,$2)", [
      m.hash,
      m.folderMillis,
    ]);
  // The earlier fixtures already completed a different supreme encounter.
  await db.exec(`update anomaly.events set supreme=false,ends_at=public.era_clock(),
      next_at=public.era_clock()+interval '1 day' where supreme;
    insert into anomaly.events(boss,started_at,ends_at,next_at,maximum,hp,prize,tier,supreme)
    values('Nêmesis, o Devorador Divino',public.era_clock()-interval '1 day','infinity','infinity',30000000,5,20,4,true)`);
  const id = await one("select id from anomaly.events where supreme");
  const status = () => one("public.eternal_anomaly()");
  const pact = () => one("public.accept_creator_spear($1)", [id]);
  const claim = () => one("public.eternal_anomaly($1)", [id]);
  const read = (chapter = crypto.randomUUID()) =>
    one("public.record_chapter_read_with_rewards($1)", [chapter]);
  await db.exec(sql.replaceAll("now()", "public.era_clock()"));
  await db.exec("set role anon");
  await assert.rejects(pact, /permission denied/);
  await login(a);
  await assert.rejects(pact, /disponível/);
  assert.equal((await status()).maximum, 30000000);
  const chapter = crypto.randomUUID();
  const first = (await read(chapter)).anomaly_hit;
  assert.equal(first.spear, "breach");
  assert.equal(first.damage, 5);
  assert.equal((await status()).endsAt, "infinity");
  await assert.rejects(claim, /Vitória indisponível/);
  await login(b);
  assert.equal((await read()).anomaly_hit.damage, 0);
  assert.equal((await status()).hits, 0);
  assert.equal((await pact()).spear, "armed");
  assert.equal((await pact()).state, "active");
  await login(a);
  assert.equal((await status()).spear, "breach");
  assert.equal((await pact()).spear, "armed");
  assert(!(await read(chapter)).anomaly_hit);
  await login(c);
  assert.equal((await read()).anomaly_hit.spear, "breach");
  await login(b);
  const last = (await read()).anomaly_hit;
  assert.equal(last.spear, "victory");
  assert.equal(last.hp, 0);
  assert.equal((await status()).spearVictory, id);
  await claim();
  await claim();
  await login(a);
  assert(!(await read()).anomaly_hit);
  assert.equal((await status()).spearVictory, id);
  await claim();
  await login(c);
  assert.equal((await status()).spearVictory, undefined);
  await assert.rejects(claim, /Participação necessária/);
  await assert.rejects(pact, /disponível/);
  await db.exec("reset role");
  assert.equal(
    await one("select count(*)::int from awards where ref like $1 and amount=20", [
      "anomaly:" + id + ":%",
    ]),
    2,
  );
  assert.equal(await one("select hp from public.rupture_live"), 0);
  console.log("Pacto da Lança OK");
}
