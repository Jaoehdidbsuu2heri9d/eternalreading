import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { installCosmeticsShopFixture } from "./cosmetics-shop.fixture.mjs";
import { readEditorMigration } from "../scripts/migration-editor-utils.mjs";
const db = new PGlite();
const one = async (s, args = []) => Object.values((await db.query(s, args)).rows[0])[0];
const connect = (goal = 0) => one("select eternal_connect($1)", [goal]);
const login = async (id) => {
  await db.exec("reset role");
  await one("select set_config('request.jwt.claim.sub',$1,false)", [id]);
  await db.exec("set role authenticated");
};
async function account(email, age = 4) {
  await db.exec("reset role");
  const id = await one(
    "insert into auth.users(id,email,email_confirmed_at,created_at) values(gen_random_uuid(),$1,now(),now()-$2*interval '1 day') returning id",
    [email, age],
  );
  await db.query("insert into profiles(id,username) values($1,'member-'||left($1::uuid::text,8))", [
    id,
  ]);
  await login(id);
  return id;
}
try {
  await installCosmeticsShopFixture(db);
  const base = await readFile(
    "supabase/migrations/20260915015330_0a374f71-1435-4330-b45a-f2c360dce305.sql",
    "utf8",
  );
  await db.exec(
    base.slice(base.indexOf("CREATE TABLE public.invite_codes"), base.indexOf("-- SUBSCRIPTIONS")),
  );
  await db.exec(
    base.slice(
      base.indexOf("CREATE OR REPLACE FUNCTION public.validate_invite_code"),
      base.indexOf("GRANT EXECUTE ON FUNCTION public.redeem_invite_code"),
    ),
  );
  await db.exec(
    (await readFile("drizzle/migrations/0058_cosmetic_collections.sql", "utf8")).split(
      "-- Serialize editor",
    )[0],
  );
  await db.exec(`alter table profiles add username text;
 alter table auth.users add email text,add email_confirmed_at timestamptz,add created_at timestamptz,add banned_until timestamptz;
 alter table cosmetic_collections add required_slots text[];
 alter table cosmetics add frame_category text;
 create table chapter_reads(user_id uuid,chapter_id uuid default gen_random_uuid(),read_on date,read_at timestamptz,primary key(user_id,chapter_id));
 create schema drizzle; create table drizzle.__drizzle_migrations(hash text,created_at bigint);`);
  const { expected, original } = await readEditorMigration("0082_eternal_connect", 82);
  const editor = await readFile("drizzle/manual/0082_eternal_connect_editor.sql", "utf8");
  assert.ok(editor.includes(original));
  await db.exec(
    "insert into drizzle.__drizzle_migrations select hash,created_at from (values " +
      expected +
      ") q(tag,hash,created_at)",
  );
  await db.exec(editor);
  await db.exec("set role anon");
  await assert.rejects(connect(), /permission denied/);
  const sponsor = await account("example@gmail.com", 20);
  const { code } = await connect();
  assert.match(code, /^EC-[A-F0-9]{12}$/);
  assert.equal((await connect()).code, code);
  await assert.rejects(one("select * from connect_scores()"), /permission denied/);
  await db.exec("reset role; update invite_codes set created_at=now()-interval '6 days'");
  async function refer(email, days = 3, age = 4, reads = 5) {
    const id = await account(email, age);
    assert.equal(await one("select validate_invite_code($1)", [code.toLowerCase()]), true);
    assert.equal(await one("select redeem_invite_code($1)", [code]), true);
    await db.exec("reset role");
    await db.query(
      "update invite_code_uses set used_at=(select created_at from auth.users where id=$1) where user_id=$1",
      [id],
    );
    await db.query(
      "insert into chapter_reads(user_id,read_on,read_at) select $1,current_date-(n%$2),now()-(n%$2)*interval '1 day' from generate_series(1,$3) n",
      [id, days, reads],
    );
    return id;
  }
  await refer("ex.ample+own@gmail.com");
  await refer("one@example.org", 1);
  await refer("few@example.org", 3, 4, 4);
  await refer("old@example.org", 3, 15);
  await refer("young@example.org", 3, 1);
  const banned = await refer("banned@example.org");
  await db.query("update auth.users set banned_until=now()+interval '1 day' where id=$1", [banned]);
  const unverified = await refer("pending@example.org");
  await db.query("update auth.users set email_confirmed_at=null where id=$1", [unverified]);
  await login(sponsor);
  assert.equal((await connect()).active, 0);
  await assert.rejects(connect(1), /não atingida/);
  await refer("reader@gmail.com");
  await refer("re.ader+alias@googlemail.com");
  await login(sponsor);
  assert.equal((await connect(1)).active, 1);
  await assert.rejects(connect(1), /já resgatada/);
  await assert.rejects(connect(-5), /inválida/);
  for (let i = 0; i < 9; i++) await refer("friend" + i + "@example.org");
  await login(sponsor);
  for (const goal of [3, 5, 10]) await connect(goal);
  const result = await connect();
  assert.equal(result.active, 10);
  assert.ok(result.rewards.every((r) => r.claimed));
  assert.equal(result.leaders[0].active_count, 10);
  assert.ok(!JSON.stringify(result).includes("@"));
  assert.equal(await one("select balance from coin_wallets where user_id=auth.uid()"), 95);
  assert.equal(
    await one("select count(*)::int from user_cosmetics where user_id=auth.uid() and not equipped"),
    4,
  );
  console.log("Connect: invitations, eligibility, ranking, wallet and four rewards OK");
} finally {
  await db.close();
}
