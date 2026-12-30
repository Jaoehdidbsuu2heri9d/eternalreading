import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { readEditorMigration } from "../scripts/migration-editor-utils.mjs";

const db = new PGlite();
const { previous, original, expected } = await readEditorMigration("0110_eternal_optimize_v2", 110);
const sql = await readFile("drizzle/manual/0110_eternal_optimize_v2_editor.sql", "utf8");
assert(sql.includes(original.replaceAll("--> statement-breakpoint\n", "")));
const one = async (s) => Object.values((await db.query(s)).rows[0])[0];
try {
  await db.exec(`
  CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
  CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid primary key);
  CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT current_setting('test.uid')::uuid $$;
  CREATE SCHEMA drizzle; CREATE TABLE drizzle.__drizzle_migrations(hash text,created_at bigint);
  INSERT INTO drizzle.__drizzle_migrations SELECT hash,created_at FROM (VALUES ${expected}) q(tag,hash,created_at);
  CREATE TABLE profiles(id uuid primary key,username text,display_name text,avatar_path text,avatar_url text,level int,xp int);
  CREATE TABLE manga(id uuid primary key,title text,slug text,cover_url text,published boolean,deleted_at timestamptz);
  CREATE TABLE chapters(id uuid primary key,manga_id uuid,number numeric,published_at timestamptz,status text,deleted_at timestamptz,unique(manga_id,number));
  CREATE TABLE chapter_pages(chapter_id uuid references chapters on delete cascade,page_number int,primary key(chapter_id,page_number));
  CREATE TABLE chapter_reads(user_id uuid, chapter_id uuid, manga_id uuid, read_at timestamptz, primary key(user_id,chapter_id));
  CREATE TABLE reading_history(user_id uuid,manga_id uuid, chapter_id uuid, read_at timestamptz,progress int,primary key(user_id,manga_id));
  CREATE TABLE favorites(user_id uuid,manga_id uuid,created_at timestamptz,primary key(user_id,manga_id));
  CREATE TABLE notifications(user_id uuid,title text,body text,link text);
  CREATE TABLE peer_links(a uuid,b uuid,friends_since timestamptz,thread uuid,block_a boolean,block_b boolean);
  CREATE TABLE user_loot_crates(id uuid,user_id uuid);
  CREATE TABLE loot_openings(crate_id uuid);
  ALTER TABLE chapters ENABLE ROW LEVEL SECURITY;
  CREATE POLICY visible ON chapters FOR SELECT USING(status='published' AND deleted_at is null AND published_at<=now());
  ALTER TABLE chapter_pages ENABLE ROW LEVEL SECURITY;
  CREATE POLICY visible ON chapter_pages FOR SELECT USING(EXISTS(SELECT FROM chapters c WHERE c.id=chapter_id));
  GRANT USAGE ON SCHEMA auth TO authenticated;
  GRANT SELECT ON ALL TABLES IN SCHEMA public TO authenticated;
  `);
  for (const idx of [47, 48, 49, 73]) await db.exec(previous[idx].sql.join("\n"));
  await db.exec(`
  INSERT INTO auth.users SELECT md5('u'||i)::uuid FROM generate_series(1,4) i;
  INSERT INTO profiles SELECT id,id::text,null,null,null,3,200 FROM auth.users;
  INSERT INTO manga SELECT md5('m'||i)::uuid,'Obra '||i,'slug'||i,null,i<>3,null FROM generate_series(1,3) i;
  INSERT INTO chapters SELECT md5('c'||i)::uuid,md5('m'||(1+(i-1)/4))::uuid,i,
    now()+CASE WHEN i=4 THEN interval '1 hour' ELSE -i*interval '1 day' END,
    CASE WHEN i=7 THEN 'draft' ELSE 'published' END,null FROM generate_series(1,12) i;
  INSERT INTO chapter_pages SELECT id,n FROM chapters CROSS JOIN generate_series(1,2) n WHERE number<>3;
  INSERT INTO favorites SELECT md5('u1')::uuid,id,now()-interval '20 days' FROM manga;
  INSERT INTO chapter_reads SELECT md5('u1')::uuid,id,manga_id,now() FROM chapters WHERE number IN (1,6);
  INSERT INTO reading_history SELECT user_id,manga_id,chapter_id,read_at,75 FROM chapter_reads;
  INSERT INTO library_entries(user_id,manga_id,rating) VALUES (md5('u1')::uuid,md5('m1')::uuid,4);
  INSERT INTO peer_links VALUES(md5('u1')::uuid,md5('u2')::uuid,now()-interval '1 day',gen_random_uuid(),false,false);
  INSERT INTO home_sharing VALUES(md5('u1')::uuid,now()-interval '1 day');
  `);
  const snapshot = async (uid) => {
    await db.exec("reset role;set test.uid='" + uid + "';set role authenticated");
    const library = await one("select library_snapshot()");
    library.works.sort((a, b) => a.manga_id.localeCompare(b.manga_id));
    return [
      library,
      await one("select home_overview()"),
      await one("select radar_snapshot(current_date)"),
      await one("select radar_snapshot(current_date,null,true,true)"),
      await one("select jsonb_agg(t) from reading_leaderboard() t"),
    ];
  };
  const uid = await one("select md5('u1')::uuid"),
    peer = await one("select md5('u2')::uuid");
  const before = await snapshot(uid),
    other = await snapshot(peer);
  await db.exec("reset role");
  await db.exec(sql);
  assert.deepEqual(await snapshot(uid), before);
  assert.deepEqual(await snapshot(peer), other);
  assert.equal(other[0].works.length, 0);
  assert.equal(other[1].friends.length, 1);
  await assert.rejects(
    db.exec("update radar_private.page_counts set pages=0"),
    /permission denied/,
  );
  assert.equal(
    await one(
      "select count(*)::int from radar_private.page_counts where chapter_id=md5('c7')::uuid",
    ),
    0,
  );
  await snapshot(uid);
  assert.equal(await one("select radar_sync_notifications()"), 2);
  assert.equal(await one("select radar_sync_notifications()"), 0);
  await db.exec("reset role");
  // A late upsert must neither undo a checkpoint nor block intentional rereads.
  await db.exec(`insert into reading_history select user_id,manga_id,chapter_id,read_at-interval '2 minutes',1
      from reading_history on conflict(user_id,manga_id) do update set read_at=excluded.read_at,progress=excluded.progress`);
  assert.equal(await one("select sum(progress)::int from reading_history"), 150);
  await db.exec("begin;update reading_history set progress=2,read_at=clock_timestamp()");
  assert.equal(await one("select sum(progress)::int from reading_history"), 4);
  await db.exec("rollback");
  const check = async () =>
    assert.equal(
      await one(`select count(*)::int from (
    select chapter_id,count(*) n from chapter_pages group by 1) s full join radar_private.page_counts pc using(chapter_id)
    where s.n is distinct from pc.pages`),
      0,
    );
  await check();
  for (const operation of [
    "insert into chapter_pages select md5('c3')::uuid,n from generate_series(1,100) n",
    "update chapter_pages set chapter_id=md5('c2')::uuid where page_number>2",
    "delete from chapter_pages where chapter_id=md5('c3')::uuid",
    "delete from chapters where number=2",
    "begin;delete from chapter_pages;rollback",
    "truncate chapter_pages",
  ]) {
    await db.exec(operation);
    await check();
  }
  assert.equal(await one("select count(*)::int from chapter_reads"), 2);
  assert.equal(await one("select sum(progress)::int from reading_history"), 150);
  console.log("Optimize V2 OK");
} finally {
  await db.close();
}
