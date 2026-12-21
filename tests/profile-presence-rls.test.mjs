import { afterAll, beforeAll, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

// Like the existing database integration suites, supports an isolated PGlite install.
const modulePath = process.env.PREMIUM_PGLITE_MODULE;
const { PGlite } = await import(modulePath ? pathToFileURL(modulePath).href : "@electric-sql/pglite");
const db = new PGlite();
const alice = "00000000-0000-0000-0000-000000000001";
const bob = "00000000-0000-0000-0000-000000000002";
const admin = "00000000-0000-0000-0000-000000000003";
const owner = "00000000-0000-0000-0000-000000000004";
const migration = readFileSync("drizzle/migrations/0072_restrict_profile_presence_reads.sql", "utf8");

async function login(id, role = "authenticated") {
  await db.exec("RESET ROLE");
  await db.query("SELECT set_config('request.jwt.claim.sub', $1, false)", [id ?? ""]);
  await db.exec(`SET ROLE ${role}`);
}

beforeAll(async () => {
  await db.exec(`
    CREATE ROLE authenticated;
    CREATE ROLE anon;
    CREATE SCHEMA auth;
    CREATE TABLE auth.users(id uuid PRIMARY KEY);
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS
      $$ SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    GRANT USAGE ON SCHEMA auth TO authenticated, anon;
    CREATE TYPE public.app_role AS ENUM ('user','admin','owner');
    CREATE TABLE public.user_roles(user_id uuid, role public.app_role);
    CREATE TABLE public.profiles(id uuid PRIMARY KEY);
    ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
    CREATE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
      RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS
      $$ SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role) $$;
    REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC;
    GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated;
    INSERT INTO auth.users VALUES ('${alice}'),('${bob}'),('${admin}'),('${owner}');
    INSERT INTO public.profiles SELECT id FROM auth.users;
    INSERT INTO public.user_roles VALUES ('${admin}','admin'),('${owner}','owner');
  `);
  const original = readFileSync("drizzle/migrations/0070_eternal_presence.sql", "utf8");
  await db.exec(original.slice(original.indexOf("CREATE TABLE public.profile_presence")));
  await db.query("INSERT INTO public.profile_presence(user_id,styles) VALUES ($1,ARRAY['pet']),($2,ARRAY['sky'])", [alice, bob]);
  await db.exec(migration);
});

afterAll(async () => { await db.close(); });

test("leitor consulta apenas suas próprias escolhas diretamente", async () => {
  await login(alice);
  expect((await db.query("SELECT user_id FROM public.profile_presence ORDER BY user_id")).rows)
    .toEqual([{ user_id: alice }]);
});

test("administração e proprietário conservam consulta direta", async () => {
  for (const id of [admin, owner]) {
    await login(id);
    expect((await db.query("SELECT user_id FROM public.profile_presence")).rows).toHaveLength(2);
  }
});

test("comunidade vê somente escolhas de um perfil pela consulta limitada", async () => {
  await login(alice);
  const rows = (await db.query("SELECT * FROM public.profile_presence_by_id($1)", [bob])).rows;
  expect(rows).toEqual([{ styles: ["sky"], palette: "violet", melody: "stars", favorite: null, spotlight: null }]);
  expect((await db.query("SELECT * FROM public.profile_presence_by_id(NULL)")).rows).toEqual([]);
  expect((await db.query("SELECT * FROM public.profile_presence_by_id('00000000-0000-0000-0000-000000000099')")).rows).toEqual([]);
});

test("visitante sem conta não acessa tabela nem consulta de perfil", async () => {
  await login(null, "anon");
  await expect(db.query("SELECT * FROM public.profile_presence")).rejects.toThrow(/permission denied/);
  await expect(db.query("SELECT * FROM public.profile_presence_by_id($1)", [bob])).rejects.toThrow(/permission denied/);
  await login(null);
  expect((await db.query("SELECT * FROM public.profile_presence_by_id($1)", [bob])).rows).toEqual([]);
});

test("salvar escolhas próprias continua permitido sem editar outro leitor", async () => {
  await login(alice);
  expect((await db.query("UPDATE public.profile_presence SET palette='ice' WHERE user_id=$1 RETURNING palette", [alice])).rows)
    .toEqual([{ palette: "ice" }]);
  expect((await db.query("UPDATE public.profile_presence SET palette='rose' WHERE user_id=$1 RETURNING palette", [bob])).rows).toEqual([]);
  await expect(db.query("INSERT INTO public.profile_presence(user_id) VALUES($1)", [admin])).rejects.toThrow(/row-level security/);
  await login(admin);
  expect((await db.query("UPDATE public.profile_presence SET palette='rose' WHERE user_id=$1 RETURNING palette", [bob])).rows).toEqual([]);
});

test("interface usa a consulta limitada e mantém o salvamento próprio", () => {
  const source = readFileSync("src/lib/presence.ts", "utf8");
  expect(source).toContain('db.rpc("profile_presence_by_id", { p_user: id })');
  expect(source).not.toContain('.from("profile_presence")');
  expect(readFileSync("src/components/cosmetics/Presence.tsx", "utf8"))
    .toContain('db.from("profile_presence").upsert({ ...v, user_id: scene.id })');
});