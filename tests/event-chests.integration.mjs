import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { buildEventChestsEditorSql, editorFile } from "../scripts/export-event-chests-editor.mjs";
import { installProfileEffectsFixture } from "./profile-anime-effects.fixture.mjs";

const modulePath = process.env.PREMIUM_PGLITE_MODULE;
const { PGlite } = await import(
  modulePath ? pathToFileURL(modulePath).href : "@electric-sql/pglite"
);
const db = new PGlite();
const scalar = async (sql, args = []) => Object.values((await db.query(sql, args)).rows[0])[0];
const snapshot = () => scalar("SELECT public.get_event_chest()");
const open = (id) => scalar("SELECT public.open_loot_crate($1)", [id]);
const grantCount = () => scalar("SELECT count(*)::int FROM user_loot_crates WHERE source='event'");
const reader = (n) => "10000000-0000-4000-8000-" + String(n).padStart(12, "0");
const chapter = (n) => "20000000-0000-4000-8000-" + String(n).padStart(12, "0");
const login = async (n = 1) => {
  await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)", [reader(n)]);
  await db.exec("SET ROLE authenticated");
};
const configure = async (sql) => {
  await db.exec("RESET ROLE;" + sql);
  await login();
};
const read = async (n, start = true) => {
  if (start)
    await db.exec(
      `RESET ROLE; INSERT INTO chapter_read_sessions VALUES (auth.uid(),'${chapter(n)}',now()-interval '12 seconds'); SET ROLE authenticated`,
    );
  return scalar("SELECT record_chapter_read_with_rewards($1)", [chapter(n)]);
};

