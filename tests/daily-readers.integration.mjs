import { PGlite } from "@electric-sql/pglite";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { readEditorMigration } from "../scripts/migration-editor-utils.mjs";

const tag = "0093_daily_reading_leaders";
const { previous, target, original } = await readEditorMigration(tag, 93);
const editor = await readFile(
  new URL("../drizzle/manual/" + tag + "_editor.sql", import.meta.url),
  "utf8",
);
assert(editor.includes(original.replaceAll("--> statement-breakpoint\n", "")));
const db = new PGlite();
try {
  await db.exec(`
    create role anon; create role authenticated; create schema auth;
    create function auth.uid() returns uuid language sql as $$ select current_setting('test.uid',true)::uuid $$;
    create schema drizzle; create table drizzle.__drizzle_migrations(hash text,created_at bigint);
    create table profiles(id uuid primary key,username text,display_name text,avatar_path text,avatar_url text);
    create table chapter_reads(user_id uuid, chapter_id uuid, read_on date);
    create table cosmetics(id uuid, kind text, active boolean, slug text, preview text, animation text,
      frame_category text, rarity text, effect jsonb, media_path text, media_type text, media_url text);
    create table user_cosmetics(user_id uuid,cosmetic_id uuid,equipped boolean,frame_tuning jsonb);
    create function equipped_frame_stage(uuid) returns integer language sql as $$ select 2 $$;
    insert into profiles(id,username) select md5(i::text)::uuid, 'u'||i from generate_series(1,12) i;
    insert into chapter_reads select md5(i::text)::uuid,md5(j::text)::uuid,(now() at time zone 'America/Sao_Paulo')::date
      from generate_series(1,12) i,generate_series(1,i) j;
    insert into chapter_reads select * from chapter_reads;
    insert into chapter_reads select md5('1')::uuid, gen_random_uuid(),(now() at time zone 'America/Sao_Paulo')::date-1
      from generate_series(1,100);
    insert into cosmetics(id,kind,active,slug) values(md5('a')::uuid,'frame',true,'supreme-umbra-frame');
    insert into user_cosmetics select id,md5('a')::uuid,username='u12',null from profiles;
  `);
  for (const m of previous)
    await db.query("insert into drizzle.__drizzle_migrations values ($1,$2)", [
      m.hash,
      m.folderMillis,
    ]);
  await db.exec(editor);
  assert.equal(
    (
      await db.query(
        "select hash from drizzle.__drizzle_migrations order by created_at desc limit 1",
      )
    ).rows[0].hash,
    target.hash,
  );
  const load = async () => (await db.query("select * from public.daily_reading_leaders()")).rows;
  await db.exec("set role anon");
  await assert.rejects(load(), /permission denied/);
  await db.exec("set role authenticated");
  assert.deepEqual(await load(), []);
  await db.exec("set test.uid='00000000-0000-4000-8000-000000000001'");
  const rows = await load();
  assert.deepEqual(
    rows.map((r) => Number(r.chapters_read)),
    [12, 11, 10, 9, 8, 7, 6, 5, 4, 3],
  );
  assert.equal(rows[0].frame.slug, "supreme-umbra-frame");
  assert.equal(rows[0].frame.stage, 2);
  assert.equal(rows[1].frame, null);
  console.log("Daily readers OK");
} finally {
  await db.close();
}
