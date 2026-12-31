import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { readEditorMigration } from "../scripts/migration-editor-utils.mjs";

export async function verifyBlessing(db, login, owner, reader) {
  const definition = async () =>
    (
      await db.query(
        "select prosrc from pg_proc where oid='divinity.intervene(uuid,text,jsonb)'::regprocedure",
      )
    ).rows[0].prosrc;
  // The API role loads safeupdate. Plain test Postgres permits unfiltered updates.
  const filtered = /UPDATE divinity\.origin SET blessing=[^;]*WHERE creator=u\b/i;
  assert.doesNotMatch(await definition(), filtered);
  const { original } = await readEditorMigration("0118_bencao_mundial", 118);
  const sql = await readFile("drizzle/manual/0118_bencao_mundial_editor.sql", "utf8");
  assert(sql.includes(original.replaceAll("--> statement-breakpoint\n", "")));
  await db.exec(sql);
  assert.match(await definition(), filtered);
  const one = async (query, args = []) => (await db.query(query, args)).rows[0].v;
  const bless = (request = crypto.randomUUID()) =>
    one("select public.creator_hub('bless',$1) v", [
      JSON.stringify({ target: "", amount: 0, body: "", request }),
    ]);
  const power = () =>
    one("select divinity.creator_bonus(p) v from divinity.paths p where uid=$1", [reader]);
  await db.exec("update divinity.origin set blessing=null where singleton");
  const before = await power();
  await login(reader);
  await assert.rejects(bless, /exclusivo/);
  await login(owner);
  const request = crypto.randomUUID();
  const result = await bless(request);
  assert(result.blessing);
  assert.equal((await bless(request)).blessing, result.blessing);
  await assert.rejects(bless, /24 horas/);
  await db.exec("reset role");
  assert.equal(await power(), before + 4);
  assert(
    await one(
      "select blessing between now()+interval '59 minutes' and now()+interval '1 hour' v from divinity.origin",
    ),
  );
  assert.equal(
    await one(
      "select count(*)::int v from admin_logs where action='creator_bless' and details->>'ref'=$1",
      [request],
    ),
    1,
  );
  console.log("Bênção mundial OK");
}
