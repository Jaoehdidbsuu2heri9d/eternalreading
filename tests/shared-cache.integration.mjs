import { PGlite } from "@electric-sql/pglite";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { readEditorMigration } from "../scripts/migration-editor-utils.mjs";

const tag = "0121_shared_read_cache";
const { expected, original, target } = await readEditorMigration(tag, 121);
const sql = await readFile("drizzle/manual/" + tag + "_editor.sql", "utf8");
assert(sql.includes(original.replaceAll("--> statement-breakpoint\n", "")));
const db = new PGlite();
const versions = async () =>
  (await db.query("select public.shared_read_versions() as tags")).rows[0].tags;
try {
  await db.exec(`
    create role authenticated;create role anon;create schema auth;create schema radar_private;create schema drizzle;
    create table drizzle.__drizzle_migrations(hash text,created_at bigint);
    insert into drizzle.__drizzle_migrations select hash,created_at from (values ${expected}) q(tag,hash,created_at);
    create function auth.uid() returns uuid language sql as $$ select md5('cache-test')::uuid $$;
    create function has_role(uuid,text) returns boolean language sql as $$ select current_setting('test.admin')::boolean $$;
    create table manga(published boolean,deleted_at text,slug text,title text,alt_title text,synopsis text,author text,artist text,cover_url text,banner_url text,status text,type text,age_rating text,featured boolean,scan_id text,views int);
    create table chapters(manga_id text,status text,deleted_at text,published_at text,number int,title text);
    create table chapter_pages(chapter_id text);
    create table cosmetics(active boolean,in_shop boolean,collection_slug text,media_url text,media_path text,effect text,animation text,preview text,rarity text,slug text,sold int);
    create table profiles(username text, display_name text,avatar_path text,avatar_url text,xp int);
    create table genres(id int);create table manga_genres(id int);create table scans(id int);
    create table site_event_themes(id int);create table cosmetic_collections(id int);
    create table factions(id int);create table faction_seasons(id int);
    insert into profiles(xp) values(1);insert into cosmetics(sold) values(0);
    set test.admin = 'false';
  `);
  await db.exec(sql);
  assert.equal(
    (
      await db.query(
        "select hash from drizzle.__drizzle_migrations order by created_at desc limit 1",
      )
    ).rows[0].hash,
    target.hash,
  );
  await db.exec("set role anon");
  await assert.rejects(versions, /permission denied/);
  await db.exec("set role authenticated");
  await assert.rejects(() => db.exec("select admin_expire_reads('rank')"), /admin only/);
  await assert.rejects(
    () => db.exec("select * from radar_private.read_revisions"),
    /permission denied/,
  );
  const start = await versions();
  await db.exec("reset role");
  await db.exec("begin;insert into chapters(status) values('published');rollback");
  assert.deepEqual(await versions(), start);
  async function changed(query, keys) {
    const prior = await versions();
    await db.exec(query);
    const after = await versions();
    assert.deepEqual(
      Object.keys(prior)
        .filter((k) => prior[k] !== after[k])
        .sort(),
      keys.sort(),
      query,
    );
  }
  await changed("insert into chapters(status) values('draft');delete from chapters", []);
  await changed(
    "delete from chapter_pages where false; update profiles set username='none' where false",
    [],
  );
  const publication = ["catalog", "readable", "latest", "chapters"];
  await changed("insert into manga(slug) values('work')", publication);
  await changed("update manga set title='title'", publication);
  await changed(
    "update manga set views=1; update profiles set xp=2; update cosmetics set sold=1",
    [],
  );
  await changed("insert into chapters(status) values('published')", publication);
  await changed("update chapters set deleted_at='now'", publication);
  await changed("delete from chapters", publication);
  await changed("delete from manga", publication);
  await changed("insert into site_event_themes values(12)", ["shop", "rank", "guilds"]);
  await changed("insert into cosmetic_collections values(2)", ["shop"]);
  await changed("update cosmetics set active=false", ["shop", "rank"]);
  await changed("insert into scans values(1)", ["scans", "catalog", "latest"]);
  await changed("insert into chapter_pages select i::text from generate_series(1,500) i", [
    "readable",
  ]);
  await changed(
    "set test.admin='true';set role authenticated;select admin_expire_reads('latest')",
    ["latest"],
  );
  await assert.rejects(() => db.exec("select admin_expire_reads('*')"), /invalid scope/);
  console.log("OK 0121, roles, selective invalidation, rollback and counters");
} finally {
  await db.close();
}
