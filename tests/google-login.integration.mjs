import { PGlite } from "@electric-sql/pglite";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { readEditorMigration } from "../scripts/migration-editor-utils.mjs";

const db = new PGlite();
const { previous, target } = await readEditorMigration("0074_google_login", 74);
const user = "00000000-0000-4000-8000-000000000001";
const other = "00000000-0000-4000-8000-000000000002";
try {
  await db.exec(`
    CREATE ROLE anon; CREATE ROLE authenticated; CREATE SCHEMA auth;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$SELECT nullif(current_setting('test.uid',true),'')::uuid$$;
    CREATE TABLE auth.users(id uuid PRIMARY KEY, raw_app_meta_data jsonb);
    CREATE TABLE profiles(id uuid PRIMARY KEY);
    CREATE TABLE invite_code_uses(user_id uuid PRIMARY KEY);
    GRANT INSERT ON profiles TO authenticated;
    INSERT INTO auth.users VALUES ('${user}','{"provider":"google"}'), ('${other}','{"provider":"email"}');
    CREATE SCHEMA drizzle; CREATE TABLE drizzle.__drizzle_migrations(hash text,created_at bigint);
    INSERT INTO drizzle.__drizzle_migrations VALUES ${previous.map((m) => "('" + m.hash + "'," + m.folderMillis + ")").join(",")};
  `);
  await db.exec(await readFile("drizzle/manual/0074_google_login_editor.sql", "utf8"));
  const state = async () =>
    (await db.query("SELECT google_login_state() AS result")).rows[0].result;
  await db.exec("SET ROLE anon");
  assert.equal(await state(), "ready");
  await db.exec(`SET ROLE authenticated; SET test.uid='${user}'`);
  assert.equal(await state(), "invite");
  await assert.rejects(
    db.exec(`INSERT INTO profiles VALUES ('${user}')`),
    /google_invite_required/,
  );
  await db.exec(
    `RESET ROLE; INSERT INTO profiles VALUES ('${other}'); INSERT INTO invite_code_uses VALUES ('${user}')`,
  );
  assert.equal(await state(), "redeemed");
  await db.exec(`INSERT INTO profiles VALUES ('${user}'); DELETE FROM invite_code_uses`);
  assert.equal(await state(), "member");
  assert.equal(
    (
      await db.query(
        "SELECT hash FROM drizzle.__drizzle_migrations ORDER BY created_at DESC LIMIT 1",
      )
    ).rows[0].hash,
    target.hash,
  );
  console.log("OK Google invite, existing profiles, email and migration");
} finally {
  await db.close();
}
