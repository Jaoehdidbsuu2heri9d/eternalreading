import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { installCosmeticsShopFixture } from "./cosmetics-shop.fixture.mjs";
import { readEditorMigration } from "../scripts/migration-editor-utils.mjs";
const db = new PGlite();
const scalar = async (sql, args = []) => Object.values((await db.query(sql, args)).rows[0])[0];
const view = (part = "home") => scalar("SELECT ball_view($1)", [part]);
const act = (op, key = "", payload = {}) =>
  scalar("SELECT ball_action($1,$2,$3)", [op, key, JSON.stringify(payload)]);
const date = (n) => db.exec("SET test.clock='2026-12-" + n + " 03:00:00+00'");
try {
  await installCosmeticsShopFixture(db);
  const collections = await readFile("drizzle/migrations/0058_cosmetic_collections.sql", "utf8");
  await db.exec(collections.split("-- Serialize editor")[0]);
  await db.exec(`ALTER TABLE cosmetics ADD COLUMN frame_category text,ADD COLUMN media_url text;
 ALTER TABLE profiles ADD COLUMN username text DEFAULT 'Guest', ADD COLUMN avatar_url text, ADD COLUMN avatar_path text;
 CREATE TABLE chapter_reads(user_id uuid,manga_id uuid,read_on date);
 CREATE TABLE manga(id uuid PRIMARY KEY,title text,published boolean,deleted_at timestamp,age_rating text);
 CREATE TABLE library_entries(user_id uuid,manga_id uuid);
 CREATE SCHEMA drizzle; CREATE TABLE drizzle.__drizzle_migrations(hash text,created_at bigint);`);
  const { previous, target, original } = await readEditorMigration("0078_nossa_historia", 78);
  const sql = await readFile("drizzle/manual/0078_nossa_historia_editor.sql", "utf8");
  assert.ok(sql.includes(original));
  for (const h of previous)
    await db.query("INSERT INTO drizzle.__drizzle_migrations VALUES($1,$2)", [
      h.hash,
      h.folderMillis,
    ]);
  await date(25);
  await db.exec(
    sql
      .replaceAll(
        "clock_timestamp() AT TIME ZONE",
        "current_setting('test.clock')::timestamptz AT TIME ZONE",
      )
      .replaceAll("now() AT TIME ZONE", "current_setting('test.clock')::timestamptz AT TIME ZONE"),
  );
  assert.equal(
    await scalar("SELECT hash FROM drizzle.__drizzle_migrations ORDER BY created_at DESC LIMIT 1"),
    target.hash,
  );
  await db.exec(`ALTER TABLE cosmetic_collections ADD COLUMN IF NOT EXISTS required_slots text[];
  CREATE TABLE IF NOT EXISTS frame_categories(slug text); CREATE TABLE genres(id uuid,name text); CREATE TABLE manga_genres(manga_id uuid,genre_id uuid);`);
  const memories = await readEditorMigration("0079_memorias", 79);
  const editor = await readFile("drizzle/manual/0079_memorias_editor.sql", "utf8");
  assert.ok(editor.includes(memories.original));
  await db.exec(
    editor.replaceAll(
      "now() AT TIME ZONE",
      "current_setting('test.clock')::timestamptz AT TIME ZONE",
    ),
  );
  const seal = await readEditorMigration("0080_lacre", 80);
  const sealEditor = await readFile("drizzle/manual/0080_lacre_editor.sql", "utf8");
  assert.ok(sealEditor.includes(seal.original));
  await db.exec(sealEditor.replaceAll("now()", "current_setting('test.clock')::timestamptz"));
  const uid = await scalar("insert into auth.users values(gen_random_uuid()) returning id");
  await db.query("insert into profiles(id) values($1)", [uid]);
  await db.query("select set_config('request.jwt.claim.sub',$1,false)", [uid]);
  await db.exec("SET ROLE anon");
  await assert.rejects(view(), /permission denied/);
  await assert.rejects(scalar("select eternal_year_story(null)"), /permission denied/);
  await db.exec("SET ROLE authenticated");
  await db.exec("SET test.clock='2026-12-26 02:59:59+00'");
  await assert.rejects(act("enter"), /Fora/);
  await assert.rejects(act("intro"), /Fora/);
  assert.equal((await view("brief")).day, 0);
  assert.equal((await view("brief")).introduced, false);
  await assert.rejects(view(), /Aguarde/);
  await assert.rejects(act("day", "day1"), /Fora/);
  await assert.rejects(act("configure"), /restrito/);
  await assert.rejects(view("admin"), /Aguarde/);
  await date(26);
  await act("enter");
  const story = (year) => scalar("select eternal_year_story($1)", [year]);
  assert.equal((await story(null)).reads, 0);
  await db.exec(`RESET ROLE; INSERT INTO chapter_reads VALUES
  (auth.uid(),gen_random_uuid(),'2025-12-31'),(auth.uid(),gen_random_uuid(),'2026-01-01'),
  (auth.uid(),gen_random_uuid(),'2026-01-02'),(gen_random_uuid(),gen_random_uuid(),'2026-01-02'),
  (auth.uid(),gen_random_uuid(),'2027-01-01');
  INSERT INTO manga SELECT manga_id,'Obra',true,null,'Livre' FROM chapter_reads WHERE read_on='2026-01-01';
  INSERT INTO genres VALUES(gen_random_uuid(),'Fantasia');
  INSERT INTO manga_genres SELECT m.id,g.id FROM manga m CROSS JOIN genres g;
  SET ROLE authenticated`);
  assert.deepEqual((await story(null)).years, [2026, 2025]);
  assert.equal((await story(2025)).reads, 1);
  assert.deepEqual((await story(2026)).top, [{ name: "Obra", n: 1 }]);
  assert.deepEqual((await story(2026)).genres, ["Fantasia"]);
  assert.equal((await story(2026)).total, 3);
  assert.equal((await story(2026)).reads, 2);
  assert.equal((await story(0)).streak, 3);
  await assert.rejects(story(2027));
  await assert.rejects(act("shop", "supreme-fenix", { quote: 1000 }));
  await assert.rejects(view("admin"), /restrito/);
  await act("intro");
  assert.equal((await view("brief")).introduced, true);
  assert.equal((await view()).introduced, true);
  assert.equal((await act("day", "day1")).amount, 200);
  await assert.rejects(act("day", "day1"), /concluída/);
  await act("shop", "supreme-rosal", { quote: 200 });
  assert.equal(
    (await view()).items.filter((i) => i.collection_slug === "supreme-rosal" && i.owned).length,
    8,
  );
  assert.equal((await view()).items.filter((i) => i.slug.startsWith("supreme-")).length, 24);
  await assert.rejects(act("shop", "supreme-rosal", { quote: 200 }));
  await act("letter", "welcome");
  await assert.rejects(act("letter", "welcome"));
  await act("draw", "spin", { turn: 1 });
  await assert.rejects(act("draw", "spin", { turn: 1 }));
  await assert.rejects(act("mission", "first"));
  await act("post", "", { value: "Um ótimo baile" });
  await assert.rejects(act("post", "", { value: "Mais um" }));
  await db.exec(
    "RESET ROLE; INSERT INTO chapter_reads VALUES(auth.uid(),gen_random_uuid(),'2026-12-26'); SET ROLE authenticated",
  );
  assert.equal((await act("mission", "first")).amount, 75);
  await assert.rejects(act("mission", "first"));
  await date(27);
  await assert.rejects(act("day", "day1"));
  await act("day", "day2");
  assert.ok(!JSON.stringify(await view()).includes('"answer"'));
  await act("riddle", "puzzle0", { value: "livro" });
  await assert.rejects(act("riddle", "puzzle0", { value: "livro" }));
  await act("draw", "chest", { turn: 1 });
  assert.equal((await view("brief")).hunt.length, 3);
  await act("hunt", "hunt0", { value: "/inicio" });
  assert.equal((await view("brief")).hunt.length, 2);
  await date(28);
  await act("enter");
  await act("day", "day3");
  await act("letter", "coupon");
  await assert.rejects(act("shop", "shop2", { quote: 0 }));
  await act("shop", "shop2", { quote: 140 });
  await assert.rejects(act("shop", "shop2", { quote: 240 }));
  await date(29);
  await act("day", "day4");
  await act("draw", "spin", { turn: 2 });
  await act("draw", "spin", { turn: 3 });
  await date(30);
  await act("day", "day5");
  await act("honor", "honor3");
  await act("draw", "epic", { turn: 1 });
  await date(31);
  await act("day", "day6");
  await act("shop", "supreme-glacio", { quote: 650 });
  await act("shop", "supreme-fenix", { quote: 1000 });
  assert.equal(
    (await view()).items.filter((i) => i.slug.startsWith("supreme-") && i.owned).length,
    24,
  );
  await act("draw", "founder", { turn: 1 });
  assert.equal((await view("rank"))[0].uid, uid);
  assert.equal((await view("recap")).people, 1);
  assert.equal((await view("wall")).length, 1);
  await db.exec(
    "RESET ROLE; INSERT INTO user_roles VALUES(auth.uid(),'admin'); SET ROLE authenticated",
  );
  const poll = (await view("admin")).rules.find((r) => r.id === "poll1");
  poll.spec.options = ["A", "B"];
  await act("configure", poll.id, poll);
  await act("poll", poll.id, { value: "A" });
  await assert.rejects(act("poll", poll.id, { value: "B" }));
  assert.equal((await view()).votes.poll1.A, 1);
  const id = (await view("wall"))[0].id;
  await act("moderate", id, { value: "hide" });
  await act("cosmetic", "ball-test", {
    name: "Edição",
    slot: "title",
    rarity: "rare",
    color: "#ccddee",
    body: "teste",
  });
  assert.ok((await view()).items.some((i) => i.slug === "ball-test"));
  const settings = (await view("admin")).rules.find((r) => r.id === "ball");
  await act("configure", "ball", { ...settings, active: false });
  await assert.rejects(act("enter"), /pausado/);
  await act("configure", "ball", settings);
  await db.exec("SET test.clock='2027-01-01 03:00:00+00'");
  await assert.rejects(act("letter", "last"), /Fora/);
  assert.equal((await view()).day, 7);
  assert.equal((await story(null)).year, 2027);
  assert.equal((await story(2025)).reads, 1);
  console.log(
    "OK · seis dias, acesso, datas, saldo, cartas, duplicação, votos, ranking, baús e itens",
  );
} catch (e) {
  console.error(e.message, e.where, e.position);
  process.exitCode = 1;
} finally {
  await db.close();
}
