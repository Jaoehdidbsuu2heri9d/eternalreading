import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { readEditorMigration } from "../scripts/migration-editor-utils.mjs";
export async function verifyMarket(db, login, a, b, c) {
  const { original } = await readEditorMigration("0116_mercado_e_asas", 116);
  const sql = await readFile("drizzle/manual/0116_mercado_e_asas_editor.sql", "utf8");
  assert(sql.includes(original.replaceAll("--> statement-breakpoint\n", "")));
  const one = async (q, ...v) => (await db.query("select (" + q + ") v", v)).rows[0].v;
  const circle = (op = "hub", payload = {}) =>
    one("public.creator_hub($1,$2)", op, JSON.stringify(payload));
  const market = (op = "hub", arg = null) => one("public.living_system($1,$2)", op, arg);
  const hit = async () =>
    (await one("public.record_chapter_read_with_rewards($1)", crypto.randomUUID())).anomaly_hit;
  await db.exec(`reset role;
 create function public.rpg_hub(p_action text default 'view',p_code text default '') returns jsonb language sql as $$select '{}'::jsonb$$;
 create table coin_wallets(user_id uuid primary key,balance int check(balance>=0));
 insert into coin_wallets values ('${a}',60000),('${b}',500);
 create or replace function public.coins_apply(uuid,int,text,text,text,uuid,uuid) returns int language plpgsql as $$
 declare n int; begin insert into public.awards values($1,$2,$5);update public.coin_wallets set balance=balance+$2 where user_id=$1 returning balance into n;return n;end $$;
 update divinity.paths set lineage='Humano primordial',steps=90 where uid in ('${a}','${b}');
 delete from divinity.creator_wings where seat=1;
 insert into divinity.creator_wings values(1,'${b}');
 update anomaly.events set started_at=now()-interval '5 minutes',ends_at=now()+interval '4 hours',hp=maximum where id=(select max(id) from anomaly.events);
 `);
  await db.exec(sql);
  const id = await one("select max(id) from anomaly.events");
  await login(b);
  await assert.rejects(circle("pray", { event: id }));
  const first = await hit();
  assert.equal(first?.wingPrayer, -2);
  await circle("pray", { event: id });
  await circle("pray", { event: id });
  await login(c);
  await assert.rejects(circle("answer", { event: id, target: b, answer: 1 }));
  await hit();
  await assert.rejects(circle("pray", { event: id }));
  await login(a);
  assert.equal((await circle()).prayers.length, 1);
  await circle("answer", { event: id, target: b, answer: 1 });
  await assert.rejects(circle("answer", { event: id, target: b, answer: 2 }));
  await circle("grace", { target: b, amount: 1, request: crypto.randomUUID() });
  await assert.rejects(circle("grace", { target: b, amount: 2, request: crypto.randomUUID() }));
  await circle("skill", { target: b, amount: 6, request: crypto.randomUUID() });
  await login(b);
  const boosted = await hit();
  assert.equal(boosted.creatorBoost, 36);
  assert.equal(boosted.wingPrayer, 1);
  const gift = (await circle()).inbox.find((x) => x.kind === "skill" && x.amount === 6);
  assert((await circle("claim", { id: gift.id })).skills.includes(6));
  const exchange = (op, current, next) =>
    market(op, JSON.stringify({ current, next, request: crypto.randomUUID() }));
  await assert.rejects(exchange("rebirth", "Humano primordial", "Dragão ancestral"));
  assert.equal((await market()).realm.lineage, "Humano primordial");
  await login(a);
  await assert.rejects(one("public.rpg_hub('class','paladin')"));
  assert.equal((await exchange("reclass", "mage", "paladin")).balance, 30000);
  await assert.rejects(exchange("reclass", "mage", "paladin"));
  assert.equal((await exchange("rebirth", "Humano primordial", "Dragão ancestral")).balance, 0);
  await db.exec("reset role");
  const relic = crypto.randomUUID();
  await db.exec(
    `insert into divinity.relics(id,owner,label,acquired) values('${relic}','${a}','Estrela','2025-01-01')`,
  );
  await login(a);
  await assert.rejects(market("sell", relic + ":-1"));
  const offer = (await market("sell", relic + ":400")).items.find((x) => x.id === relic).offer;
  await login(b);
  await assert.rejects(market("buy", offer));
  await assert.rejects(market("buy", offer + ":1"));
  assert.equal((await market("buy", offer + ":400")).balance, 100);
  await assert.rejects(market("buy", offer + ":400"));
  await login(a);
  assert.equal((await market()).balance, 400);
  await db.exec("reset role");
  console.log("Mercado e Asas OK");
}
