import { PGlite } from "@electric-sql/pglite";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { readEditorMigration } from "../scripts/migration-editor-utils.mjs";

const tag = "0120_eternal_live_update";
const { original, expected } = await readEditorMigration(tag, 120);
const editor = await readFile("drizzle/manual/" + tag + "_editor.sql", "utf8");
assert(editor.includes(original.replaceAll("--> statement-breakpoint\n", "")));
const db = new PGlite();
const one = async (sql) => Object.values((await db.query(sql)).rows[0])[0];
const summary = "SELECT admin_live_updates(1798716655542)";
async function report(user, header, reading = false) {
  await db.query(
    "select set_config('test.user_id',$1,false),set_config('request.headers',$2,false)",
    [user, JSON.stringify({ "x-client-info": header })],
  );
  if (reading) await db.query("select reader_signal('active')");
  else assert.equal(await one("select radar_sync_notifications()"), 7);
}
try {
  await db.exec(`
    CREATE ROLE anon; CREATE ROLE authenticated;
    CREATE SCHEMA auth; CREATE SCHEMA drizzle; CREATE SCHEMA radar_private;
    CREATE TABLE drizzle.__drizzle_migrations(hash text,created_at bigint);
    INSERT INTO drizzle.__drizzle_migrations SELECT hash,created_at FROM (VALUES ${expected}) q(tag,hash,created_at);
    CREATE TABLE auth.users(id uuid primary key);
    INSERT INTO auth.users SELECT md5(i::text)::uuid FROM generate_series(1,5) i;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT md5(current_setting('test.user_id'))::uuid $$;
    CREATE FUNCTION has_role(uuid,text) RETURNS boolean LANGUAGE sql AS $$ SELECT current_setting('test.admin')::boolean $$;
    CREATE TABLE reader_signals(person uuid,kind text,PRIMARY KEY(person,kind));
    CREATE FUNCTION reader_signal(k text) RETURNS void LANGUAGE sql SECURITY DEFINER AS $$
      INSERT INTO public.reader_signals VALUES(auth.uid(),k) ON CONFLICT(person,kind) DO UPDATE SET kind=excluded.kind
    $$;
    CREATE FUNCTION radar_private.sync_notifications() RETURNS integer LANGUAGE sql AS $$ SELECT 7 $$;
    GRANT USAGE ON SCHEMA radar_private TO authenticated;
  `);
  await db.exec(editor);
  await db.exec("SET ROLE anon");
  await assert.rejects(db.query(summary), /permission denied/);
  await db.exec("SET ROLE authenticated; SET test.admin='false'");
  await assert.rejects(db.query(summary), /admin only/);
  await assert.rejects(db.query("select * from radar_private.live_builds"), /permission denied/);
  await report("1", "eternal-app/1798716655542", true);
  await report("2", "eternal-web/1798710000000");
  await report("3", "eternal-app/1798710000000", true);
  await report("4", "supabase-js");
  await db.exec("SET request.headers='invalid'");
  assert.equal(await one("select radar_sync_notifications()"), 7);
  await report("5", "eternal-web/1798710000000");
  await db.exec(
    "RESET ROLE;UPDATE radar_private.live_builds SET seen=now()-interval '11 minutes' WHERE reader=md5('5')::uuid",
  );
  const stamp = "SELECT seen::text FROM radar_private.live_builds WHERE reader=md5('1')::uuid";
  const before = await one(stamp);
  await report("1", "eternal-app/1798716655542", true);
  assert.equal(await one(stamp), before);
  await db.exec("SET ROLE authenticated; SET test.admin='true'");
  const counts = await one(summary);
  assert.ok(counts.sampled);
  delete counts.sampled;
  assert.deepEqual(counts, { current: 1, older: 2, unknown: 1, older_app: 1, older_web: 1 });
  await report("2", "eternal-web/1798716655542");
  assert.equal((await one(summary)).older, 1);
  assert.equal((await one(summary)).current, 2);
  console.log("0120 OK");
} finally {
  await db.close();
}
