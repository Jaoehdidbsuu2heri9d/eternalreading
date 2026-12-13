import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { buildAwardsEditorSql, editorFile } from "../scripts/export-awards-editor.mjs";
const modulePath = process.env.PREMIUM_PGLITE_MODULE;
const { PGlite } = await import(
  modulePath ? pathToFileURL(modulePath).href : "@electric-sql/pglite"
);
const db = new PGlite();
const run = (sql, params = []) => db.query(sql, params);
const scalar = async (sql, params = []) => Object.values((await run(sql, params)).rows[0])[0];
const uid = (n) => "10000000-0000-4000-8000-" + String(n).padStart(12, "0");
const work = (n) => "30000000-0000-4000-8000-" + String(n).padStart(12, "0");
const login = async (n) => {
  await run("SELECT set_config('app.test_uid',$1,false)", [n ? uid(n) : ""]);
};
const board = async (n) => scalar("SELECT public.eternal_awards($1::uuid)", [n ? work(n) : null]);
const { sql, previous, target } = await buildAwardsEditorSql();
try {
  assert.equal(await readFile(editorFile, "utf8"), sql);
  await db.exec(`
    CREATE ROLE authenticated; CREATE ROLE anon; CREATE SCHEMA auth;
    CREATE TABLE auth.users(id uuid primary key);
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('app.test_uid',true),'')::uuid $$;
    CREATE TYPE public.app_role AS ENUM ('user','admin','owner','moderator');
    CREATE FUNCTION public.has_role(u uuid,r public.app_role) RETURNS boolean LANGUAGE sql STABLE AS $$
      SELECT (u='${uid(5)}' AND r='admin') OR (u='${uid(6)}' AND r='owner') OR (u='${uid(4)}' AND r='moderator') $$;
    CREATE TABLE public.manga(id uuid primary key,title text,slug text, cover_url text,published bool,deleted_at timestamptz);
    CREATE SCHEMA drizzle; CREATE TABLE drizzle.__drizzle_migrations(id serial primary key,hash text,created_at bigint);
  `);
  const rejectInstall = async (reason) => {
    await assert.rejects(db.exec(sql), reason);
    await db.exec("ROLLBACK");
  };
  await rejectInstall(/Histórico diferente/);
  for (const m of previous)
    await run("INSERT INTO drizzle.__drizzle_migrations(hash,created_at) VALUES($1,$2)", [
      m.hash,
      m.folderMillis,
    ]);
  await db.exec(sql);
  assert.equal(
    await scalar("SELECT count(*)::int FROM drizzle.__drizzle_migrations WHERE hash=$1", [
      target.hash,
    ]),
    1,
  );
  await rejectInstall(/já está registrada/);
  for (let i = 1; i <= 8; i++) {
    await run("INSERT INTO auth.users VALUES($1)", [uid(i)]);
    await run("INSERT INTO public.manga VALUES($1,$2,$2,null,$3,$4)", [
      work(i),
      "Obra" + i,
      i !== 7,
      i === 8 ? new Date() : null,
    ]);
  }
  console.log("OK • instalação, histórico e bloqueio de repetição");
  await db.exec("SET ROLE anon");
  await assert.rejects(board(), /permission denied/);
  await db.exec("RESET ROLE; SET ROLE authenticated");
  await assert.rejects(board(), /login_required/);
  await login(1);
  await assert.rejects(run("SELECT * FROM public.eternal_award_votes"), /permission denied/);
  await assert.rejects(
    run("SELECT * FROM public.eternal_award_standings(current_date)"),
    /permission denied/,
  );
  await assert.rejects(run("DELETE FROM public.eternal_award_results"), /permission denied/);
  const initial = await board();
  const vote = (n, date = initial.edition) =>
    run("SELECT public.nominate_eternal_work($1::uuid,$2::date)", [work(n), date]);
  assert.equal(
    initial.edition,
    await scalar(
      "select date_trunc('month',clock_timestamp() at time zone 'America/Sao_Paulo')::date::text",
    ),
  );
  assert.equal(initial.votes, 0);
  await assert.rejects(vote(7), /work_unavailable/);
  await assert.rejects(vote(8), /work_unavailable/);
  await assert.rejects(vote(9), /work_unavailable/);
  await assert.rejects(vote(1, "1999-01-01"), /edition_closed/);
  await assert.rejects(vote(1, null), /edition_closed/);
  console.log("OK • login, RLS, mês de Brasília, obras removidas e rascunhos");
  await vote(1);
  await vote(1);
  assert.equal((await board(1)).work.points, 1);
  await vote(2);
  assert.equal((await board(1)).work, null);
  assert.equal((await board()).mine.id, work(2));
  for (const [id, n] of [
    [2, 2],
    [3, 3],
    [4, 4],
    [5, 1],
    [6, 1],
  ]) {
    await login(id);
    assert.equal((await board()).mine, null);
    assert.equal((await board()).team, id >= 5);
    await vote(n);
  }
  let result = await board(1);
  assert.equal(result.votes, 6);
  assert.equal(result.work.staff, 2);
  assert.equal(result.work.points, 4);
  assert.equal(JSON.stringify(result).includes(uid(1)), false);
  assert.deepEqual(
    result.leaders.map((x) => x.points),
    [4, 2, 1, 1],
  );
  await vote(3);
  assert.deepEqual(
    (await board()).leaders.map((x) => x.work_id),
    [3, 2, 1, 4].map(work),
  );
  console.log("OK • troca, voto único, privacidade, pesos e desempate por leitores");
  await db.exec(
    "RESET ROLE; UPDATE public.eternal_award_votes SET edition='2000-12-01'; SET ROLE authenticated",
  );
  result = await board();
  assert.equal(result.mine, null);
  assert.equal(result.votes, 0);
  assert.deepEqual(
    result.history.map((x) => x.work_id),
    [3, 2, 1].map(work),
  );
  assert.equal((await board(2)).history[0].place, 2);
  await vote(4);
  await db.exec(
    "RESET ROLE; DELETE FROM auth.users WHERE id='" +
      uid(5) +
      "'; UPDATE public.manga SET published=false WHERE id='" +
      work(2) +
      "'; SET ROLE authenticated",
  );
  result = await board();
  assert.deepEqual(
    result.history.map((x) => x.place),
    [1, 3],
  );
  assert.equal(result.history[1].points, 2);
  assert.equal(result.votes, 1);
  assert.equal((await board(4)).history.length, 0);
  console.log("OK • virada mensal, pódio permanente, histórico e obras ocultadas");
} finally {
  await db.close();
}
