import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { readEditorMigration } from "../scripts/migration-editor-utils.mjs";

export async function verifySovereign(db, login, u) {
  const { original } = await readEditorMigration("0114_soberanias", 114);
  const sql = await readFile("drizzle/manual/0114_soberanias_editor.sql", "utf8");
  assert(sql.includes(original.replaceAll("--> statement-breakpoint\n", "")));
  const one = async (q, args = []) => (await db.query("select (" + q + ") v", args)).rows[0].v;
  const state = () => one("public.living_system()");
  const marks = async () => (await one("public.divine_marks(array[$1::uuid])", [u]))[u];
  const read = (chapter = crypto.randomUUID()) =>
    one("public.record_chapter_read_with_rewards($1)", [chapter]);
  const roll = (draw = 0) => one("divinity.coronate($1,$2)", [u, draw]);
  await db.exec("reset role;set era.clock='2027-03-01 14:00Z'");
  await db.query("update divinity.paths set reply='permitir' where uid=$1", [u]);
  await db.query("update divinity.souls set total=49,taint=50,forbidden=false where uid=$1", [u]);
  await db.exec(sql.replaceAll("now()", "public.era_clock()"));
  assert.match(await roll(), /Receptáculo/);
  assert.equal(await roll(), null);
  await db.query("update divinity.souls set total=50 where uid=$1", [u]);
  assert.equal(await roll(0.0005), null);
  const before = await one("select divinity.power(s) from divinity.souls s where uid=$1", [u]);
  assert.match(await roll(0.00049), /Rei Demônio/);
  assert.equal(
    await one("select divinity.power(s) from divinity.souls s where uid=$1", [u]),
    before + 18,
  );
  await login(u);
  await assert.rejects(roll, /permission denied/);
  assert.equal((await marks()).royal, "Rei Demônio");
  const old = await state();
  assert.equal(old.path.sovereign, "Rei Demônio");
  const ch = crypto.randomUUID();
  await read(ch);
  await read(ch);
  assert.equal((await state()).path.reign_reads, 1);
  await db.exec("reset role");
  await db.query("update divinity.paths set reign_reads=99,reign_days=9 where uid=$1", [u]);
  await login(u);
  await read();
  assert.equal((await state()).path.reign_sealed, false);
  await db.exec("set era.clock='2027-03-02 14:00Z'");
  assert.match((await read()).divinity.living.coronation, /Juramento/);
  await read();
  const renewed = (await state()).path;
  assert.equal(renewed.reign_chain, 2);
  assert.equal(Date.parse(renewed.reign_until) - Date.parse(old.path.reign_until), 30 * 86400000);
  await db.exec("set era.clock='2027-03-31 14:00Z'");
  await read();
  assert.equal((await state()).path.reign_reads, 1);
  await db.exec("set era.clock='2027-04-30 14:00Z'");
  assert.equal((await marks()).royal, null);
  await db.exec("reset role");
  assert.match(await roll(1), /terminou/);
  await db.query("update divinity.souls set taint=10 where uid=$1", [u]);
  await db.query("update divinity.paths set reply='resistir' where uid=$1", [u]);
  assert.match(await roll(), /Arauto da Luz/);
  assert.match(await roll(), /Santa da Aurora|Paladino Sagrado/);
  console.log("Soberanias OK");
}
