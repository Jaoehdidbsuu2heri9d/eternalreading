import { readEditorMigration } from "../scripts/migration-editor-utils.mjs";
import { buildAurasEditorSql } from "../scripts/export-auras-editor.mjs";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { buildAtelierEditorSql, editorFile } from "../scripts/export-atelier-editor.mjs";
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

  for (const file of ["0058_cosmetic_collections", "0059_eclipse_ball"])
    await db.exec(
      await readFile(new URL("../drizzle/migrations/" + file + ".sql", import.meta.url), "utf8"),
    );
  await db.exec(`
    CREATE TABLE public.manga(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), title text,tags text[] DEFAULT '{}',type text DEFAULT 'manhwa',published boolean default true,deleted_at timestamptz);
    CREATE TABLE public.chapter_reads(user_id uuid,chapter_id uuid DEFAULT gen_random_uuid(),manga_id uuid,PRIMARY KEY(user_id,chapter_id));
    ALTER TABLE user_cosmetics ENABLE ROW LEVEL SECURITY;
    CREATE POLICY legacy_inventory ON user_cosmetics FOR SELECT TO authenticated USING(true);
    ALTER TABLE chapter_reads ENABLE ROW LEVEL SECURITY;
    CREATE POLICY reads ON chapter_reads FOR SELECT TO authenticated USING(user_id=auth.uid());
    GRANT SELECT ON chapter_reads TO authenticated;
  `);
  const { sql, previous } = await buildAtelierEditorSql();
  assert.equal(await readFile(editorFile, "utf8"), sql);
  await assert.rejects(db.exec(sql), /Histórico diferente/);
  await db.exec("rollback");
  for (const m of previous)
    await db.query("insert into drizzle.__drizzle_migrations(hash,created_at) values($1,$2)", [
      m.hash,
      m.folderMillis,
    ]);
  await db.exec(sql);
  await assert.rejects(db.exec(sql), /já está registrada/);
  await db.exec("rollback");
  const a = await createReader(),
    b = await createReader();
  const work = await scalar("insert into manga(title) values('Mar de jade') returning id");
  const last = await scalar(
    "insert into cosmetics(slug,name,kind,preview,rarity,animation,stock,in_shop,availability,coin_price) values('test-run','Teste','frame','#FF99CC','epic','glow',1,true,'limited',0) returning id",
  );
  const item = (slug) => scalar("select id from cosmetics where slug=$1", [slug]);
  const limited = await item("celeste-carpa"),
    dragon = await item("ascensao-dragon");
  const self = () => scalar("select my_frame_atelier()");
  const claim = () => scalar("select manhwa_frame($1,true)", [work]);
  const buy = (id) => scalar("select buy_cosmetic_quoted($1,0)", [id]);
  const progress = () => scalar("select equipped_frame_stage($1)", [a]);
  const tuning = { speed: 1.5, intensity: 0.75, color: "#aa55cc" };
  const apply = (from, to, t) =>
    db.query("select apply_styled_outfit($1,$2,$3,$4)", [[from], [to], to, t]);
  await db.exec("set role anon");
  await assert.rejects(self(), /permission denied/);
  await db.exec("reset role");
  await login(a);
  assert.equal((await self()).reads, 0);
  assert.match((await scalar("select manhwa_frame($1)", [work])).slug, /^obra-k-/);
  await assert.rejects(
    db.query("insert into frame_wishes(user_id,cosmetic_id) values($1,$2)", [b, limited]),
    /permission denied/,
  );
  await assert.rejects(db.query("update user_cosmetics set edition_no=100"), /permission denied/);
  await buy(last);
  assert.equal((await scalar("select manhwa_frame($1)", [work])).ready, false);
  await assert.rejects(claim(), /read required/);
  await assert.rejects(
    db.query("select store_outfit_preset('x',$1,$2)", [[dragon], tuning]),
    /unavailable/,
  );
  await db.query("insert into frame_wishes(cosmetic_id) values($1)", [limited]);
  await buy(limited);
  await assert.rejects(buy(limited), /already owned/);
  await buy(dragon);
  await db.query("select equip_cosmetic($1)", [limited]);
  assert.equal((await self()).frames[limited].number, 1);
  assert.equal(await progress(), null);
  await assert.rejects(apply(limited, dragon, { ...tuning, speed: 3 }), /invalid tuning/);
  assert.equal(await scalar("select cosmetic_id from user_cosmetics where equipped"), limited);
  await apply(limited, dragon, tuning);
  await assert.rejects(apply(limited, dragon, tuning), /outfit changed/);
  assert.equal(await progress(), 0);
  await db.query("select store_outfit_preset('Jade',$1,$2)", [[dragon], tuning]);
  assert.deepEqual((await self()).frames[dragon].tuning, tuning);
  assert.deepEqual((await self()).presets[0].items, [dragon]);
  assert.equal(
    await scalar("select cardinality(kinds) from atelier_sets() where slug='baile-do-eclipse'"),
    6,
  );
  for (const [delta, stage] of [
    [1, 0],
    [9, 1],
    [90, 2],
    [400, 3],
    [500, 4],
  ]) {
    await db.exec("reset role");
    await db.query(
      "insert into chapter_reads(user_id,manga_id) select $1,$2 from generate_series(1,$3::int)",
      [a, work, delta],
    );
    await login(a);
    assert.equal(await progress(), stage);
  }
  assert.equal((await claim()).owned, true);
  assert.equal((await claim()).owned, true);
  assert.equal(await scalar("select count(*)::int from user_cosmetics where source='manhwa'"), 1);
  await db.exec("reset role");
  await db.query("update manga set published=false where id=$1", [work]);
  await login(b);
  assert.equal(await claim(), null);
  assert.equal(await progress(), 4);
  await assert.rejects(buy(last), /sold out/);
  assert.equal(await scalar("select count(*)::int from user_cosmetics where source='manhwa'"), 0);
  await db.exec("delete from frame_wishes; delete from outfit_presets");
  assert.deepEqual((await self()).presets, []);
  assert.equal((await self()).reads, 0);
  await assert.rejects(db.query("select tune_equipped_frame($1,null)", [dragon]), /not equipped/);
  await buy(limited);
  assert.equal((await self()).frames[limited].number, 2);
  await db.exec("reset role");
  await assert.rejects(
    db.query("update cosmetics set stock=500 where id=$1", [limited]),
    /check constraint/,
  );
  assert.equal(await scalar("select stock from cosmetics where id=$1", [limited]), 498);
  await login(a);
  assert.deepEqual((await self()).wishes, [limited]);
  assert.equal((await self()).presets.length, 1);
  for (let i = 0; i < 7; i++)
    await db.query("select store_outfit_preset($1,$2,null)", ["Look" + i, [dragon]]);
  await assert.rejects(
    db.query("select store_outfit_preset('Nove',$1,null)", [[dragon]]),
    /preset limit/,
  );
  await apply(dragon, limited, null);
  assert.equal((await self()).frames[limited].number, 1);
  assert.equal(await scalar("select count(*)::int from coin_transactions"), 0);
  console.log(
    "Ateliê OK • instalação, propriedade, privacidade, evolução, visuais, manhwa e séries",
  );
  await db.exec("reset role");
  const upgrade = await buildAurasEditorSql();
  await db.exec(upgrade.sql);
  const shadow = await item("aura-shadow");
  const ruby = await item("aura-ruby");
  await db.query(
    "insert into coin_wallets(user_id,balance) values($1,5000) on conflict(user_id) do update set balance=5000",
    [a],
  );
  await login(a);
  assert.deepEqual((await self()).thresholds, [0, 50, 150, 500, 1000, 2500]);
  assert.equal((await self()).frames[limited].number, 1);
  const purchase = () => scalar("select buy_cosmetic_quoted($1,3600)", [shadow]);
  assert.equal(await purchase(), 1400);
  await assert.rejects(purchase(), /already owned/);
  assert.equal(await scalar("select balance from coin_wallets where user_id=$1", [a]), 1400);
  const equip = (from, to, t) => db.query("select apply_aura_outfit($1,$2,$3)", [[from], [to], t]);
  await assert.rejects(equip(limited, ruby, null), /unavailable/);
  for (const bad of [
    { stage: 5 },
    { intensity: 1.01 },
    { speed: 1.51 },
    { color: "url(x)" },
    { stage: null },
    { evil: true },
  ]) {
    await assert.rejects(equip(limited, shadow, { ...tuning, ...bad }), /invalid/);
  }
  assert.equal(
    await scalar("select cosmetic_id from user_cosmetics where equipped and user_id=$1", [a]),
    limited,
  );
  await equip(limited, shadow, null);
  assert.equal(await progress(), 4);
  await equip(shadow, shadow, { ...tuning, stage: 2, intensity: 0 });
  assert.equal(await progress(), 2);
  await db.query("select edit_aura_preset('Jade','Luar',false)");
  await db.query("select edit_aura_preset('Luar','Eco',true)");
  await db.query("select store_outfit_preset('Dragão',$1,$2)", [[shadow], tuning]);
  await assert.rejects(db.query("select edit_aura_preset('Luar','11',true)"), /preset limit/);
  await db.query("select edit_aura_preset('Eco','Eco',false,$1,null)", [[shadow]]);
  assert.equal((await self()).presets.length, 10);
  await db.exec("reset role");
  await db.query(
    "insert into chapter_reads(user_id,manga_id) select $1,$2 from generate_series(1,1500)",
    [a, work],
  );
  await db.query(
    "insert into chapter_reads select * from chapter_reads where user_id=$1 on conflict do nothing",
    [a],
  );
  await login(a);
  assert.equal((await self()).reads, 2500);
  await equip(shadow, shadow, null);
  assert.equal(await progress(), 5);
  await db.exec("reset role");
  await db.query("update cosmetics set required_plan='eternal',keep_after_plan=false where id=$1", [
    shadow,
  ]);
  await login(a);
  await assert.rejects(equip(shadow, shadow, null), /unavailable/);
  await db.exec("reset role");
  await login(b);
  await assert.rejects(db.query("select edit_aura_preset('Eco','Outro',false)"), /unknown preset/);
  console.log(
    "Ascensão OK • preço, titularidade, acesso, fases, limites, renomear, duplicar e ajustar",
  );
  await db.exec("reset role");
  const relicSql = await readFile(
    new URL("../drizzle/manual/0062_reliquias_do_crepusculo_editor.sql", import.meta.url),
    "utf8",
  );
  const source = await readFile(
    new URL("../drizzle/migrations/0062_reliquias_do_crepusculo.sql", import.meta.url),
    "utf8",
  );
  assert.ok(relicSql.includes(source));
  await db.exec(relicSql);
  await db.exec(source);
  await login(a);
  assert.equal(
    await scalar(
      "select count(*)::int from cosmetics where collection_slug='reliquias-do-crepusculo' and active and in_shop and kind='frame'",
    ),
    16,
  );
  const cat = await item("relic-cat");
  const balance = await scalar("select balance from coin_wallets where user_id=$1", [a]);
  assert.equal(await scalar("select buy_cosmetic_quoted($1,550)", [cat]), balance - 550);
  await db.query("select equip_cosmetic($1)", [cat]);
  assert.equal(
    await scalar("select equipped from user_cosmetics where user_id=$1 and cosmetic_id=$2", [
      a,
      cat,
    ]),
    true,
  );
  console.log("Relíquias OK • instalação, reexecução, 16 molduras, compra e equipamento");
  await db.exec("reset role");
  const packs = await readFile(
    new URL("../drizzle/manual/0063_conjuntos_supremos_editor.sql", import.meta.url),
    "utf8",
  );
  assert.ok(
    packs.includes(
      await readFile(
        new URL("../drizzle/migrations/0063_conjuntos_supremos.sql", import.meta.url),
        "utf8",
      ),
    ),
  );
  await db.exec(packs);
  // The three intervening migrations do not change the cosmetic tables.
  const { previous: history, original } = await readEditorMigration("0067_transcendentes", 67);
  for (const migration of history.slice(64)) {
    await db.query("INSERT INTO drizzle.__drizzle_migrations(hash,created_at) VALUES($1,$2)", [
      migration.hash,
      migration.folderMillis,
    ]);
  }
  const cinema = await readFile(
    new URL("../drizzle/manual/0067_transcendentes_editor.sql", import.meta.url),
    "utf8",
  );
  assert.ok(cinema.includes(original));
  await db.exec(cinema);
  const domains = await readFile(
    new URL("../drizzle/manual/0068_dominios_editor.sql", import.meta.url),
    "utf8",
  );
  assert.ok(domains.includes((await readEditorMigration("0068_dominios", 68)).original));
  await db.exec(domains);
  const gold = await readFile(
    new URL("../drizzle/manual/0069_eternalgold_editor.sql", import.meta.url),
    "utf8",
  );
  assert.ok(gold.includes((await readEditorMigration("0069_eternalgold", 69)).original));
  await db.exec(gold);
  const presence = await readFile(
    new URL("../drizzle/manual/0070_eternal_presence_editor.sql", import.meta.url),
    "utf8",
  );
  assert.ok(presence.includes((await readEditorMigration("0070_eternal_presence", 70)).original));
  await db.exec(presence);
  const client = await createReader();
  const wallet = () => scalar("SELECT balance FROM coin_wallets WHERE user_id=$1", [client]);
  const count = () => scalar("SELECT count(*)::int FROM user_cosmetics WHERE user_id=$1", [client]);
  const title = await item("supreme-sol-title");
  const companion = await item("supreme-sol-frame");
  const order = (id = title, price = 6000) =>
    scalar("SELECT buy_cosmetic_quoted($1,$2)", [id, price]);
  await login(client);
  await assert.rejects(order(), /insufficient/);
  await assert.rejects(order(companion, 0), /not for sale/);
  await assert.rejects(db.query("SELECT equip_cosmetic($1)", [companion]), /not owned/);
  await db.exec("reset role");
  await db.query(
    "INSERT INTO coin_wallets(user_id,balance) VALUES ($1,18500) ON CONFLICT(user_id) DO UPDATE SET balance=18500",
    [client],
  );
  await db.query("UPDATE cosmetics SET active=false WHERE id=$1", [companion]);
  await login(client);
  await assert.rejects(order(), /unavailable set/);
  assert.equal(await count(), 0);
  assert.equal(await wallet(), 18500);
  await db.exec("reset role");
  await db.query("UPDATE cosmetics SET active=true WHERE id=$1", [companion]);
  await login(client);
  await assert.rejects(order(title, 1), /price changed/);
  assert.equal(await order(), 12500);
  await assert.rejects(order(), /already owned/);
  assert.equal(await count(), 5);
  assert.equal(await wallet(), 12500);
  assert.equal(
    await scalar("SELECT count(*)::int FROM coin_transactions WHERE user_id=$1", [client]),
    1,
  );
  const full = await scalar(
    "SELECT array_agg(cosmetic_id) FROM user_cosmetics WHERE user_id=$1 AND NOT equipped",
    [client],
  );
  assert.equal(full.length, 5);
  await db.query("SELECT save_cosmetic_outfit($1,$2)", [[], full]);
  assert.equal(
    await scalar("SELECT count(*)::int FROM user_cosmetics WHERE equipped AND user_id=$1", [
      client,
    ]),
    5,
  );
  for (const house of ["lua", "nox"]) await order(await item("supreme-" + house + "-title"));
  assert.equal(await count(), 15);
  assert.equal(await wallet(), 500);
  console.log(
    "Supremos OK • compra única, entrega integral, saldo, preço, repetição e equipamento",
  );
  await db.exec("reset role");
  await db.query("UPDATE coin_wallets SET balance=60000 WHERE user_id=$1", [client]);
  await login(client);
  const films = ["ronin", "jade", "chrono", "kitsune", "astral", "ignis"];
  const worlds = ["volta", "corvus", "lyra", "tora"];
  const missing = await item("supreme-volta-theme");
  const first = await item("supreme-volta-title");
  await db.exec("reset role");
  await db.query("UPDATE cosmetics SET active=false WHERE id=$1", [missing]);
  await login(client);
  await assert.rejects(order(first), /unavailable set/);
  assert.equal(await wallet(), 60000);
  assert.equal(await count(), 15);
  await db.exec("reset role");
  await db.query("UPDATE cosmetics SET active=true WHERE id=$1", [missing]);
  await login(client);
  for (const [index, key] of [...films, ...worlds].entries()) {
    const slug = "supreme-" + key;
    const offer = await item(slug + "-title");
    await assert.rejects(order(await item(slug + "-frame"), 0), /not for sale/);
    await assert.rejects(order(offer, 1), /price changed/);
    assert.equal(await order(offer), 54000 - index * 6000);
    await assert.rejects(order(offer), /already owned/);
    const pieces = await scalar(
      "SELECT array_agg(c.id) FROM user_cosmetics u JOIN cosmetics c ON u.cosmetic_id=c.id WHERE u.user_id=$1 AND c.collection_slug=$2",
      [client, slug],
    );
    assert.equal(pieces.length, worlds.includes(key) ? 8 : 5);
    const current = await scalar(
      "SELECT array_agg(cosmetic_id) FROM user_cosmetics WHERE user_id=$1 AND equipped",
      [client],
    );
    await db.query("SELECT save_cosmetic_outfit($1,$2)", [current, pieces]);
  }
  assert.equal(await wallet(), 0);
  assert.equal(await count(), 77);
  console.log("Domínios OK • quatro compras, 32 peças, conjunto incompleto e equipamento");
  console.log("Transcendentes OK • seis compras, 30 peças, preço e equipamento");

  await db.exec("reset role");
  const lion = await item("supreme-aureon-frame");
  const angel = await item("supreme-seraphine-frame");
  const buyGold = (id, price = 10000) =>
    scalar("SELECT buy_eternalgold_quoted($1,$2)", [id, price]);
  const lastBuyer = await createReader();
  await db.query("UPDATE coin_wallets SET balance=20000 WHERE user_id=$1", [client]);
  await db.query(
    "INSERT INTO coin_wallets(user_id,balance) VALUES ($1,10000) ON CONFLICT(user_id) DO UPDATE SET balance=10000",
    [lastBuyer],
  );
  await db.exec("UPDATE cosmetics SET active=false WHERE slug='supreme-aureon-title'");
  await login(client);
  await assert.rejects(buyGold(lion, 1), /price changed/);
  await assert.rejects(buyGold(lion), /unavailable set/);
  assert.equal(await wallet(), 20000);
  assert.equal(await count(), 77);
  await db.exec("reset role");
  await db.exec("UPDATE cosmetics SET active=true WHERE slug='supreme-aureon-title'");
  await login(client);
  await assert.rejects(order(await item("supreme-aureon-title"), 0), /not for sale/);
  await assert.rejects(buyGold(first), /unavailable set/);
  assert.equal(await buyGold(lion), 1);
  await assert.rejects(buyGold(lion), /already owned/);
  assert.equal(await wallet(), 10000);
  assert.equal(await count(), 85);
  assert.equal(await scalar("SELECT stock FROM cosmetics WHERE id=$1", [lion]), 99);
  await db.query(
    "SELECT save_cosmetic_outfit(ARRAY(SELECT cosmetic_id FROM user_cosmetics WHERE user_id=$1 AND equipped), ARRAY(SELECT id FROM cosmetics WHERE collection_slug='supreme-aureon'))",
    [client],
  );
  assert.equal(await scalar("SELECT edition_no FROM user_cosmetics WHERE user_id=$1 AND cosmetic_id=$2 AND equipped", [client, lion]), 1);
  await db.exec("reset role");
  await db.query("UPDATE cosmetics SET sold=99, stock=1 WHERE id=$1", [lion]);
  await login(lastBuyer);
  assert.equal(await buyGold(lion), 100);
  await db.query("SELECT equip_cosmetic($1)", [lion]);
  await login(a);
  await assert.rejects(buyGold(lion), /sold out/);
  await login(client);
  assert.equal(await buyGold(angel), 1);
  assert.equal(await wallet(), 0);
  assert.equal(await count(), 93);
  console.log("EternalGold OK • 8 peças, preço, rollback, equipamento e séries independentes de 001 a 100");
  await db.exec("reset role");
  const monarch = await item("supreme-umbra-title");
  await db.query("UPDATE coin_wallets SET balance=15000 WHERE user_id=$1", [client]);
  await login(client);
  await assert.rejects(order(monarch, 10000));
  await order(monarch, 15000);
  assert.equal(await wallet(), 0);
  assert.equal(await count(), 101);
  await db.query("INSERT INTO profile_presence(user_id,styles) VALUES($1,ARRAY['pet'])", [client]);
  await login(a);
  assert.equal(
    (
      await db.query("UPDATE profile_presence SET palette='ice' WHERE user_id=$1 RETURNING *", [
        client,
      ])
    ).rows.length,
    0,
  );
  console.log("Presence OK • preço, entrega e isolamento");
} finally {
  await db.close();
}
