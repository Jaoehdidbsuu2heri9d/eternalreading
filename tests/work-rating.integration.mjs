import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { readEditorMigration } from "../scripts/migration-editor-utils.mjs";

const { original, expected, target } = await readEditorMigration("0103_avaliacoes_das_obras", 103);
const editor = await readFile("drizzle/manual/0103_avaliacoes_das_obras_editor.sql", "utf8");
assert(editor.includes(original.replaceAll("--> statement-breakpoint\n", "")));
const db = new PGlite();
const work = "51000000-0000-4000-8000-000000000001";
const readers = [1, 2, 3].map((n) => "21000000-0000-4000-8000-00000000000" + n);
try {
  await db.exec(`
 CREATE ROLE authenticated; CREATE ROLE anon;
 CREATE SCHEMA drizzle;
 CREATE TABLE drizzle.__drizzle_migrations(hash text,created_at bigint);
 INSERT INTO drizzle.__drizzle_migrations SELECT hash,created_at FROM (VALUES ${expected}) q(tag,hash,created_at);
 CREATE SCHEMA auth;
 CREATE TABLE auth.users(id uuid PRIMARY KEY);
 CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT current_setting('app.reader',true)::uuid $$;
 CREATE TABLE manga(id uuid PRIMARY KEY,published boolean,deleted_at timestamptz);
 CREATE TABLE chapter_reads(user_id uuid,manga_id uuid);
 INSERT INTO manga VALUES ('${work}',true,null);
`);
  await db.exec(editor);
  assert.equal(
    (
      await db.query(
        "select hash from drizzle.__drizzle_migrations order by created_at desc limit 1",
      )
    ).rows[0].hash,
    target.hash,
  );
  const vote = async (stars = null) =>
    (await db.query("select work_rating($1,$2) as result", [work, stars])).rows[0].result;
  await db.exec("SET ROLE anon");
  await assert.rejects(vote(), /permission denied/);
  await db.exec("RESET ROLE");
  for (const [i, id] of readers.entries()) {
    await db.query("insert into auth.users values ($1)", [id]);
    await db.query("select set_config('app.reader',$1,false)", [id]);
    await db.exec("SET ROLE authenticated");
    assert.deepEqual(await vote(), {
      average: i ? 5 : null,
      votes: i,
      mine: null,
      eligible: false,
    });
    await assert.rejects(vote(5), /Conclua/);
    await assert.rejects(db.query("select * from work_votes"), /permission denied/);
    await db.exec("RESET ROLE");
    await db.query("insert into chapter_reads values ($1,$2)", [id, work]);
    await db.exec("SET ROLE authenticated");
    await assert.rejects(vote(6), /inválida/);
    await assert.rejects(vote(-1), /inválida/);
    const stars = i === 2 ? 4 : 5;
    await vote(stars);
    assert.deepEqual(await vote(stars), {
      average: i === 2 ? 4.7 : 5,
      votes: i + 1,
      mine: stars,
      eligible: true,
    });
    await db.exec("RESET ROLE");
  }
  assert.equal((await vote(1)).average, 3.7);
  assert.deepEqual(await vote(0), { average: 5, votes: 2, mine: null, eligible: true });
  await db.exec("update manga set published=false");
  await assert.rejects(vote(5), /indisponível/);
  await db.exec("update manga set published=true,deleted_at=now()");
  await assert.rejects(vote(), /indisponível/);
  console.log("OK: SQL 0103, permissões, leitura, média, edição, remoção e obras indisponíveis.");
} finally {
  await db.close();
}
