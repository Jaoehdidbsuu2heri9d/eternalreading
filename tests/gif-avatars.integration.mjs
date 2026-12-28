import { PGlite } from "@electric-sql/pglite";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { readEditorMigration } from "../scripts/migration-editor-utils.mjs";

const tag = "0094_gif_avatars";
const { previous, target, original } = await readEditorMigration(tag, 94);
const editor = await readFile(
  new URL("../drizzle/manual/" + tag + "_editor.sql", import.meta.url),
  "utf8",
);
assert(editor.includes(original.replaceAll("--> statement-breakpoint\n", "")));
const db = new PGlite();
const id = "20000000-0000-4000-8000-000000000001";
try {
  await db.exec(`
    create role anon; create role authenticated; create schema auth; create schema storage;
    create schema drizzle; create table drizzle.__drizzle_migrations(hash text,created_at bigint);
    create function auth.uid() returns uuid language sql as $$ select '${id}'::uuid $$;
    create function storage.foldername(text) returns text[] language sql as $$ select string_to_array($1,'/') $$;
    create function storage.extension(text) returns text language sql as $$ select split_part($1,'.',-1) $$;
    create table profiles(id uuid primary key, plan text, avatar_path text);
    insert into profiles values(auth.uid(),'free',null);
    create table storage.buckets(id text, allowed_mime_types text[]);
    insert into storage.buckets values ('avatars',array['image/png']);
    create table storage.objects(bucket_id text, name text, metadata jsonb);
    alter table storage.objects enable row level security;
    create policy "avatars insert own" on storage.objects for insert to authenticated with check(false);
    create policy "avatars update own" on storage.objects for update to authenticated using(true);
    create policy "avatars read" on storage.objects for select to authenticated using(true);
    grant usage on schema auth,storage to authenticated;
    grant select,insert,update on storage.objects to authenticated;
    grant select,update(avatar_path) on profiles to authenticated;
  `);
  for (const m of previous)
    await db.query("insert into drizzle.__drizzle_migrations values ($1,$2)", [m.hash,m.folderMillis]);
  await db.exec(editor);
  assert.equal((await db.query("select hash from drizzle.__drizzle_migrations order by created_at desc limit 1")).rows[0].hash, target.hash);
  const send = (name, type, size = 5000) => db.query(
    "insert into storage.objects values ('avatars',$1,$2)", [name, { mimetype: type, size }]);
  const equip = (name) => db.query("update profiles set avatar_path=$1", [name]);
  const path = id + "/123.gif";
  await db.exec("set role authenticated");
  await send(id + "/1.png", "image/png");
  await equip(id + "/1.png");
  await assert.rejects(send(path, "image/gif"), /row-level security/);
  await assert.rejects(send(path + ".png", "image/gif"), /row-level security/);
  await assert.rejects(db.query("update storage.objects set name=$1", [path]), /row-level security/);
  await assert.rejects(equip(path), /plan required/);
  await db.exec("reset role; update profiles set plan='eternal'; set role authenticated");
  await assert.rejects(send("other/123.gif", "image/gif"), /row-level security/);
  await assert.rejects(send(path, "image/gif", 2097153), /row-level security/);
  await send(path, "image/gif");
  await assert.rejects(equip(path), /missing preview/);
  await send(path + ".png", "image/png");
  await equip(path);
  await db.exec("reset role; update profiles set plan='eternal_sunshine';");
  const photo = async () => (await db.query("select avatar_path from profiles")).rows[0].avatar_path;
  assert.equal(await photo(), path);
  await db.exec("update profiles set plan='free'; set role authenticated");
  assert.equal(await photo(), path + ".png");
  await assert.rejects(equip(path), /plan required/);
  await equip(null);
  assert.equal(await photo(), null);
  console.log("GIF avatar policies, provisioning, editor and downgrade OK");
} finally {
  await db.close();
}
