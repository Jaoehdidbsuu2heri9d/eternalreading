import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { installCosmeticsShopFixture } from "./cosmetics-shop.fixture.mjs";
import { readEditorMigration } from "../scripts/migration-editor-utils.mjs";
const db = new PGlite();
const one = async (s, args = []) => Object.values((await db.query(s, args)).rows[0])[0];
const call = (action = "view") => one("select eternal_launch($1)", [action]);
const login = (id) => one("select set_config('request.jwt.claim.sub',$1,false)", [id]);
const time = (t) => one("select set_config('test.clock',$1,false)", [t]);
try {
  await installCosmeticsShopFixture(db);
  await db.exec(
    (await readFile("drizzle/migrations/0058_cosmetic_collections.sql", "utf8")).split(
      "-- Serialize editor",
    )[0],
  );
  await db.exec(`alter table cosmetic_collections add required_slots text[];
    alter table cosmetics add frame_category text, add exclusive_tag text;
    alter table user_cosmetics add edition_no int;
    alter table auth.users add created_at timestamptz;
    alter table profiles add gif_banner_path text, add gif_banner_equipped boolean default false;
    grant select on profiles to authenticated;
    create table chapter_reads(read_on date);
    create schema drizzle; create table drizzle.__drizzle_migrations(hash text, created_at bigint);`);
  const collections = await readFile("drizzle/migrations/0058_cosmetic_collections.sql", "utf8");
  await db.exec(
    collections.slice(
      collections.indexOf("CREATE FUNCTION public.save_cosmetic_outfit"),
      collections.indexOf(
        "--> statement-breakpoint",
        collections.indexOf("CREATE FUNCTION public.save_cosmetic_outfit"),
      ),
    ),
  );
  const equip = () =>
    one(
      "select save_cosmetic_outfit('{}',array(select id from cosmetics where collection_slug='first-dawn'))",
    );
  const { expected, original } = await readEditorMigration("0081_fundadores", 81);
  const editor = await readFile("drizzle/manual/0081_fundadores_editor.sql", "utf8");
  assert.ok(editor.includes(original));
  await db.exec(
    "insert into drizzle.__drizzle_migrations select hash,created_at from (values " +
      expected +
      ") q(tag,hash,created_at)",
  );
  await db.exec(editor.replace("clock_timestamp()", "current_setting('test.clock')::timestamptz"));
  const pause = await readEditorMigration("0109_adiamento_alvorecer", 109);
  const manual = await readFile("drizzle/manual/0109_adiamento_alvorecer_editor.sql", "utf8");
  assert(manual.includes(pause.original.replaceAll("--> statement-breakpoint\n", "")));
  await db.exec(`create schema era; create schema anomaly; create table anomaly.events(id bigint);
    insert into drizzle.__drizzle_migrations select hash,created_at from (values ${pause.expected})
    q(tag,hash,created_at) where tag >= '0082';`);
  await db.exec(manual.replace("clock_timestamp()", "current_setting('test.clock')::timestamptz"));
  const ids = [];
  for (const date of ["2026-12-30 23:59:59-03", "2026-10-01", "2026-12-31 00:00:00-03"]) {
    ids.push(await one("insert into auth.users values(gen_random_uuid(),$1) returning id", [date]));
  }
  await db.exec("insert into profiles(id) select id from auth.users; set role anon");
  await assert.rejects(call(), /permission denied/);
  await db.exec("set role authenticated");
  await assert.rejects(one("select * from launch_seal"), /permission denied/);
  await login(ids[0]);
  await time("2026-12-31 03:00+00");
  assert.deepEqual(await call(), { day: 8, paused: true });
  for (const code of ["beta", "launch", "day-1", "goal-100"]) {
    await assert.rejects(call(code), /Aguarde/);
  }
  await assert.rejects(
    db.exec("insert into era.launch_calendar(starts_on) values ('2027-01-04')"),
    /permission denied/,
  );
  await db.exec("reset role");
  assert.equal(await one("select count(*)::int from launch_seal"), 0);
  assert.equal(await one("select count(*)::int from user_cosmetics"), 0);
  const schedule = await readEditorMigration("0111_primeiro_alvorecer", 111);
  const calendar = await readFile("drizzle/manual/0111_primeiro_alvorecer_editor.sql", "utf8");
  assert(calendar.includes(schedule.original));
  const optimize = schedule.previous[110];
  await db.query("insert into drizzle.__drizzle_migrations values ($1,$2)", [
    optimize.hash,
    optimize.folderMillis,
  ]);
  await db.exec(calendar);
  await db.exec(`insert into chapter_reads select date '2026-12-31' from generate_series(1,100);
    set role authenticated`);
  await time("2027-01-04 02:59:59+00");
  assert.equal((await call()).seconds, 1);
  await assert.rejects(call("launch"), /Aguarde/);
  await time("2027-01-04 03:00+00");
  assert.equal((await call()).number, 2);
  assert.equal(await one("select count(*)::int from user_cosmetics where not equipped"), 16);
  await equip();
  assert.equal(
    await one("select count(*)::int from user_cosmetics where equipped and user_id=auth.uid()"),
    8,
  );
  assert.equal((await call("beta")).amount, 30);
  await assert.rejects(call("beta"), /já recebida/);
  await login(ids[1]);
  assert.equal((await call()).number, 1);
  await login(ids[2]);
  assert.equal((await call()).number, null);
  await assert.rejects(equip(), /not owned/);
  await assert.rejects(call("beta"), /indisponível/);
  await assert.rejects(call("day-2"), /indisponível/);
  await assert.rejects(call("goal-100"), /indisponível/);
  await db.exec(
    "reset role; insert into chapter_reads select date '2027-01-04' from generate_series(1,100); set role authenticated",
  );
  assert.equal((await call("goal-100")).amount, 5);
  assert.equal((await call("launch")).amount, 20);
  for (let d = 1; d <= 7; d++) {
    await time(new Date(Date.UTC(2027, 0, 3 + d, 3)).toISOString());
    assert.ok((await call("day-" + d)).claimed.includes("day-" + d));
    await assert.rejects(call("day-" + d), /já recebida/);
  }
  assert.equal(await one("select balance from coin_wallets where user_id=auth.uid()"), 62);
  await time("2027-01-11 02:59:59+00");
  assert.equal((await call()).day, 7);
  await time("2027-01-11 03:00+00");
  await assert.rejects(call("launch"), /encerrado/);
  console.log("Launch, numbering, permissions, seven days and wallet OK");
} finally {
  await db.close();
}
