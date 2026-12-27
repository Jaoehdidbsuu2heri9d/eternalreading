import { PGlite } from "@electric-sql/pglite";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { readEditorMigration } from "../scripts/migration-editor-utils.mjs";
const db = new PGlite();
const admin = "00000000-0000-4000-8000-000000000001",
  reader = "00000000-0000-4000-8000-000000000002";
const { previous, target } = await readEditorMigration("0089_eternal_life", 89);
const uid = (id) => db.exec("set request.jwt.claim.sub='" + id + "'");
async function rpc(op, args = {}, fn = "eternal_life") {
  return (await db.query("select public." + fn + "($1,$2) as data", [op, JSON.stringify(args)]))
    .rows[0].data;
}
const thread = "00000000-0000-4000-8000-000000000003";
try {
  await db.exec(`
create role authenticated;create role anon;
create schema drizzle;create table drizzle.__drizzle_migrations(hash text,created_at bigint);
insert into drizzle.__drizzle_migrations values ${previous.map((m) => "('" + m.hash + "'," + m.folderMillis + ")").join(",")};
create schema auth;create table auth.users(id uuid primary key);insert into auth.users values ('${admin}'),('${reader}'),('${thread}');
create function auth.uid() returns uuid language sql as $$select current_setting('request.jwt.claim.sub')::uuid$$;
create function has_role(uuid,text) returns bool language sql as $$select $1='${admin}'::uuid$$;
create table profiles(id uuid primary key,username text);insert into profiles values('${admin}','Ana'),('${reader}','Leo'),('${thread}','Liz');
create table peer_links(a uuid,b uuid,thread uuid unique,friends_since timestamptz,together_since timestamptz,show_a bool default true,show_b bool default true,block_a bool default false,block_b bool default false);
insert into peer_links(a,b,thread,friends_since,together_since) values('${admin}','${reader}','${thread}',now(),now());
create table notifications(user_id uuid,title text,link text);
create table comments(id uuid primary key default gen_random_uuid(),user_id uuid,manga_id uuid,chapter_id uuid,parent_id uuid,body text,is_spoiler bool,hidden bool default false,created_at timestamptz default now());
grant insert,select on comments to authenticated;grant usage on schema auth to authenticated;
create table loot_openings(id uuid primary key,user_id uuid,duplicate_converted boolean,created_at timestamptz default now());
create table manga(id uuid primary key,title text,slug text,published bool,status text,deleted_at timestamptz);
create table chapters(id uuid primary key,manga_id uuid,status text,published_at timestamptz,deleted_at timestamptz);
create table chapter_reads(user_id uuid,manga_id uuid,chapter_id uuid,read_at timestamptz default now());
create table library_entries(user_id uuid,manga_id uuid,rating int);
create table coin_wallets(user_id uuid,balance int);insert into coin_wallets values('${reader}',100);
create function coins_apply(uuid,int,text,text,text,uuid,uuid) returns void language sql as $$update public.coin_wallets set balance=balance+$2 where user_id=$1$$;
insert into manga values('${thread}','Obra','obra',true,'completed',null);
insert into chapters values('${reader}','${thread}','published',now(),null);
insert into chapter_reads values('${reader}','${thread}','${reader}',now());
`);
  await db.exec(await readFile("drizzle/manual/0089_eternal_life_editor.sql", "utf8"));
  assert.equal(
    (
      await db.query(
        "select hash from drizzle.__drizzle_migrations order by created_at desc limit 1",
      )
    ).rows[0].hash,
    target.hash,
  );
  await uid(admin);
  await rpc("found", { name: "Sol", color: 33, crest: 2, manor: 1 });
  const h = (await rpc("family")).house.id;
  await rpc("adopt", { peer: reader });
  await rpc("offer", { id: thread, wedding: true, ring: 2 });
  await assert.rejects(rpc("accept", { id: thread }));
  await rpc("save", {
    hue: 45,
    accent: 221,
    motif: "rose",
    speed: 3,
    title: "Vento",
    signature: "Hi",
  });
  const design = (await rpc("studio")).items.find((a) => a.mine).id;
  await rpc("review", { id: design });
  await uid(reader);
  await db.exec("set role authenticated");
  await assert.rejects(rpc("approve", { id: design }));
  await rpc("join", { id: h });
  await rpc("accept", { id: thread });
  await rpc("memory", { id: thread, moment: "Dia 1" });
  assert.equal((await rpc("bonds")).friends[0].album.length, 1);
  assert.equal((await rpc("passport")).book.length, 1);
  await uid(admin);
  assert.equal((await rpc("profile", { id: reader })).book.length, 0);
  await rpc("inherit", { peer: reader });
  await rpc("approve", { id: design, price: 60 });
  await uid(reader);
  await rpc("share", { share: true });
  await rpc("buy", { id: design });
  await assert.rejects(rpc("buy", { id: design }));
  await rpc("equip", { id: design });
  assert.equal((await rpc("studio")).balance, 40);
  const voice = {
    manga_id: thread,
    body: "Voz",
    mime: "audio/webm",
    clip: "e".repeat(120),
    peaks: Array(24).fill(40),
    is_spoiler: true,
  };
  const cid = (await db.query("select public.life_voice($1) id", [JSON.stringify(voice)])).rows[0]
    .id;
  await assert.rejects(
    db.query("select public.life_voice($1)", [JSON.stringify({ ...voice, mime: "text/html" })]),
  );
  assert.equal((await db.query("select * from comments")).rows.length, 1);
  assert.deepEqual((await rpc("comments", { authors: [reader], comments: [cid] })).voices, [cid]);
  await uid(admin);
  assert.equal((await rpc("profile", { id: reader })).book.length, 1);
  await db.exec("reset role;update peer_links set thread=null");
  assert.equal((await rpc("profile", { id: reader })).bonds.length, 0);
  await uid(thread);
  await rpc("found", { name: "Lua", color: 22, crest: 1, manor: 2 });
  await rpc("rival", { name: "Sol" });
  await uid(admin);
  await rpc("duel", { id: (await rpc("family")).duels[0].id });
  assert.ok((await rpc("family")).duels[0].starts);
  console.log("OK life migration, consent, studio, wallet, stamps, voice, family and challenge");
} catch (e) {
  console.error(e.message, e.where, e.position, e.stack?.slice(-250));
  process.exitCode = 1;
} finally {
  await db.close();
}
