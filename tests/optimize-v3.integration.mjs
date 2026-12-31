import { PGlite } from "@electric-sql/pglite";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { readEditorMigration } from "../scripts/migration-editor-utils.mjs";

const tag = "0119_eternal_optimize_v3";
const { original, expected } = await readEditorMigration(tag, 119);
const editor = await readFile("drizzle/manual/" + tag + "_editor.sql", "utf8");
assert(editor.includes(original.replaceAll("--> statement-breakpoint\n", "")));
const db = new PGlite();
const one = async (sql) => Object.values((await db.query(sql)).rows[0])[0];
try {
  await db.exec(`
    CREATE ROLE anon; CREATE ROLE authenticated;
    CREATE SCHEMA auth; CREATE SCHEMA drizzle;
    CREATE TABLE drizzle.__drizzle_migrations(hash text,created_at bigint);
    INSERT INTO drizzle.__drizzle_migrations SELECT hash,created_at FROM (VALUES ${expected}) q(tag,hash,created_at);
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT md5('user')::uuid $$;
    CREATE FUNCTION has_role(uuid,text) RETURNS boolean LANGUAGE sql AS $$ SELECT current_setting('test.admin')::boolean $$;
    CREATE TABLE manga(id uuid primary key,deleted_at timestamptz,updated_at timestamptz);
    CREATE TABLE chapters(id uuid primary key,manga_id uuid,status text,deleted_at timestamptz,published_at date);
    CREATE TABLE chapter_pages(chapter_id uuid, image_url text);
    CREATE TABLE reading_history(progress int);
    INSERT INTO reading_history VALUES(77);
    INSERT INTO manga(id) VALUES(md5('work')::uuid);
    INSERT INTO chapters VALUES(md5('chapter')::uuid,md5('work')::uuid,'draft',null,'2030-01-01');
    CREATE FUNCTION admin_set_chapter_pages(uuid,text[]) RETURNS void LANGUAGE sql SECURITY DEFINER
      AS $$ INSERT INTO public.chapter_pages SELECT $1,unnest($2) $$;
    GRANT USAGE ON SCHEMA auth TO authenticated;
    GRANT SELECT, UPDATE ON chapters,manga TO authenticated;
    GRANT SELECT ON chapter_pages,reading_history TO authenticated;
  `);
  await db.exec(editor);
  const publish = "SELECT admin_publish_draft(md5('work')::uuid,md5('chapter')::uuid,ARRAY['a','b'])";
  await db.exec("SET ROLE authenticated; SET test.admin='false'");
  await assert.rejects(db.query(publish), /admin only/);
  await assert.rejects(db.query("SELECT admin_database_health()"), /admin only/);
  await db.exec("SET test.admin='true'");
  assert((await one("SELECT admin_database_health()")).capacity > 0);
  await assert.rejects(db.query(publish.replace("'a','b'", "''")), /missing pages/);
  await db.exec("RESET ROLE; REVOKE UPDATE ON manga FROM authenticated; SET ROLE authenticated");
  await assert.rejects(db.query(publish), /permission denied/);
  assert.equal(await one("SELECT count(*)::int FROM chapter_pages"), 0);
  assert.equal(await one("SELECT status FROM chapters"), "draft");
  await db.exec("RESET ROLE; GRANT UPDATE ON manga TO authenticated; SET ROLE authenticated");
  await db.query(publish);
  await assert.rejects(db.query(publish), /draft unavailable/);
  assert.equal(await one("SELECT status FROM chapters"), "published");
  assert.equal(await one("SELECT published_at::text FROM chapters"), "2030-01-01");
  assert.equal(await one("SELECT count(*)::int FROM chapter_pages"), 2);
  assert.equal(await one("SELECT progress FROM reading_history"), 77);
  console.log("0119 OK");
} finally {
  await db.close();
}
