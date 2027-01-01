import { PGlite } from "@electric-sql/pglite";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { readEditorMigration } from "../scripts/migration-editor-utils.mjs";

const db = new PGlite();
const uid = (i) => "10000000-0000-4000-8000-00000000000" + i;
const a = uid(1),
  b = uid(2),
  c = uid(3);
const { original, previous, target } = await readEditorMigration("0095_eternal_anomaly", 95);
const editor = await readFile("drizzle/manual/0095_eternal_anomaly_editor.sql", "utf8");
assert(editor.includes(original.replaceAll("--> statement-breakpoint\n", "")));
try {
  await db.exec(`
    create role anon; create role authenticated; create schema auth; create schema hunters;
    create table auth.users(id uuid primary key);
    insert into auth.users values ('${a}'),('${b}'),('${c}');
    create function auth.uid() returns uuid language sql as $$ select current_setting('test.uid')::uuid $$;
    create table chapter_reads(user_id uuid,chapter_id uuid,read_on date default current_date,primary key(user_id,chapter_id));
    create table reader_awakenings(user_id uuid,mastery int);
    create table hunters.loadouts(uid uuid,weapon text);
    create table rpg_players(player uuid,role_name text);
    insert into rpg_players values('${a}','mage');
    create table awards(uid uuid, amount int, ref text primary key);
    create function public.coins_apply(uuid,int,text,text,text,uuid,uuid) returns int language sql as $$
      insert into public.awards values($1,$2,$5) returning amount $$;
    create function public.record_chapter_read_with_rewards(p_chapter uuid) returns jsonb language plpgsql as $$
    begin
      if p_chapter is null then return '{"valid":false}'; end if;
      insert into public.chapter_reads(user_id,chapter_id) values(auth.uid(),p_chapter) on conflict do nothing;
      return jsonb_build_object('valid',true,'chapter_added',found,'class_bonus',3);
    end $$;
    create schema drizzle; create table drizzle.__drizzle_migrations(hash text,created_at bigint);
  `);
  for (const m of previous)
    await db.query("insert into drizzle.__drizzle_migrations values ($1,$2)", [
      m.hash,
      m.folderMillis,
    ]);
  for (const i of [91, 92]) await db.exec(previous[i].sql.join("\n"));
  await db.exec(editor);
  assert.equal(
    (
      await db.query(
        "select hash from drizzle.__drizzle_migrations order by created_at desc limit 1",
      )
    ).rows[0].hash,
    target.hash,
  );
  const rpc = async (fn, arg = null) =>
    (await db.query("select public." + fn + "($1) answer", [arg])).rows[0].answer;
  const read = (id) => rpc("record_chapter_read_with_rewards", id);
  const state = (id) => rpc("eternal_anomaly", id);
  const login = (user) => db.exec("set test.uid='" + user + "'; set role authenticated");
  await db.exec("set role anon");
  await assert.rejects(state(), /permission denied/);
  await login(a);
  await assert.rejects(db.exec("select anomaly.strike(auth.uid())"), /permission denied/);
  const start = await state();
  assert.equal(start.state, "active");
  assert.equal(start.maximum, 100);
  assert.deepEqual(start.pending, []);
  assert.equal((await read(null)).anomaly_hit, undefined);
  const first = await read(a);
  assert.equal(first.class_bonus, 3);
  assert(first.reading_drop);
  assert.equal(first.anomaly_hit.skill, "Pulso de Leitura");
  assert.equal((await read(a)).anomaly_hit, undefined);
  await assert.rejects(state(start.id), /Vitória indisponível/);
  await db.exec(`reset role; update system_v2.heroes set
    learned='{"mage-1":5,"necromancer-3":2,"paladin-18":4,"mage-2":1}',
    equipped='{paladin-18,mage-1,necromancer-3}' where owner_id='${a}'`);
  await login(a);
  const second = (await read(b)).anomaly_hit;
  assert.equal(second.skill, "Extração Sombria");
  assert.equal((await read(c)).anomaly_hit.damage, 15);
  const before = await state();
  assert.equal(before.hits, 3);
  assert.equal(before.fighters, 1);
  assert.equal(before.hp, 100 - before.damage);
  await db.exec("reset role; update anomaly.events set hp=2");
  await login(b);
  const last = (await read(a)).anomaly_hit;
  assert.equal(last.damage, 2);
  assert.equal(last.hp, 0);
  assert.equal((await read(b)).anomaly_hit, undefined);
  assert.equal((await state()).fighters, 2);
  await login(c);
  await assert.rejects(state(start.id), /Participação necessária/);
  await login(a);
  const win = await state();
  assert.equal(win.state, "won");
  assert.equal(win.pending.length, 1);
  assert.equal((await state(start.id)).claimed, true);
  await state(start.id);
  await db.exec(
    "reset role; update anomaly.events set ends_at=now()-interval '2 days',next_at=now()-interval '1 day'",
  );
  assert.deepEqual((await db.query("select uid,amount from awards")).rows, [
    { uid: a, amount: win.pending[0].coins },
  ]);
  await login(b);
  const next = await state();
  assert.notEqual(next.id, start.id);
  assert.notEqual(next.boss, start.boss);
  assert.equal(next.pending[0].id, start.id);
  assert.equal((await state(start.id)).pending.length, 0);
  await db.exec("reset role; update anomaly.events set ends_at=now()-interval '1 hour' where id=2");
  await login(c);
  assert.equal((await state()).state, "lost");
  assert.equal((await read(a)).anomaly_hit, undefined);
  await assert.rejects(state(next.id), /Vitória indisponível/);
  // Install 0096 over completed encounters. Exercise the real Hunters power view.
  await db.exec(`
    reset role;
    alter table rpg_players add column skills text[] default '{}';
    alter table reader_awakenings add column active boolean default true;
    alter table hunters.loadouts add column stars int default 0,add column second_class text,add column awakened_at timestamptz;
    create function public.has_role(uuid,text) returns boolean language sql as $$select $1='${a}' and $2='admin'$$;
    create table public.admin_logs(actor_id uuid,action text,details jsonb);
  `);
  const hunters = await readFile("drizzle/migrations/0090_eternal_hunters.sql", "utf8");
  await db.exec(
    hunters.slice(
      hunters.indexOf("CREATE VIEW hunters.stats"),
      hunters.indexOf("CREATE FUNCTION public.hunter_marks"),
    ),
  );
  const v2 = await readEditorMigration("0096_anomaly_awakening", 96);
  const sql = await readFile("drizzle/manual/0096_anomaly_awakening_editor.sql", "utf8");
  assert(sql.includes(v2.original.replaceAll("--> statement-breakpoint\n", "")));
  await db.exec(sql);
  const admin = async (action = "view", value = null) =>
    (await db.query("select public.admin_anomaly($1,$2) answer", [action, value])).rows[0].answer;
  await login(c);
  await assert.rejects(admin("start"), /administradores/);
  await assert.rejects(db.exec("select anomaly.open_event(true)"), /permission denied/);
  await login(a);
  assert.equal((await admin()).mode, "weekly");
  assert.equal((await state()).state, "lost");
  await assert.rejects(admin("schedule", "hourly"), /inválida/);
  await admin("schedule", "manual");
  await db.exec(
    "reset role;update anomaly.events set next_at=now()-interval '30 minutes' where id=2",
  );
  await login(a);
  assert.equal((await state()).id, 2);
  await assert.rejects(admin("start", "Impostor"), /desconhecido/);
  const boss = "Nix, a Senhora do Eclipse";
  const started = await admin("start", boss);
  assert(started.active);
  assert.equal(started.boss, boss);
  assert.equal(started.nextAt, null);
  await assert.rejects(admin("start"), /24 horas/);
  await db.exec(`
    reset role;
    insert into hunters.loadouts(uid,weapon,stars) values('${a}','book',2);
    insert into reader_awakenings values('${a}',2,true);
    update system_v2.heroes set allocation='{1,2,3,4,5,6}',gear='{"mail":2}',worn='{"armor":"mail"}',mantle='dawn'
      where owner_id='${a}';
    update anomaly.events set maximum=100000,hp=100000 where id=3;
  `);
  const build = async () => (await db.query("select * from anomaly.build($1)", [a])).rows[0];
  const stats = await build();
  assert.equal(stats.mastery, 2);
  assert(Number(stats.power) > 1000);
  const sheet = (await db.query("select public.system_v2_hub() sheet")).rows[0].sheet;
  assert.deepEqual(stats.stats, sheet.stats);
  await login(a);
  const hit = (await read(uid(4))).anomaly_hit;
  assert.equal(hit.skill, "Dardo Arcano");
  assert.equal(hit.magical, true);
  assert.equal(hit.passive, "Amplificação arcana");
  assert.equal(hit.mastery, 2);
  assert(hit.damage >= 26);
  assert.equal((await read(uid(4))).anomaly_hit, undefined);
  for (const n of [5, 6]) await read(uid(n));
  const fourth = (await read(uid(7))).anomaly_hit;
  assert(fourth.guard >= 2);
  await db.exec("reset role");
  assert.deepEqual((await build()).stats, stats.stats);
  await db.exec("select setseed(0.3)");
  const rolls = (await db.query("select anomaly.strike($1) hit from generate_series(1,150)", [a]))
    .rows;
  for (const key of ["critical", "twin", "extra"]) {
    assert(
      rolls.some(({ hit }) => hit[key]),
      key,
    );
    assert(
      rolls.some(({ hit }) => !hit[key]),
      key,
    );
  }
  assert.equal((await db.query("select count(*) n from admin_logs")).rows[0].n, 2);
  await login(a);
  await admin("schedule", "daily");
  await assert.rejects(admin("start"), /24 horas/);
  const advance = () =>
    db.exec(
      "reset role; update anomaly.events set started_at=now()-interval '8 days', ends_at=now()-interval '7 days', next_at=now()-interval '1 hour' where id=(select max(id) from anomaly.events)",
    );
  await advance();
  await login(a);
  assert.equal((await state()).id, 4);
  const duration = async () =>
    Number(
      (
        await db.query(
          "select extract(epoch from ends_at-started_at)/3600 n from anomaly.events order by id desc limit 1",
        )
      ).rows[0].n,
    );
  await db.exec("reset role");
  assert.equal(await duration(), 8);
  await login(a);
  await admin("schedule", "weekly");
  await advance();
  await login(a);
  assert.equal((await state()).id, 5);
  await db.exec("reset role");
  assert.equal(await duration(), 24);
  // Season one installs over live progress, including a previously paid victory.
  const snapshot = async () =>
    (
      await db.query(`select
    (select jsonb_agg(h) from system_v2.heroes h) heroes,
    (select jsonb_agg(d) from system_v2.drops d) drops,
    (select jsonb_agg(a) from awards a) coins,
    (select sum(damage) from anomaly.contributions) damage`)
    ).rows[0];
  const beforeSeason = await snapshot();
  await db.exec(`
    create table public.user_factions(user_id uuid, faction_slug text);
    create table public.profiles(id uuid,username text);
    create table public.factions(slug text,name text);
    insert into profiles values('${a}','Lua'); insert into factions values('sky','Céu');
    insert into user_factions values('${a}','sky');
    create table public.reading_history(user_id uuid);
    create table public.manga(id uuid primary key,slug text,published boolean, deleted_at timestamptz);
    insert into manga values('${a}','ceu',true,null);
    create table public.reader_signals(person uuid,kind text,chapter uuid,page_no int,seen timestamptz, primary key(person,kind));
    create table public.chapter_pages(chapter_id uuid,page_number int);
    create table public.chapters(id uuid,status text,published_at timestamptz,deleted_at timestamptz);
  `);
  const season = await readEditorMigration("0097_grande_ruptura", 97);
  const install = await readFile("drizzle/manual/0097_grande_ruptura_editor.sql", "utf8");
  assert(install.includes(season.original.replaceAll("--> statement-breakpoint\n", "")));
  await db.exec(install);
  assert.deepEqual(await snapshot(), beforeSeason);
  await login(c);
  await assert.rejects(admin("end", "5"), /administradores/);
  await assert.rejects(db.exec("select public.rupture_offline('ceu',true)"), /administradores/);
  await assert.rejects(db.exec("update public.rupture_live set hp=0"), /permission denied/);
  await login(a);
  const one = async (q) => (await db.query("select public." + q + " result")).rows[0].result;
  assert.equal(await one("rupture_offline('ceu')"), false);
  assert.equal(await one("rupture_offline('ceu',true)"), true);
  assert.equal(await one("rupture_offline('ceu',false)"), false);
  await one("reader_signal('gpu')");
  await admin("end", "5");
  assert.equal((await state()).cancelled, true);
  await assert.rejects(admin("start"), /24 horas/);
  await admin("schedule", "manual");
  const vorath = "Vorath, o Devorador de Mundos";
  const planned = JSON.stringify({
    at: new Date(Date.now() + 90000000).toISOString(),
    boss: vorath,
  });
  assert.equal((await admin("plan", planned)).chosen, vorath);
  assert.equal((await admin("unplan")).appointment, null);
  await admin("plan", planned);
  await advance();
  await db.exec(
    "update anomaly.schedule set appointment=now()-interval '1 minute';update system_v2.heroes set peak=650",
  );
  await login(a);
  const invasion = await state();
  assert.equal(invasion.boss, vorath);
  assert.equal(invasion.tier, 4);
  let expanded = await one("system_v2_hub()");
  assert.equal(expanded.pending.filter((d) => d.goal > 250).length, 20);
  assert.equal(expanded.catalog.filter((i) => i.school).length, 180);
  expanded = await one("system_v2_hub('accept_pending',''," + expanded.revision + ")");
  assert.equal(expanded.learned["r20-4"], 1);
  for (const code of ["r20-0", "r20-1", "r20-3"])
    expanded = await one("system_v2_hub('equip','" + code + "'," + expanded.revision + ")");
  const player = await one("rupture_hero()");
  assert.equal(player.resonance.combo, 2);
  assert(player.power > 0);
  const training = await one("rupture_hero('train','0')");
  assert(training.raw > 0);
  assert.equal((await state()).hp, invasion.hp);
  await assert.rejects(one("rupture_hero('claim','rift-oath')"), /incompleta/);
  await db.exec("reset role; update anomaly.events set hp=1 where id=6");
  await login(a);
  const final = (await read(uid(8))).anomaly_hit;
  assert.equal(final.phase, 3);
  const board = await one("rupture_board()");
  assert.equal(board.players[0].name, "Lua");
  assert.equal(board.guilds[0].damage, 1);
  assert.equal((await db.query("select hp from rupture_live")).rows[0].hp, 0);
  for (let i = 0; i < 2; i++) await one("rupture_hero('claim','rift-oath')");
  assert.equal((await one("system_v2_hub()")).gear["rift-oath"], 1);
  console.log("Ruptura OK");
  await (await import("./era.integration.mjs")).verifyEra(db,a,b,c,login);
  await (await import("./signals.integration.mjs")).verifySigns(db,uid(9),login);
  await (await import("./pacts.integration.mjs")).verifyPacts(db,login);
  await (await import("./divine-aid.integration.mjs")).verifyAid(db,a,b,login);
  await (await import("./divinity.integration.mjs")).verifyDivinity(db,a,b,c,login);
  await (await import("./interferences.integration.mjs")).verifyInterferences(db,login,a);
  await (await import("./divinity-reading.integration.mjs")).verifyReadingOnly(db,login,a);
  await (await import("./supreme-encounter.integration.mjs")).verifySupreme(db, login, a, b, c);
  await (await import("./living.integration.mjs")).verifyLiving(db, login, a, b, c);
  await (await import("./sovereign.integration.mjs")).verifySovereign(db, login, a);
  await (await import("./creator.integration.mjs")).verifyCreator(db, login, a,b,c);
  await (await import("./market.integration.mjs")).verifyMarket(db,login,a,b,c);
  await (await import("./relics.integration.mjs")).verifyRelics(db,login,a,b,c);
  await (await import("./blessing.integration.mjs")).verifyBlessing(db, login, a, b);
  await (await import("./creator-spear.integration.mjs")).verifySpear(db, login, a, b, c);
  await db.exec("reset role; alter table anomaly.events rename to unavailable");
  await login(c);
  assert.equal((await read(b)).chapter_added, true);
  console.log("Anomaly OK");
} finally {
  await db.close();
}
