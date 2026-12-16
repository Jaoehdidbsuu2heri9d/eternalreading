import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { buildCollectionsEditorSql, editorFile } from "../scripts/export-collections-editor.mjs";
import { installProfileEffectsFixture } from "./profile-anime-effects.fixture.mjs";

const modulePath = process.env.PREMIUM_PGLITE_MODULE;
const { PGlite } = await import(
  modulePath ? pathToFileURL(modulePath).href : "@electric-sql/pglite"
);
const db = new PGlite();
const scalar = async (sql, args = []) => Object.values((await db.query(sql, args)).rows[0])[0];
const login = async (uid) => {
  await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)", [uid]);
  await db.exec("SET ROLE authenticated");
};
const createReader = async () => {
  const id = await scalar("INSERT INTO auth.users VALUES(gen_random_uuid()) RETURNING id");
  await db.query("INSERT INTO profiles(id) VALUES($1)", [id]);
  return id;
};
try {
  await installProfileEffectsFixture(db);
  const loadFunction = async (file, name) => {
    const source = await readFile(
      new URL("../drizzle/migrations/" + file, import.meta.url),
      "utf8",
    );
    const start = source.indexOf("CREATE OR REPLACE FUNCTION public." + name + "(");
    assert.ok(start >= 0);
    await db.exec(source.slice(start, source.indexOf("REVOKE", start)).split("DROP POLICY")[0]);
  };
  await db.exec(`
    CREATE SCHEMA drizzle;
    CREATE TABLE drizzle.__drizzle_migrations(id serial PRIMARY KEY, hash text, created_at bigint);
    INSERT INTO frame_categories(slug,name) VALUES ('fantasia','Fantasia'),('elemental','Elemental');
    ALTER TABLE cosmetics ADD COLUMN media_url text, ADD COLUMN media_path text, ADD COLUMN media_type text DEFAULT 'image';
    ALTER TABLE profiles ADD COLUMN gif_banner_path text, ADD COLUMN gif_banner_equipped boolean DEFAULT false;
    GRANT SELECT ON profiles TO authenticated;
    ALTER TABLE cosmetics ENABLE ROW LEVEL SECURITY;
    CREATE POLICY visible ON cosmetics FOR SELECT TO authenticated USING (active OR public.has_role(auth.uid(),'admin'));
    CREATE POLICY manage ON cosmetics FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
  `);
  await loadFunction("0002_community_features.sql", "unequip_cosmetic");
  await loadFunction("0010_coins_shop_effects.sql", "set_gif_banner");
  const { sql, previous, target } = await buildCollectionsEditorSql();
  assert.equal(await readFile(editorFile, "utf8"), sql);
  await assert.rejects(db.exec(sql), /Histórico diferente/);
  await db.exec("ROLLBACK");
  for (const m of previous) {
    await db.query("INSERT INTO drizzle.__drizzle_migrations(hash,created_at) VALUES($1,$2)", [
      m.hash,
      m.folderMillis,
    ]);
  }
  await db.exec(sql);
  assert.equal(
    await scalar("SELECT count(*)::int FROM drizzle.__drizzle_migrations WHERE hash=$1", [
      target.hash,
    ]),
    1,
  );
  await assert.rejects(db.exec(sql), /já está registrada/);
  await db.exec("ROLLBACK");
  for (const art of (
    await db.query(
      "select media_url from cosmetics where collection_slug is not null and media_url is not null",
    )
  ).rows) {
    assert.match(art.media_url, /^\/collections\/[a-z]+\.(jpg|png|svg)$/);
    const source = await readFile(new URL("../public" + art.media_url, import.meta.url));
    assert.ok(source.byteLength > 0);
    if (art.media_url.endsWith(".png")) {
      assert.equal(source.readUInt32BE(16), source.readUInt32BE(20));
      assert.equal(source[25], 6, "Frame requires an alpha channel");
    }
  }
  const a = await createReader();
  const b = await createReader();
  await db.query("INSERT INTO user_roles VALUES($1,'admin')", [b]);
  await db.query("INSERT INTO coin_wallets(user_id,balance) VALUES($1,3000)", [a]);
  await db.query(
    "UPDATE profiles SET plan='eternal',gif_banner_path=id::text||'/my.gif',gif_banner_equipped=true WHERE id=$1",
    [a],
  );
  const save = (before, after) => db.query("SELECT save_cosmetic_outfit($1,$2)", [before, after]);
  const id = (slug) => scalar("SELECT id FROM cosmetics WHERE slug=$1", [slug]);
  const buy = (sku, price) => scalar("SELECT buy_cosmetic_quoted($1,$2)", [sku, price]);
  const equipped = () =>
    scalar(
      "SELECT array_agg(cosmetic_id ORDER BY cosmetic_id) FROM user_cosmetics WHERE equipped AND user_id=auth.uid()",
    );
  await db.exec("SET ROLE anon");
  await assert.rejects(save([], []), /permission denied/);
  await assert.rejects(scalar("SELECT count(*) FROM cosmetic_collections"), /permission denied/);
  await login(b);
  const insert =
    "INSERT INTO cosmetic_collections(slug,name,description,category,accent,secondary) VALUES('test','Teste','Prévia','anime','#aabbcc','#112233')";
  await db.exec(insert);
  await db.exec("UPDATE cosmetic_collections SET name='Rascunho' WHERE slug='test'");
  assert.equal(await scalar("SELECT name FROM cosmetic_collections WHERE slug='test'"), "Rascunho");
  await login(a);
  assert.equal(await scalar("SELECT count(*)::int FROM cosmetic_collections"), 2);
  await assert.rejects(db.exec(insert.replace("'test'", "'extra'")), /row-level security/);
  assert.equal((await db.query("UPDATE cosmetic_collections SET active=false")).affectedRows, 0);
  assert.equal((await db.query("UPDATE cosmetics SET coin_price=0")).affectedRows, 0);
  assert.equal(
    await scalar("SELECT count(*)::int FROM cosmetics WHERE collection_slug IS NOT NULL"),
    16,
  );
  const free = await id("lunar-perola"),
    second = await id("rubro-lanterna"),
    frame = await id("lunar-carpa"),
    banner = await id("rubro-portao");
  await assert.rejects(buy(frame, 0), /price changed/);
  await buy(free, 0);
  await buy(second, 0);
  await assert.rejects(buy(free, 0), /already owned/);
  assert.equal(await scalar("SELECT count(*)::int FROM coin_transactions"), 0);
  await save([], [free]);
  await assert.rejects(save([], [second]), /outfit changed/);
  await assert.rejects(save([free], [free, second]), /invalid outfit/);
  await assert.rejects(save([free], [second, frame]), /not owned/);
  assert.deepEqual(await equipped(), [free]);
  assert.equal(await buy(frame, 1650), 1350);
  assert.equal(await buy(banner, 950), 400);
  await assert.rejects(buy(frame, 1650), /already owned/);
  await save([free], [frame, banner, second]);
  assert.deepEqual(await equipped(), [frame, banner, second].sort());
  assert.equal(await scalar("SELECT gif_banner_equipped FROM profiles WHERE id=auth.uid()"), false);
  assert.equal(
    await scalar("SELECT gif_banner_path FROM profiles WHERE id=auth.uid()"),
    a + "/my.gif",
  );
  await login(b);
  await assert.rejects(save([], [frame]), /not owned/);
  await login(a);
  await save([banner, second, frame], []);
  assert.equal(await equipped(), null);
  assert.equal(
    await scalar("SELECT count(*)::int FROM user_cosmetics WHERE user_id=auth.uid()"),
    4,
  );
  assert.equal(await scalar("SELECT count(*)::int FROM coin_transactions"), 2);
  console.log(
    "OK — instalação, permissões, resgate, preço, compra, editor atômico e banner pessoal",
  );
} finally {
  await db.close();
}
