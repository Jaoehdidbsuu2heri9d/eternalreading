import { PGlite } from "@electric-sql/pglite";
import { readEditorMigration } from "../scripts/migration-editor-utils.mjs";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
const db = new PGlite();
const id = (n) => "10000000-0000-4000-8000-" + String(n).padStart(12, "0");
const [a, b, c, d, x, y, z, ch] = [1, 2, 3, 4, 5, 6, 7, 8].map(id);
const login = async (user) =>
  db.exec("reset role; set test.uid='" + user + "';set role authenticated");
const run = async (op = "view", args = {}) =>
  (await db.query("select public.publication_desk($1,$2) snapshot", [op, args])).rows[0].snapshot;
try {
  const { previous, original } = await readEditorMigration("0099_guildas_editoriais", 99);
  const sql = await readFile("drizzle/manual/0099_guildas_editoriais_editor.sql", "utf8");
  assert(sql.includes(original.replaceAll("--> statement-breakpoint\n", "")));
  await db.exec(`
 create role authenticated;create role anon;create role service_role;
 create schema drizzle;create table drizzle.__drizzle_migrations(hash text,created_at bigint);
 create schema auth;create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql as $$ select current_setting('test.uid')::uuid $$;
 create table public.profiles(id uuid primary key,username text);
 create table public.user_roles(user_id uuid,role text,primary key(user_id,role));
 create function public.has_role(uuid,text) returns boolean language sql stable as $$select exists(select from public.user_roles where user_id=$1 and role=$2)$$;
 create table public.admin_logs(actor_id uuid,action text,details jsonb);
 create table public.manga(id uuid primary key,published boolean default true,deleted_at timestamptz);
 create table public.chapters(id uuid primary key,manga_id uuid references public.manga,status text);
 create table public.chapter_pages(chapter_id uuid references public.chapters on delete cascade, image_url text);
 insert into auth.users values ('${a}'),('${b}'),('${c}'),('${d}');
 insert into profiles select id,id::text from auth.users;
 insert into user_roles values ('${a}','admin'),('${b}','admin'),('${c}','admin'),('${c}','owner');
 insert into manga(id) values ('${x}'),('${y}'),('${z}');
 insert into chapters values ('${ch}','${x}','draft');
 insert into chapter_pages values ('${ch}','before');
 grant select,insert,update,delete on public.chapters,public.chapter_pages,public.manga to authenticated;
 `);
  for (const m of previous)
    await db.query("insert into drizzle.__drizzle_migrations values($1,$2)", [
      m.hash,
      m.folderMillis,
    ]);
  await db.exec(sql);
  await login(d);
  await assert.rejects(run());
  await login(a);
  await assert.rejects(db.query("select public.editorial_upload($1,$2)", [a, x]));
  const team = (await run("create", { name: "Corvos" })).teams[0].id;
  const r = await run("claim", { works: [x, y], team });
  assert.equal(r.assignments[x].responsible, a);
  await login(b);
  assert.equal(await run("access", { work: x }), false);
  assert.equal(await run("access", { work: z }), true);
  await assert.rejects(run("claim", { works: [z, x] }));
  assert.equal((await run()).assignments[z], undefined);
  await assert.rejects(run("join", { team, editor: b }));
  await assert.rejects(run("release", { work: x, revision: r.assignments[x].revision }));
  for (const stmt of [
    "insert into chapters values(gen_random_uuid(),'" + x + "','draft')",
    "update chapters set status='published'",
    "delete from chapters",
    "delete from chapter_pages",
    "update chapter_pages set image_url='other'",
    "insert into chapter_pages values('" + ch + "','other')",
    "update manga set deleted_at=now() where id='" + x + "'",
  ])
    await assert.rejects(db.exec(stmt), /reservada/);
  await db.exec("insert into chapters values(gen_random_uuid(),'" + z + "','published')");
  await assert.rejects(
    db.exec("update chapters set manga_id='" + x + "' where manga_id='" + z + "'"),
    /reservada/,
  );
  await login(a);
  await assert.rejects(run("dissolve", { team }));
  await assert.rejects(run("join", { team, editor: d }));
  await run("join", { team, editor: b });
  await login(b);
  await db.exec("update chapters set status='published'; update chapter_pages set image_url='new'");
  await login(a);
  const moved = await run("move", {
    work: x,
    revision: r.assignments[x].revision,
    team,
    editor: b,
  });
  assert.equal(moved.assignments[x].responsible, b);
  await assert.rejects(run("release", { work: x, revision: r.assignments[x].revision }));
  assert.equal((await run("remove", { team, editor: b })).assignments[x].responsible, a);
  await login(b);
  await assert.rejects(db.exec("delete from chapter_pages"), /reservada/);
  await run("claim", { works: [z] });
  await db.exec("reset role; set role service_role");
  assert.equal(
    (await db.query("select public.editorial_upload($1,$2) ok", [a, x])).rows[0].ok,
    true,
  );
  assert.equal(
    (await db.query("select public.editorial_upload($1,$2) ok", [b, x])).rows[0].ok,
    false,
  );
  await db.exec("reset role;delete from user_roles where user_id='" + b + "'");
  await login(c);
  const current = await run();
  assert.equal(current.assignments[z], undefined);
  for (const work of [x, y])
    await run("release", { work, revision: current.assignments[work].revision });
  await run("dissolve", { team });
  assert.equal((await run()).teams.length, 0);
  console.log("Editorial OK");
} finally {
  await db.close();
}
