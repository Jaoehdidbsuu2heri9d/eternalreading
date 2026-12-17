// Teste isolado com PostgreSQL local e contas simuladas. Usa o mesmo PGlite das demais integrações.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { readEditorMigration } from "../scripts/migration-editor-utils.mjs";
const modulePath = process.env.PREMIUM_PGLITE_MODULE;
const { PGlite } = await import(
  modulePath ? pathToFileURL(modulePath).href : "@electric-sql/pglite"
);
const db = new PGlite();
const q = async (sql, p = []) => (await db.query(sql, p)).rows;
const uid = (i) => "00000000-0000-4000-8000-" + String(i).padStart(12, "0"),
  user = (i) => q("select set_config('app.uid',$1,false)", [uid(i)]);
await db.exec(`create schema auth; create schema drizzle;create table drizzle.__drizzle_migrations(hash text,created_at bigint);
create role anon;create role authenticated;create role service_role;create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql as $$ select current_setting('app.uid',true)::uuid $$;
create type public.app_role as enum ('admin','owner');create function public.has_role(uuid,public.app_role) returns boolean language sql as $$ select $1='${uid(4)}'::uuid $$;
create table profiles(id uuid primary key,username text,display_name text,avatar_url text,avatar_path text);
create table notifications(user_id uuid,title text,link text);create table comment_bans(user_id uuid);
create table manga(id uuid primary key,title text,slug text,deleted_at timestamptz,published boolean);
create table chapters(id uuid primary key,manga_id uuid,number numeric,status text,published_at timestamptz,deleted_at timestamptz);
create table chapter_pages(chapter_id uuid);
insert into manga values('${uid(7)}','Reino das Sombras','reino',null,true);
insert into chapters values('${uid(8)}','${uid(7)}',12,'published',now(),null);
insert into chapter_pages select '${uid(8)}' from generate_series(1,9);
`);
for (let i = 1; i <= 4; i++) {
  await q("insert into auth.users values ($1)", [uid(i)]);
  await q("insert into profiles(id,username,display_name) values ($1,$2,$3)", [
    uid(i),
    "leitor" + i,
    ["", "Alice", "Bruno", "Carla", "Davi"][i],
  ]);
}
const { previous, original } = await readEditorMigration("0066_amigos", 66);
for (const r of previous)
  await q("insert into drizzle.__drizzle_migrations values ($1,$2)", [r.hash, r.folderMillis]);
const editor = readFileSync(
  new URL("../drizzle/manual/0066_amigos_editor.sql", import.meta.url),
  "utf8",
);
assert(editor.includes(original));
await db.exec(editor);
const rpc = async (name, args = []) =>
  (
    await q("select " + name + "(" + args.map((_, i) => "$" + (i + 1)).join(",") + ") as v", args)
  )[0].v;
const act = (p, k, d = {}) => rpc("peer_action", [uid(p), k, JSON.stringify(d)]);
await user(1);
await q("set role authenticated");
const inbox = () => rpc("peer_inbox"),
  chat = (p) => rpc("peer_chat", [uid(p)]),
  couple = (p) => rpc("peer_couple", [uid(p)]);
const position = (id, page = 2, ch = 8) => rpc("peer_position", [id, uid(ch), page]);
await assert.rejects(q("select * from peer_messages"));
await assert.rejects(act(1, "request"));
await act(2, "request");
await assert.rejects(act(2, "accept"));
await assert.rejects(act(2, "send", { body: "test" }));
await user(2);
assert.equal((await inbox())[0].state, "received");
await act(1, "accept");
await act(1, "propose");
await assert.rejects(act(1, "couple"));
await user(1);
await act(2, "couple");
await act(2, "visibility", { show: true });
assert.equal(await couple(2), null);
const id = await act(2, "send", { body: "segredo" });
const room = await act(2, "invite", { chapter: uid(8) });
assert((await position(room)).waiting);
await assert.rejects(act(2, "join", { room }));
await user(2);
await act(1, "visibility", { show: true });
assert.equal((await couple(2)).username, "leitor1");
assert.equal((await inbox())[0].unread, 1);
assert.equal((await chat(1))[0].body, "segredo");
await assert.rejects(act(1, "delete", { id }));
await act(1, "read", { id });
assert.equal((await inbox())[0].unread, 0);
await act(1, "report", { id });
await act(1, "join", { room });
await position(room, 4);
await user(3);
assert.equal((await chat(1)).length, 0);
assert.equal(await position(room), null);
await assert.rejects(rpc("peer_moderation"));
await act(1, "request");
await user(1);
await act(3, "accept");
await assert.rejects(act(3, "propose"));
assert.equal((await position(room)).page, 4);
await assert.rejects(position(room, 10));
assert.equal(await position(room, 1, 7), null);
await position(room, null);
await user(2);
assert.equal((await position(room)).page, null);
await user(1);
await act(2, "block");
assert.equal((await chat(2)).length, 0);
assert.equal(await position(room), null);
assert.equal(await couple(2), null);
await user(2);
await assert.rejects(act(1, "request"));
await assert.rejects(act(1, "send", { body: "test" }));
await user(4);
assert.equal((await rpc("peer_moderation"))[0].body, "segredo");
assert.equal((await rpc("peer_moderation", [id])).length, 0);
await user(1);
await act(3, "send", { body: "primeira" });
for (let batch = 0; batch < 2; batch++) {
  await q("reset role");
  await q("update peer_limits set started=now()-interval '2 minutes'");
  await q("set role authenticated");
  for (let i = 0; i < 20; i++) await act(3, "send", { body: String(batch * 20 + i) });
}
const latest = await chat(3);
assert.equal(latest.length, 40);
assert.equal(latest[39].body, "39");
const older = await rpc("peer_chat", [uid(3), latest[0].id]);
assert.equal(older.length, 1);
assert.equal(older[0].body, "primeira");
await act(3, "delete", { id: older[0].id });
assert.equal((await rpc("peer_chat", [uid(3), latest[0].id])).length, 0);
await act(3, "unfriend");
assert.deepEqual(await chat(3), []);
await q("reset role");
assert.equal((await q("select * from notifications where title like '%segredo%'")).length, 0);
await q("set role anon");
await assert.rejects(inbox());
console.log(
  "PASS friendship, consent, couple uniqueness and visibility, chat, report, position, blocking, anonymous and outsider isolation",
);
await db.close();
