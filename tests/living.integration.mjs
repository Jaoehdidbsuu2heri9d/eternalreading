import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { readEditorMigration } from "../scripts/migration-editor-utils.mjs";

export async function verifyLiving(db, login, a, b, c) {
  const { original } = await readEditorMigration("0113_sistema_vivo", 113);
  const install = await readFile("drizzle/manual/0113_sistema_vivo_editor.sql", "utf8");
  assert(install.includes(original.replaceAll("--> statement-breakpoint\n", "")));
  const one = async (q, args = []) => (await db.query("select (" + q + ") v", args)).rows[0].v;
  const hub = (op = "hub", arg = null) => one("public.living_system($1,$2)", [op, arg]);
  const read = (chapter = crypto.randomUUID()) =>
    one("public.record_chapter_read_with_rewards($1)", [chapter]);
  const snapshot = () => one("select to_jsonb(s) from divinity.souls s where uid=$1", [a]);
  await db.exec("reset role;set era.clock='2027-02-14 14:00Z'");
  await db.exec(
    "create table public.library_entries(user_id uuid,manga_id uuid,reading_status text,updated_at timestamptz)",
  );
  const before = await snapshot();
  await db.exec(install.replaceAll("now()", "public.era_clock()"));
  assert.deepEqual(await snapshot(), before);
  await db.exec("set role anon");
  await assert.rejects(hub, /permission denied/);
  await login(a);
  const start = await hub();
  assert.equal(start.total, before.total);
  assert.equal(start.path.steps, 0);
  assert.equal(start.eclipse, true);
  assert.equal((await one("public.eternal_anomaly()")).eclipse, true);
  await assert.rejects(hub("answer", "permitir"));
  await assert.rejects(hub("build", "Reino"));
  await assert.rejects(hub("vote", "Umbra"));
  await assert.rejects(hub("invite", b));
  await assert.rejects(one("select count(*) from divinity.paths"));
  const ch = crypto.randomUUID();
  assert((await read(ch)).divinity.living.notes.length);
  assert(!(await read(ch)).divinity);
  assert.equal((await hub()).path.steps, 1);
  await db.exec(
    "reset role;update divinity.paths set mission='Falcão de Âmbar';update peer_links set thread=a,block_a=false",
  );
  await login(a);
  await hub("invite", b);
  await login(b);
  await assert.rejects(hub("visit", a));
  await hub("accept", a);
  await login(a);
  for (let n = 2; n <= 13; n++) assert((await read()).divinity.living);
  const mid = await hub();
  assert.equal(mid.path.contracts, 1);
  assert(mid.path.lineage && mid.path.voice && mid.path.fulfilled && mid.path.eclipse);
  assert(mid.path.slain > 0 && mid.bonus >= 6);
  assert.equal(mid.duels[0].score, 12);
  await hub("answer", "resistir");
  await assert.rejects(hub("answer", "permitir"));
  await hub("vote", "Umbra");
  await assert.rejects(hub("vote", "Aurora"));
  await hub("privacy", "open");
  const relic = mid.items[0].id;
  await hub("display", relic);
  await login(b);
  assert((await hub("visit", a)).visit.relic);
  await assert.rejects(hub("display", relic));
  await login(c);
  await assert.rejects(hub("visit", a));
  await login(a);
  await assert.rejects(hub("sell", relic));
  for (let n = 14; n <= 31; n++) assert((await read()).divinity.living);
  const advanced = await hub();
  assert.match(advanced.path.voice, /recusa/);
  assert(advanced.crowns.some((x) => x.mine));
  assert(advanced.news.length > 0);
  assert.equal((await hub("build", "Castelo")).realm.domain, "Castelo");
  await db.exec(
    "reset role;set era.clock='2027-02-16 14:00Z';update divinity.paths set steps=51;insert into chapter_reads(user_id,chapter_id,read_on) select id,gen_random_uuid(),date '2027-02-15'-i from auth.users cross join generate_series(1,5) i",
  );
  await login(a);
  assert.equal((await hub("settle")).path.victories, 1);
  await assert.rejects(hub("settle"));
  assert.equal((await hub()).edict, "Umbra");
  const list = await hub("sell", relic);
  const offer = list.items.find((x) => x.id === relic).offer;
  await assert.rejects(hub("buy", offer));
  await login(b);
  assert((await hub("buy", offer)).items.some((x) => x.id === relic));
  await assert.rejects(hub("buy", offer));
  await db.exec("reset role");
  assert.deepEqual(
    (await db.query("select amount from awards where ref like 'relic:%' order by amount")).rows,
    [{ amount: -10 }, { amount: 10 }],
  );
  // Winning the personal hunt and completing a contract together grants both items.
  await db.query(
    "update divinity.paths set health=1, mission='Falcão de Âmbar',progress=9,deadline=divinity.today()+1 where uid=$1",
    [a],
  );
  await login(a);
  const both = (await read()).divinity.living;
  assert.equal(both.notes.filter((note) => note.startsWith("Relíquia obtida")).length, 2);
  await db.exec("reset role");
  const final = crypto.randomUUID();
  await db.query("insert into library_entries values ($1,$2,'dropped',public.era_clock())", [c, a]);
  await db.query(
    "insert into chapters(id,manga_id,status,number,published_at) values($1,$2,'published',9999,public.era_clock())",
    [final, a],
  );
  await login(c);
  await read();
  assert.equal((await hub()).path.mission, "Baleia de Ossos");
  await read(final);
  assert.equal((await hub()).path.contracts, 1);
  await db.exec("reset role");
  console.log("Sistema Vivo OK");
}
