import { PGlite } from "@electric-sql/pglite";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { readEditorMigration } from "../scripts/migration-editor-utils.mjs";
const db = new PGlite();
const admin = "00000000-0000-4000-8000-000000000001",
  reader = "00000000-0000-4000-8000-000000000002";
const { previous, target } = await readEditorMigration("0088_eternal_pulse", 88);
const uid = (id) => db.exec("set request.jwt.claim.sub='" + id + "'");
async function rpc(op, args = {}, fn = "eternal_pulse") {
  return (await db.query("select public." + fn + "($1,$2) as data", [op, JSON.stringify(args)]))
    .rows[0].data;
}
try {
  await db.exec(`
create role authenticated;create role anon;create role service_role;
create schema drizzle;create table drizzle.__drizzle_migrations(hash text,created_at bigint);
insert into drizzle.__drizzle_migrations values ${previous.map((m) => "('" + m.hash + "'," + m.folderMillis + ")").join(",")};
create schema auth;create table auth.users(id uuid primary key);insert into auth.users values ('${admin}'),('${reader}');
create function auth.uid() returns uuid language sql as $$select current_setting('request.jwt.claim.sub')::uuid$$;
create function public.has_role(uuid,text) returns boolean language sql as $$select $1='${admin}'::uuid$$;
create table profiles(id uuid primary key,username text,level int,plan text);insert into profiles values('${admin}','admin',2,'eternal'),('${reader}','leitor',1,'free');
create table public.notifications(id uuid primary key default gen_random_uuid(),user_id uuid,title text,body text,link text,created_at timestamptz default now(),read bool default false);
create table public.guild_access(person uuid,kind text);
create table cosmetics(id uuid primary key,name text,active boolean,edition_size int);insert into cosmetics values('${admin}','Frame',true,null),('${reader}','Limited',true,100);
create table user_cosmetics(user_id uuid,cosmetic_id uuid,source text,primary key(user_id,cosmetic_id));
create table loot_crate_types(id uuid primary key,name text,active boolean);insert into loot_crate_types values('${reader}','Baú',true);
create table user_loot_crates(user_id uuid,crate_type_id uuid,source text);
create table chapter_reads(user_id uuid,chapter_id uuid,manga_id uuid,read_at timestamptz default now(),read_on date default current_date);
create table chapter_pages(chapter_id uuid);create table chapters(id uuid,manga_id uuid,number numeric,deleted_at timestamptz,status text,published_at timestamptz);
create table manga(id uuid,title text,slug text,published boolean,deleted_at timestamptz);
create table wallet(uid uuid,amount integer,ref text unique);
create function coins_apply(uuid,int,text,text,text,uuid,uuid) returns void language sql as $$insert into public.wallet values ($1,$2,$5)$$;
create schema radar_private;create function radar_private.sync_notifications() returns int language sql as $$select 0$$;
`);
  await db.exec(await readFile("drizzle/manual/0088_eternal_pulse_editor.sql", "utf8"));
  assert.equal(
    (
      await db.query(
        "select hash from drizzle.__drizzle_migrations order by created_at desc limit 1",
      )
    ).rows[0].hash,
    target.hash,
  );
  await uid(admin);
  const post = {
    title: "Aviso",
    body: "Teste",
    kind: "gift",
    coins: 20,
    ends: "2099-01-01",
    popup: true,
  };
  const id = await rpc("create", { ...post, cosmetic: admin, crate: reader, quantity: 2 });
  const poll = await rpc("create", { ...post, kind: "poll", coins: 0, options: ["A", "B"] });
  const secret = await rpc("create", { ...post, kind: "secret", goal: 1 });
  await rpc("create", { ...post, kind: "code", code: "CODIGO" });
  await rpc("create", { ...post, vip: true });
  await rpc("create", { ...post, recipient: "admin" });
  await rpc("create", { ...post, starts: "2098-02-02" });
  await assert.rejects(rpc("create", { ...post, cosmetic: reader }));
  assert.equal((await rpc("admin")).items.length, 7);
  await uid(reader);
  await db.exec("set role authenticated");
  await assert.rejects(rpc("create", post));
  await assert.rejects(rpc("lease", {}, "pulse_delivery"));
  await assert.rejects(db.query("select * from pulse_private.posts"));
  assert.equal((await rpc("feed")).length, 3);
  assert.equal((await rpc("inbox")).unread, 3);
  assert.equal((await rpc("inbox")).unread, 3);
  assert.equal(await rpc("popup", { id }), true);
  assert.equal(await rpc("popup", { id }), false);
  await rpc("vote", { id: poll, vote: 1 });
  await rpc("vote", { id: poll, vote: 2 });
  await rpc("react", { id: poll, reaction: "fire" });
  assert.deepEqual((await rpc("feed", { id: poll }))[0].totals, [1, 0]);
  assert.equal((await rpc("claim", { id: secret })).count, 0);
  assert.equal((await rpc("all")).count, 1);
  assert.equal((await rpc("claim", { id })).count, 0);
  assert.equal((await rpc("redeem", { code: "codigo" })).count, 1);
  assert.equal((await rpc("redeem", { code: "codigo" })).count, 0);
  await db.exec("reset role;insert into chapter_reads(user_id) values(auth.uid())");
  assert.equal((await rpc("claim", { id: secret })).count, 1);
  assert.equal(
    (
      await db.query(
        "select sum(amount)::int coins,(select count(*)::int from user_loot_crates) crates from wallet",
      )
    ).rows[0].coins,
    60,
  );
  assert.equal((await db.query("select count(*)::int c from user_loot_crates")).rows[0].c, 2);
  await rpc("daily");
  await rpc("live");
  await rpc("prefs", { muted: ["news"], sound: true });
  await rpc("mark", { all: true });
  assert.equal((await rpc("inbox")).unread, 0);
  const device = {
    endpoint: "https://fcm.googleapis.com/fcm/send/test",
    keys: { auth: "a".repeat(22), p256dh: "x".repeat(87) },
  };
  await assert.rejects(rpc("subscribe", { ...device, endpoint: "https://example.org/bad" }));
  await rpc("subscribe", device);
  await db.exec("insert into guild_access values(auth.uid(),'invite')");
  await rpc("sync", {}, "pulse_delivery");
  const lease = await rpc("lease", {}, "pulse_delivery");
  assert.equal(lease[0].category, "guild");
  assert.equal((await rpc("lease", {}, "pulse_delivery")).length, 0);
  await rpc("ack", { sent: [lease[0].id], gone: [] }, "pulse_delivery");
  await uid(admin);
  const embargo = await rpc("create", { ...post, kind: "event", event_at: "2098-01-01" });
  assert.equal((await rpc("claim", { id: embargo })).count, 0);
  await rpc("stop", { id });
  assert.equal((await rpc("feed", { id })).length, 0);
  console.log(
    "OK Pulse migration, rights, gifts, idempotency, votes, targeting, secrets, delivery",
  );
} catch (e) {
  console.error(e.message, e.where, e.position, e.detail);
  process.exitCode = 1;
} finally {
  await db.close();
}
