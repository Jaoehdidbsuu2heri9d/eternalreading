import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { readEditorMigration } from "../scripts/migration-editor-utils.mjs";

export async function verifyEra(db, a, b, c, login) {
  const { original } = await readEditorMigration("0098_fim_da_era", 98);
  const sql = await readFile("drizzle/manual/0098_fim_da_era_editor.sql", "utf8");
  assert(sql.includes(original.replaceAll("--> statement-breakpoint\n", "")));
  await db.exec(`reset role;
 set era.clock='2026-12-29 18:00Z';
 create function public.era_clock() returns timestamptz language sql stable as $$ select current_setting('era.clock')::timestamptz $$;
 alter table auth.users add created_at timestamptz default '2026-12-01';
 update auth.users set created_at='2026-12-31 04:00+00' where id='${c}';
 alter table public.profiles add xp integer default 100,add level integer default 100;
 insert into profiles(id,username) values ('${b}','Vento'),('${c}','Aurora');
 alter table public.chapter_reads add column if not exists manga_id uuid default '${a}',add read_at timestamptz default '2026-12-29 14:00Z';
 update public.chapter_reads set manga_id='${a}',read_on='2026-12-29';
 alter table public.manga add title text default 'Céu',add views int default 20, add status text default 'completed',add age_rating text,add cover_url text;
 alter table public.chapters add manga_id uuid,add number numeric;
 create table public.favorites(user_id uuid,manga_id uuid,created_at timestamptz default public.era_clock());
 create table public.manga_genres(manga_id uuid,genre_id uuid);
 insert into manga_genres values('${a}','${c}');
 create table public.comments(id uuid primary key default gen_random_uuid(),user_id uuid,body text,manga_id uuid,chapter_id uuid,parent_id uuid,hidden boolean default false,is_spoiler boolean,created_at timestamptz default public.era_clock());
 create table public.comment_bans(user_id uuid);
 insert into comments(id,user_id,body,manga_id) values('${b}','${a}','Teste','${a}');
 grant select,insert on public.comments to authenticated;
 grant usage on schema auth to authenticated;
 create table public.peer_links(a uuid,b uuid,thread uuid,block_a boolean default false,block_b boolean default false);
 insert into peer_links(a,b,thread) values('${a}','${b}','${a}');
 create table public.cosmetic_collections(slug text,name text,description text,category text,accent text,secondary text,active boolean,sort int,required_slots text[]);
 create table public.cosmetics(id uuid primary key default gen_random_uuid(),slug text unique,collection_slug text,name text,description text,kind text,rarity text,preview text,animation text,frame_category text,coin_price int,effect jsonb,sort int,exclusive_tag text,required_level int,required_plan text,active boolean,in_shop boolean,availability text,after_event text,keep_after_plan boolean);
 create table public.user_cosmetics(user_id uuid,cosmetic_id uuid,equipped boolean,source text,edition_no int,primary key(user_id,cosmetic_id));
 `);
  await db.exec(sql.replaceAll("now()", "public.era_clock()"));
  const pause = await readEditorMigration("0109_adiamento_alvorecer", 109);
  await db.exec(pause.original.replaceAll("now()", "public.era_clock()"));
  const run = async (op, args = {}) =>
    (await db.query("select public.era_hub($1,$2) result", [op, args])).rows[0].result;
  await login(a);
  await run("prestige");
  await run("prestige");
  assert.equal((await run("legacy")).owned, 1);
  for (const type of ["today", "live", "love", "growth", "gems", "finish", "talk", "taste"])
    assert(Array.isArray((await run("trends", { type })).items));
  await run("sharing", { enabled: true });
  await run("shelf", { work: a, shelf: "Favoritas", enabled: true });
  await run("shelf", { work: a, shelf: "Clube", enabled: true });
  await login(b);
  assert.equal((await run("social", { peer: a })).compatible, false);
  assert.equal((await run("sharing", { enabled: true, peer: a })).compatible, true);
  assert.equal((await run("social")).clubs[0].members, 1);
  await assert.rejects(run("health"));
  await assert.rejects(run("review"));
  await run("signal", { kind: "gpu", platform: "Android", screen: "RPG", browser: "Chrome" });
  await run("react", { id: b, emote: "fogo" });
  assert.equal((await run("reactions", { ids: [b] }))[b].counts.fogo, 1);
  const id = (
    await db.query("select era_reply($1) id", [
      {
        manga_id: a,
        body: "Imagem",
        parent_id: b,
        mime: "image/gif",
        file: "R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==",
      },
    ])
  ).rows[0].id;
  await assert.rejects(run("image", { id }));
  await login(a);
  assert.equal((await run("review"))[0].id, id);
  await run("review", { id, approve: true });
  assert.equal((await run("health"))[0].affected, 1);
  await login(b);
  assert.match(await run("image", { id }), /^data:image\/gif/);
  await db.exec("reset role; update peer_links set block_a=true,thread=null");
  await login(b);
  await assert.rejects(run("social", { peer: a }));
  assert.equal((await run("social")).feed.length, 0);
  await assert.rejects(run("claim", { code: "final" }));
  await db.exec("reset role");
  await assert.rejects(
    db.exec("update anomaly.schedule set appointment='2026-12-30 14:00Z'"),
    /reservada/,
  );
  await db.exec("set era.clock='2026-12-30 03:00Z'");
  await login(a);
  const live = await run("legacy");
  assert(live.paused && live.finalToday && !live.finalEnded && live.boss.hp > 0);
  await db.exec("reset role");
  const e = (await db.query("select * from anomaly.current_event()")).rows[0];
  assert.equal(e.finale, true);
  assert.equal(e.boss, "O Devorador de Eras");
  for (let i = 1; i <= 5; i++) {
    await db.query("update anomaly.events set hp=$1 where finale", [
      i === 5 ? 1 : Math.ceil((e.maximum * (6 - i)) / 5),
    ]);
    const hit = (await db.query("select anomaly.strike($1) hit", [a])).rows[0].hit;
    assert.equal(hit.phase, i);
  }
  await login(a);
  assert.equal((await run("legacy")).archive, null);
  await db.exec("reset role;set era.clock='2026-12-31 03:00Z'");
  await login(a);
  const paused = await run("legacy");
  assert(paused.paused && paused.finalEnded && !paused.finalToday && paused.boss.won);
  assert.equal(paused.boss.hits, 5);
  assert.equal(paused.archive, null);
  assert.deepEqual(paused.wall, []);
  await assert.rejects(run("claim", { code: "final" }), /Fora da semana/);
  await assert.rejects(run("claim", { code: "victory" }), /Fora da semana/);
  const schedule = await readEditorMigration("0111_primeiro_alvorecer", 111);
  await db.exec("reset role");
  await db.exec(schedule.original);
  await db.exec("set era.clock='2027-01-04 02:59:59Z'");
  await login(a);
  const waiting = await run("legacy");
  assert(!waiting.paused && waiting.day === 0 && waiting.boss.hits === 5);
  assert.deepEqual(waiting.wall, []);
  await assert.rejects(run("claim", { code: "final" }), /Fora da semana/);
  await db.exec("set era.clock='2027-01-04 03:00Z'");
  await login(a);
  const opening = await run("legacy");
  assert.equal(opening.day, 1);
  assert.equal(
    opening.wall.some((row) => row.username === "Aurora"),
    false,
  );
  const record = opening.archive;
  assert(record.chapters > 0 && record.position > 0 && record.victories > 0);
  assert.equal((await run("claim", { code: "final" })).amount, 7);
  assert.equal((await run("claim", { code: "final" })).amount, 0);
  assert.equal((await run("claim", { code: "victory" })).amount, 5);
  await assert.rejects(run("claim", { code: "welcome" }));
  await db.exec(
    `reset role;insert into chapter_reads(user_id,chapter_id,manga_id,read_at,read_on) values ('${a}',gen_random_uuid(),'${a}',public.era_clock(),'2027-01-04')`,
  );
  await login(a);
  assert.deepEqual((await run("legacy")).archive, record);
  assert.equal((await run("legacy")).pioneers[0].username, "Lua");
  assert.equal((await run("claim", { code: "first" })).amount, 2);
  await login(c);
  assert.equal((await run("legacy")).archive, null);
  assert.equal((await run("claim", { code: "welcome" })).amount, 5);
  await db.exec("set era.clock='2027-01-11 03:00Z'");
  await assert.rejects(run("claim", { code: "victory" }));
  console.log("Era OK");
}
