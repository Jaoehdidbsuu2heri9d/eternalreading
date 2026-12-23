import { PGlite } from "@electric-sql/pglite";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { readEditorMigration } from "../scripts/migration-editor-utils.mjs";
const db = new PGlite();
const a = "00000000-0000-0000-0000-000000000001",
  b = "00000000-0000-0000-0000-000000000002";
const { previous, target } = await readEditorMigration("0073_home_v3", 73);
const sql = await readFile("drizzle/manual/0073_home_v3_editor.sql", "utf8");
try {
  await db.exec(`
CREATE ROLE anon;CREATE ROLE authenticated; CREATE ROLE service_role;
CREATE SCHEMA auth;CREATE TABLE auth.users(id uuid primary key);INSERT INTO auth.users VALUES ('${a}'),('${b}');
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT current_setting('test.uid')::uuid $$;
CREATE SCHEMA drizzle;CREATE TABLE drizzle.__drizzle_migrations(hash text,created_at bigint);
CREATE TYPE app_role AS ENUM ('admin','owner');
CREATE FUNCTION public.has_role(uuid,app_role) RETURNS boolean LANGUAGE sql AS $$ SELECT false $$;
CREATE TABLE profile_presence(user_id uuid,styles text[],palette text,melody text,favorite uuid,spotlight text);
CREATE POLICY presence_read ON profile_presence FOR SELECT USING(true);
CREATE TABLE profiles(id uuid,username text);INSERT INTO profiles VALUES ('${b}','amigo');
CREATE TABLE peer_links(a uuid,b uuid,friends_since timestamptz,thread uuid,block_a boolean,block_b boolean);
INSERT INTO peer_links VALUES ('${a}','${b}',now()-interval '5 days','${a}',false,false);
CREATE TABLE chapter_reads(user_id uuid,chapter_id uuid,read_at timestamptz,manga_id uuid);
CREATE TABLE manga(id uuid primary key,published boolean,deleted_at timestamptz);
CREATE TABLE chapters(id uuid,manga_id uuid,number numeric,published_at timestamptz,deleted_at timestamptz,status text);
CREATE TABLE chapter_pages(chapter_id uuid);
CREATE TABLE reading_history(user_id uuid,manga_id uuid,chapter_id uuid,read_at timestamptz);
CREATE TABLE library_entries(manga_id uuid,rating int);
CREATE TABLE user_loot_crates(id uuid,user_id uuid);
CREATE TABLE loot_openings(crate_id uuid);
INSERT INTO manga VALUES('${a}',true,null);
INSERT INTO chapters VALUES('${a}','${a}',1,now()-interval '3 days',null,'published'),('${b}','${a}',4,now()+interval '2 days',null,'published');
INSERT INTO chapter_pages VALUES('${a}'),('${b}');
INSERT INTO chapter_reads VALUES('${b}','${a}',now()-interval '1 hour');
SET test.uid='${a}';
INSERT INTO drizzle.__drizzle_migrations VALUES ${previous
    .slice(0, 72)
    .map((m) => "('" + m.hash + "'," + m.folderMillis + ")")
    .join(",")};
`);
  if (process.argv.includes("--from-72")) {
    const prior = previous[72];
    await db.exec(prior.sql.join("\n"));
    await db.query("INSERT INTO drizzle.__drizzle_migrations VALUES ($1,$2)", [
      prior.hash,
      prior.folderMillis,
    ]);
  }
  await db.exec(sql);
  const get = async () => (await db.query("SELECT home_overview() AS value")).rows[0].value;
  assert.equal((await get()).works[a].total, 1);
  assert.equal((await get()).works[a].gain, 1);
  assert.equal((await get()).friends.length, 0);
  await db.exec(`SET test.uid='${b}';SELECT home_share(true);SET test.uid='${a}'`);
  assert.equal((await get()).friends.length, 0);
  await db.exec(`INSERT INTO chapter_reads VALUES('${b}','${a}',now()); SET ROLE authenticated;`);
  assert.equal((await get()).friends[0].username, "amigo");
  await db.exec("RESET ROLE;UPDATE peer_links SET block_a=true");
  assert.equal((await get()).friends.length, 0);
  assert.equal(
    (
      await db.query(
        "SELECT hash FROM drizzle.__drizzle_migrations ORDER BY created_at DESC LIMIT 1",
      )
    ).rows[0].hash,
    target.hash,
  );
  console.log("OK Home V3, privacy, growth, publication");
} catch (e) {
  console.error(e.message, e.detail, e.position);
  process.exitCode = 1;
} finally {
  await db.close();
}
