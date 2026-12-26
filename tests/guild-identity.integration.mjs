import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
import assert from "node:assert/strict";
import { readEditorMigration } from "../scripts/migration-editor-utils.mjs";
const db = new PGlite(),
  exec = async (sql) => {
    try {
      return await db.exec(sql);
    } catch (e) {
      console.log(e.message, e.where, sql.slice(Math.max(0, +e.position - 60), +e.position + 80));
      process.exit(1);
    }
  };
const q = async (sql, p = []) => (await db.query(sql, p)).rows;
const m = (n) =>
  fs.readFileSync(
    "drizzle/migrations/" + fs.readdirSync("drizzle/migrations").find((i) => i.startsWith(n + "_")),
    "utf8",
  );
const uid = (i) => "00000000-0000-4000-8000-" + String(i).padStart(12, "0"),
  user = (i) => q("select set_config('app.uid',$1,false)", [uid(i)]);
await exec(`create schema auth; create schema drizzle;create table drizzle.__drizzle_migrations(hash text,created_at bigint);
create role anon;create role authenticated;create role service_role;create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql as $$ select current_setting('app.uid',true)::uuid $$;
create type public.app_role as enum ('admin','owner');create function public.has_role(uuid,public.app_role) returns boolean language sql as $$ select false $$;
create table profiles(id uuid primary key,username text,level int,display_name text,avatar_url text,avatar_path text);
create table comment_bans(user_id uuid); create table chapter_reads(user_id uuid,chapter_id uuid default gen_random_uuid(),manga_id uuid default gen_random_uuid(),read_on date default current_date,read_at timestamptz default now());
create table dragon_sequence_days(user_id uuid,read_on date,created_at timestamptz);
create table cosmetics(id uuid primary key default gen_random_uuid(),slug text unique,name text,description text,kind text,rarity text,preview text,animation text,required_level integer,required_plan text,active boolean, coin_price integer,availability text,sort integer,in_shop boolean,sold int,effect jsonb,frame_category text,featured boolean,released_at timestamptz,after_event text,exclusive_tag text,keep_after_plan boolean);
create table user_cosmetics(user_id uuid,cosmetic_id uuid,equipped boolean,source text, primary key(user_id,cosmetic_id));`);
for (let i = 1; i <= 20; i++) {
  await q("insert into auth.users values ($1)", [uid(i)]);
  await q("insert into profiles(id,username) values ($1,$2)", [uid(i), "reader" + i]);
}
await user(1);
for (const n of ["0032", "0033", "0034"]) {
  const src = m(n);
  await exec(
    src
      .slice(src.indexOf("-- CREATE TABLE"))
      .replace(/^-- (?!atividades |existente, |RPC para |[a-zà-ú])/gm, "")
      .replace(/^(?!\s*--)(?=[A-ZÀ-Ú][a-zà-ú]* [a-zà-ú]+).*/gm, "-- $&"),
  );
}
await exec(m("0040"));
const { previous } = await readEditorMigration("0065_guildas", 65);
for (const row of previous)
  await q("insert into drizzle.__drizzle_migrations values ($1,$2)", [row.hash, row.folderMillis]);
const join = (slug = "guild-abyss") => q("select choose_faction($1)", [slug]);
const act = (a, d = {}, s = "guild-abyss") =>
  q("select guild_action($1,$2,$3)", [a, s, JSON.stringify(d)]);
const center = async () => (await q("select guild_center() c"))[0].c;
const read = () => q("insert into chapter_reads(user_id) values(auth.uid())");
await join("ordem-lunar");
await read();
await exec(fs.readFileSync("drizzle/manual/0065_guildas_editor.sql", "utf8"));
assert.equal((await center()).members[0].points, 10);
await act("leave", {}, "ordem-lunar");
const data = {
  name: "Abismo",
  tag: "ABYSS",
  mode: "request",
  text: "Nossos mundos",
  emblem: "raven",
  color: "#FBBF24",
};
const { expected, original } = await readEditorMigration("0083_guild_identity", 83);
await exec(
  "truncate drizzle.__drizzle_migrations;insert into drizzle.__drizzle_migrations select hash,created_at from (values " +
    expected +
    ") q(tag,hash,created_at)",
);
const editor = fs.readFileSync("drizzle/manual/0083_guild_identity_editor.sql", "utf8");
assert.ok(editor.includes(original));
await exec(editor);
const style = {
  icon: "gem",
  shape: "circle",
  secondary: "#3322ff",
  font: "royal",
  finish: "ink",
  pattern: "stars",
};
const save = (action, extra = {}) =>
  q("select guild_design($1,$2,$3)", [
    action,
    action === "create" ? "" : "guild-abyss",
    JSON.stringify({ ...data, mode: "open", ...style, motto: "Sempre juntos", ...extra }),
  ]);
await assert.rejects(save("create", { tag: "ADMIN" }), /reservadas/);
await save("create");
const badge = async () => (await q("select * from guild_badges($1)", [[uid(1)]]))[0];
assert.deepEqual((await badge()).guild_style, style);
assert.equal((await badge()).tag, "ABYSS");
await assert.rejects(save("edit", { secondary: "url(test)" }), /brasão/);
await assert.rejects(save("edit", { motto: "x".repeat(71) }), /brasão/);
await save("edit", { icon: "paw", tag: "TEST" });
assert.equal((await badge()).guild_style.icon, "paw");
assert.equal((await badge()).tag, "ABYSS");
await user(2);
await join();
await assert.rejects(save("edit"));
assert.equal((await badge()).guild_style.icon, "paw");
assert.equal(
  (await q("select motto from factions where slug='guild-abyss'"))[0].motto,
  "Sempre juntos",
);
await db.close();
console.log("Guild identity OK");
