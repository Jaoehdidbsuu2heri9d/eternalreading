import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { readEditorMigration } from "../scripts/migration-editor-utils.mjs";
export async function verifyCreator(db, login, a, b, c) {
  const { original } = await readEditorMigration("0115_constelacao_criador", 115);
  const install = await readFile("drizzle/manual/0115_constelacao_criador_editor.sql", "utf8");
  assert(install.includes(original.replaceAll("--> statement-breakpoint\n", "")));
  const one = async (q, args = []) => (await db.query("select (" + q + ") v", args)).rows[0].v;
  const hub = (op = "hub", payload = {}) =>
    one("public.creator_hub($1,$2)", [op, JSON.stringify(payload)]);
  const issue = (op, amount = 0, target = b, request = crypto.randomUUID()) =>
    hub(op, { target, amount, body: "Estrelas", request });
  const read = () => one("public.record_chapter_read_with_rewards($1)", [crypto.randomUUID()]);
  const marks = () => one("public.divine_marks(array[$1::uuid,$2::uuid])", [a, b]);
  await db.exec(`reset role; set era.clock='2027-05-04 14:00Z';
 update profiles set username='joaovictor' where id='${a}';
 create or replace function public.has_role(uuid,text) returns boolean language sql as $$select $1 in ('${a}','${c}') and $2 in ('admin','owner')$$;`);
  await db.exec(
    install
      .replace(/verified uuid := '[a-f0-9-]+'/, "verified uuid := '" + a + "'")
      .replaceAll("now()", "public.era_clock()"),
  );
  await db.exec("set role anon");
  await assert.rejects(hub, /permission denied/);
  await login(c);
  await assert.rejects(issue("appoint", 1), /exclusivo/);
  await assert.rejects(one("select count(*) from divinity.interventions"));
  await login(a);
  assert((await hub()).master);
  assert((await marks())[a].creator);
  assert((await one("public.eternal_anomaly()")).creatorReturn);
  const mail = crypto.randomUUID();
  await issue("observe", 0, b, mail);
  await issue("message");
  await issue("coins", 20);
  await assert.rejects(issue("coins", 21, c));
  await issue("contract", 5);
  await issue("xp", 50);
  await issue("skill", 2);
  await assert.rejects(issue("skill", 2));
  await issue("appoint", 1);
  await assert.rejects(issue("appoint", 2));
  await assert.rejects(issue("appoint", 13, c));
  await issue("bless");
  await assert.rejects(issue("bless"));
  await login(b);
  assert.equal((await marks())[b].wing, 1);
  const state = await hub();
  assert.equal(state.recent, null);
  const coin = state.inbox.find((x) => x.kind === "coins");
  const claim = (item) => hub("claim", { id: item.id });
  const contract = state.inbox.find((x) => x.kind === "contract");
  await assert.rejects(claim(contract));
  await login(c);
  await assert.rejects(claim(coin));
  await login(b);
  await claim(coin);
  await claim(coin);
  assert((await claim(state.inbox.find((x) => x.kind === "skill"))).skills.includes(2));
  const xp = state.inbox.find((x) => x.kind === "xp");
  await claim(xp);
  await claim(xp);
  assert((await read()).divinity.living.creator);
  for (let i = 0; i < 4; i++) await read();
  await claim(contract);
  await db.exec("reset role");
  assert.equal(
    await one("select count(*)::int from awards where ref=$1", ["creator:" + coin.id]),
    1,
  );
  await db.query("update profiles set username='antigo' where id=$1", [a]);
  await db.query("update profiles set username='joaovictor' where id=$1", [c]);
  await login(c);
  assert.equal((await hub()).master, false);
  await login(a);
  assert((await hub()).master);
  await issue("remove", 1);
  assert.equal((await marks())[b].wing, null);
  for (let i = 1; i <= 12; i++) {
    const target = crypto.randomUUID();
    await db.exec(
      `reset role;insert into auth.users(id) values('${target}');insert into profiles(id,username) values('${target}','astro${i}')`,
    );
    await login(a);
    await issue("appoint", i, target);
  }
  assert.equal((await hub()).seats.length, 12);
  await assert.rejects(issue("appoint", 1, b));
  await db.exec(
    "reset role; update anomaly.events set started_at=now()-interval '3 days', ends_at=now()-interval '2 days', next_at=now()+interval '1 day' where id=(select max(id) from anomaly.events)",
  );
  await login(a);
  await issue("summon");
  await assert.rejects(issue("summon"));
  await db.exec("reset role");
  console.log("Criador OK");
}