try {
  await installProfileEffectsFixture(db);
  await db.exec(`
    CREATE SCHEMA drizzle;
    CREATE TABLE drizzle.__drizzle_migrations(id serial PRIMARY KEY,hash text,created_at bigint);
    ALTER TABLE cosmetics ADD COLUMN media_type text DEFAULT 'image', ADD COLUMN media_url text, ADD COLUMN media_path text;
    INSERT INTO frame_categories(slug,name) VALUES ('eventos','Eventos');
    CREATE TABLE site_event_themes(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),event_type text,priority int DEFAULT 0,
      starts_at timestamptz,ends_at timestamptz,status text DEFAULT 'draft');
    CREATE TABLE chapter_reads(user_id uuid,chapter_id uuid,manga_id uuid, PRIMARY KEY(user_id,chapter_id));
    CREATE TABLE chapter_read_sessions(user_id uuid,chapter_id uuid,started_at timestamptz);
    CREATE TABLE manga(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),published boolean DEFAULT true,views int DEFAULT 0,deleted_at timestamptz);
    CREATE TABLE chapters(id uuid PRIMARY KEY,manga_id uuid,status text DEFAULT 'published',deleted_at timestamptz);
    CREATE TABLE chapter_pages(chapter_id uuid);
    CREATE TABLE xp_history(user_id uuid,amount int,balance_after int,source text,reason text);
    CREATE TABLE dragon_sequence_days(user_id uuid,read_on date,points_awarded int, PRIMARY KEY(user_id,read_on));
    CREATE TABLE notifications(user_id uuid,title text,body text,link text);
    CREATE TABLE secret_discoveries(user_id uuid,key text,PRIMARY KEY(user_id,key));
    CREATE FUNCTION evaluate_achievements(uuid,text[]) RETURNS void LANGUAGE sql AS $$ SELECT $$;
    ALTER TABLE profiles ADD COLUMN xp int DEFAULT 0;
    INSERT INTO auth.users VALUES ('${reader(1)}'),('${reader(2)}');
    INSERT INTO profiles(id) SELECT id FROM auth.users;
    INSERT INTO manga DEFAULT VALUES;
    INSERT INTO chapters(id,manga_id) SELECT ('20000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,m.id FROM manga m,generate_series(1,30)n;
    INSERT INTO chapter_pages SELECT id FROM chapters;
  `);
  const { sql, previous, target } = await buildEventChestsEditorSql();
  assert.equal(await readFile(editorFile, "utf8"), sql);
  await assert.rejects(db.exec(sql), /Histórico diferente/);
  await db.exec("ROLLBACK");
  for (const m of previous)
    await db.query("INSERT INTO drizzle.__drizzle_migrations(hash,created_at) VALUES($1,$2)", [
      m.hash,
      m.folderMillis,
    ]);
  // Run the actual inventory, validation, opening and purchase functions.
  await db.exec(previous[43].sql.join("\n"));
  await db.exec(
    previous[45].sql.join("\n").split("CREATE OR REPLACE FUNCTION public.owner_activate")[0],
  );
  await db.exec(sql);
  assert.equal(
    await scalar("SELECT count(*)::int FROM drizzle.__drizzle_migrations WHERE hash=$1", [
      target.hash,
    ]),
    1,
  );
  await assert.rejects(db.exec(sql), /já está registrada/);
  await db.exec("ROLLBACK");
  assert.equal(
    await scalar(
      "SELECT count(*)::int FROM loot_crate_types WHERE event_kind IS NOT NULL AND active AND NOT in_shop AND drop_weight=0",
    ),
    13,
  );
  assert.equal(
    await scalar(`SELECT count(DISTINCT r.cosmetic_id)::int FROM loot_crate_rewards r JOIN loot_crate_types t ON t.id=r.crate_type_id JOIN cosmetics c ON c.id=r.cosmetic_id
      WHERE t.event_kind IS NOT NULL AND c.active AND c.availability='event' AND NOT c.in_shop`),
    39,
  );
  await assert.rejects(
    db.exec("UPDATE loot_crate_types SET drop_weight=1 WHERE event_kind='christmas'"),
    /loot_event_only/,
  );
  await db.exec("SET ROLE anon");
  await assert.rejects(snapshot(), /permission denied/);
  await db.exec("RESET ROLE; SET ROLE authenticated");
  await assert.rejects(snapshot(), /login_required/);
  await login();
  await assert.rejects(db.exec("SELECT * FROM event_loot.progress"), /permission denied/);
  await assert.rejects(db.exec("DELETE FROM user_loot_crates"), /permission denied/);
  await configure(`INSERT INTO site_event_themes(event_type,status,priority,starts_at,ends_at) VALUES
    ('halloween','scheduled',100,now()+interval '1 day',NULL),('custom','active',110,NULL,now()),
    ('sakura','draft',120,NULL,NULL),('easter','archived',130,NULL,NULL),
    ('christmas','active',5,NULL,NULL),('summer','scheduled',1,NULL,NULL);`);
  await read(1);
  assert.equal(await snapshot(), null);
  await configure(
    "UPDATE loot_settings SET enabled=true, drop_chance_percent=100, max_daily_drops=1",
  );
  const first = await snapshot();
  assert.equal(first.chapters, 0);
  assert.equal(
    await scalar("SELECT event_kind FROM loot_crate_types WHERE id=$1", [first.crateId]),
    "christmas",
  );
  await assert.rejects(
    scalar("SELECT buy_loot_crate($1,gen_random_uuid())", [first.crateId]),
    /not for sale/,
  );
  assert.equal((await read(2, false)).valid, false);
  assert.equal((await read(2)).chapter_added, true);
  assert.equal(await grantCount(), 1);
  assert.equal((await read(2, false)).chapter_added, false);
  assert.equal((await read(2)).chapter_added, false);
  assert.equal((await snapshot()).chapters, 1);
  const earned = await scalar("SELECT id FROM user_loot_crates WHERE source='event'");
  await login(2);
  assert.equal((await snapshot()).chapters, 0);
  assert.equal(await grantCount(), 0);
  await assert.rejects(open(earned), /crate not owned/);
  await login();
  await configure("UPDATE loot_crate_types SET active=false WHERE event_kind='christmas'");
  await read(3);
  assert.equal(await snapshot(), null);
  await configure("UPDATE loot_crate_types SET active=true WHERE event_kind='christmas'");
  for (let i = 4; i <= 14; i++) await read(i);
  assert.equal((await snapshot()).chapters, 10);
  assert.equal(await grantCount(), 3);
  assert.equal(
    await scalar("SELECT count(*)::int FROM user_loot_crates WHERE source='reading'"),
    1,
  );
  assert.deepEqual(
    await scalar(
      "SELECT json_agg(event_step ORDER BY event_step) FROM user_loot_crates WHERE source='event'",
    ),
    [1, 5, 10],
  );
  await configure("UPDATE site_event_themes SET ends_at=now() WHERE event_type='christmas'");
  assert.notEqual((await snapshot()).eventId, first.eventId);
  assert.equal((await snapshot()).chapters, 0);
  await read(15);
  assert.equal(await grantCount(), 4);
  await configure("DELETE FROM site_event_themes");
  assert.equal(await snapshot(), null);
  await read(16);
  assert.equal(await grantCount(), 4);
  const prize = await open(earned);
  assert.equal(prize.reward_type, "cosmetic");
  assert.equal((await open(earned)).opening_id, prize.opening_id);
  await scalar("SELECT equip_cosmetic($1)", [prize.cosmetic_id]);
  await configure(
    `UPDATE loot_crate_rewards SET active=false WHERE crate_type_id='${first.crateId}' AND cosmetic_id<>'${prize.cosmetic_id}'`,
  );
  const other = await scalar(
    "SELECT id FROM user_loot_crates WHERE source='event' AND event_step=5",
  );
  const dup = await open(other);
  assert.equal(dup.duplicate_converted, true);
  assert.equal(dup.coins_awarded, 100);
  assert.equal((await open(other)).opening_id, dup.opening_id);
  assert.equal(await scalar("SELECT count(*)::int FROM coin_transactions WHERE source='event'"), 1);
  console.log(
    "OK • event chests, eligibility, milestones, regular drops, RLS, event expiry, duplicate handling and equipment",
  );
} finally {
  await db.close();
}
