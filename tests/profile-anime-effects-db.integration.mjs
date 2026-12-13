/** Isolated PostgreSQL checks using the original shop/ledger/equipment RPCs. */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import {
  immutableShopTables,
  installProfileEffectsFixture,
  newProfileEffects,
  snapshotTables,
} from "./profile-anime-effects.fixture.mjs";

const modulePath = process.env.PREMIUM_PGLITE_MODULE;
const { PGlite } = await import(
  modulePath ? pathToFileURL(modulePath).href : "@electric-sql/pglite"
);
const db = new PGlite();
const migration = await readFile(
  new URL("../drizzle/migrations/0054_profile_anime_effects.sql", import.meta.url),
  "utf8",
);
let passed = 0;

async function scalar(sql, values = []) {
  return Object.values((await db.query(sql, values)).rows[0])[0];
}
async function test(name, run) {
  try {
    await run();
    passed++;
    console.log(`PASS ${name}`);
  } catch (error) {
    console.error(`FAIL ${name}`);
    throw error;
  }
}
async function asUser(user, run) {
  await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)", [user ?? ""]);
  await db.exec("SET ROLE authenticated");
  try {
    return await run();
  } finally {
    await db.exec("RESET ROLE");
  }
}
async function freshUser(balance = 0) {
  const user = await scalar("INSERT INTO auth.users VALUES(gen_random_uuid()) RETURNING id");
  await db.query("INSERT INTO profiles(id) VALUES($1)", [user]);
  if (balance)
    await scalar("SELECT coins_apply($1,$2,'admin','Fixture balance',NULL,NULL,NULL)", [
      user,
      balance,
    ]);
  return user;
}
async function itemId(style) {
  return scalar("SELECT id FROM cosmetics WHERE slug=$1", [`profile-effect-${style}`]);
}
async function buy(user, style, price) {
  const id = await itemId(style);
  return asUser(user, () => scalar("SELECT buy_cosmetic_quoted($1,$2)", [id, price]));
}
const allTables = ["cosmetics", "frame_categories", "admin_logs", ...immutableShopTables];

try {
  await installProfileEffectsFixture(db);
  const existingUser = await freshUser(50000);
  const frame =
    await scalar(`INSERT INTO cosmetics(slug,name,description,kind,rarity,preview,coin_price,in_shop,availability,sold,stock,frame_category)
    VALUES('fixture-frame','Existing frame','Preserve this item','frame','epic','#aabbcc',999,true,'shop',7,11,'classica') RETURNING id`);
  const oldEffect = await itemId("aurora");
  await db.query(
    "INSERT INTO user_cosmetics(user_id,cosmetic_id,equipped,source) VALUES($1,$2,true,'shop'),($1,$3,true,'shop')",
    [existingUser, frame, oldEffect],
  );
  await db.query(
    "INSERT INTO subscriptions(user_id,plan,status,provider,contract_price_cents,current_period_end) VALUES($1,'eternal','active','manual',800,now()+interval '1 month')",
    [existingUser],
  );
  await db.query(
    "INSERT INTO payments(user_id,provider,amount_cents,status) VALUES($1,'asaas',800,'PENDING')",
    [existingUser],
  );
  const oldItems = (await db.query("SELECT * FROM cosmetics ORDER BY slug")).rows;
  const oldCategories = (await db.query("SELECT * FROM frame_categories ORDER BY slug")).rows;
  const originalState = await snapshotTables(db, immutableShopTables);
  const functions = [
    "buy_cosmetic(uuid)",
    "buy_cosmetic_quoted(uuid,integer)",
    "equip_cosmetic(uuid)",
    "coins_apply(uuid,integer,text,text,text,uuid,uuid)",
  ];
  const definitions = await Promise.all(
    functions.map((fn) => scalar("SELECT pg_get_functiondef($1::regprocedure)", [`public.${fn}`])),
  );
  await db.exec(migration);

  await test("eight permanent effects match the approved names, prices, rarities and collection foreign keys", async () => {
    assert.equal(
      await scalar("SELECT count(*)::int FROM cosmetics WHERE slug LIKE 'profile-effect-%'"),
      14,
    );
    for (const expected of newProfileEffects) {
      const row = (
        await db.query("SELECT * FROM cosmetics WHERE slug=$1", [
          `profile-effect-${expected.style}`,
        ])
      ).rows[0];
      assert.equal(row.name, expected.name);
      assert.equal(row.kind, "effect");
      assert.equal(row.rarity, expected.rarity);
      assert.equal(row.coin_price, expected.price);
      assert.equal(row.frame_category, expected.category);
      assert.equal(row.effect.style, expected.style);
      assert.ok(row.effect.intensity >= 0.85 && row.effect.intensity <= 1);
      assert.ok(row.effect.speed >= 0.8 && row.effect.speed <= 1);
      assert.equal(row.animation, "drift");
      assert.match(
        row.preview,
        /^linear-gradient\(135deg,#[0-9a-f]{6},#[0-9a-f]{6},#[0-9a-f]{6}\)$/,
      );
      assert.equal(row.required_plan, "free");
      assert.equal(row.required_level, 1);
      assert.equal(row.availability, "shop");
      assert.equal(row.in_shop, true);
      assert.equal(row.active, true);
      assert.equal(row.featured, true);
      assert.equal(row.keep_after_plan, true);
      assert.equal(row.after_event, "keep");
      assert.equal(row.stock, null);
      assert.equal(row.starts_at, null);
      assert.equal(row.ends_at, null);
      assert.equal(row.required_achievement_id, null);
    }
    assert.deepEqual(
      (
        await db.query(
          "SELECT slug,name,sort,active FROM frame_categories WHERE slug IN ('shinobi','manhwa') ORDER BY sort",
        )
      ).rows,
      [
        { slug: "shinobi", name: "Shinobi", sort: 12, active: true },
        { slug: "manhwa", name: "Manhwa", sort: 13, active: true },
      ],
    );
  });
  await test("all prior catalog rows, prices, wallets, ownership and billing remain identical", async () => {
    for (const row of oldItems)
      assert.deepEqual(
        (await db.query("SELECT * FROM cosmetics WHERE id=$1", [row.id])).rows[0],
        row,
      );
    for (const row of oldCategories)
      assert.deepEqual(
        (await db.query("SELECT * FROM frame_categories WHERE slug=$1", [row.slug])).rows[0],
        row,
      );
    assert.deepEqual(await snapshotTables(db, immutableShopTables), originalState);
  });
  await test("a repeated seed adds no duplicate items, categories, ownership or audit rows", async () => {
    const before = await snapshotTables(db, allTables);
    await db.exec(migration);
    assert.deepEqual(await snapshotTables(db, allTables), before);
  });
  await test("later administrative item and category edits survive a repeated seed", async () => {
    await db.query(
      "UPDATE cosmetics SET name='Custom storm',coin_price=5000,active=false WHERE slug='profile-effect-storm'",
    );
    await db.query(
      "UPDATE frame_categories SET name='Custom Shinobi',sort=40,active=false WHERE slug='shinobi'",
    );
    const before = await snapshotTables(db, allTables);
    await db.exec(migration);
    assert.deepEqual(await snapshotTables(db, allTables), before);
    await db.query(
      "UPDATE cosmetics SET name='Raio Shinobi',coin_price=2400,active=true WHERE slug='profile-effect-storm'",
    );
    await db.query(
      "UPDATE frame_categories SET name='Shinobi',sort=12,active=true WHERE slug='shinobi'",
    );
  });
  await test("all eight effects can be purchased through the existing quoted RPC and exact ledger", async () => {
    let balance = 50000;
    for (const effect of newProfileEffects) {
      balance -= effect.price;
      assert.equal(await buy(existingUser, effect.style, effect.price), balance);
      const id = await itemId(effect.style);
      assert.deepEqual(
        (
          await db.query(
            "SELECT source,equipped FROM user_cosmetics WHERE user_id=$1 AND cosmetic_id=$2",
            [existingUser, id],
          )
        ).rows[0],
        { source: "shop", equipped: false },
      );
      assert.deepEqual(
        (
          await db.query(
            "SELECT amount,balance_after,actor_id FROM coin_transactions WHERE user_id=$1 AND cosmetic_id=$2 AND source='purchase'",
            [existingUser, id],
          )
        ).rows,
        [{ amount: -effect.price, balance_after: balance, actor_id: existingUser }],
      );
      assert.equal(await scalar("SELECT sold FROM cosmetics WHERE id=$1", [id]), 1);
      assert.equal(
        await scalar(
          "SELECT price FROM cosmetic_events WHERE user_id=$1 AND cosmetic_id=$2 AND action='purchase'",
          [existingUser, id],
        ),
        effect.price,
      );
    }
    assert.equal(balance, 26400);
    assert.deepEqual(
      (
        await db.query("SELECT balance,earned,spent FROM coin_wallets WHERE user_id=$1", [
          existingUser,
        ])
      ).rows[0],
      { balance: 26400, earned: 50000, spent: 23600 },
    );
  });
  await test("equipping each new effect replaces only the effect slot and preserves prior items", async () => {
    for (const effect of newProfileEffects) {
      const id = await itemId(effect.style);
      await asUser(existingUser, () => scalar("SELECT equip_cosmetic($1)", [id]));
      const equipped = (
        await db.query(
          "SELECT cosmetic_id FROM user_cosmetics WHERE user_id=$1 AND equipped ORDER BY cosmetic_id",
          [existingUser],
        )
      ).rows.map((row) => row.cosmetic_id);
      assert.deepEqual(equipped, [frame, id].sort());
      assert.equal(
        await scalar("SELECT count(*)::int FROM user_cosmetics WHERE user_id=$1", [existingUser]),
        10,
      );
      assert.equal(
        await scalar("SELECT equipped FROM user_cosmetics WHERE user_id=$1 AND cosmetic_id=$2", [
          existingUser,
          oldEffect,
        ]),
        false,
      );
    }
  });
  await test("new effects retain ownership, repeat-purchase, insufficient-balance and quote checks", async () => {
    const outsider = await freshUser();
    const storm = await itemId("storm");
    let before = await snapshotTables(db, allTables);
    await assert.rejects(
      () => asUser(outsider, () => scalar("SELECT equip_cosmetic($1)", [storm])),
      /not owned/,
    );
    await assert.rejects(() => buy(existingUser, "storm", 2400), /already owned/);
    await assert.rejects(() => buy(outsider, "storm", 2400), /insufficient coins/);
    assert.deepEqual(await snapshotTables(db, allTables), before);
    const buyer = await freshUser(5000);
    await db.query("UPDATE cosmetics SET coin_price=2500 WHERE id=$1", [storm]);
    before = await snapshotTables(db, allTables);
    await assert.rejects(() => buy(buyer, "storm", 2400), /price changed/);
    assert.deepEqual(await snapshotTables(db, allTables), before);
  });
  await test("purchase, equipment, ledger definitions and quote-only permissions are unchanged", async () => {
    const after = await Promise.all(
      functions.map((fn) =>
        scalar("SELECT pg_get_functiondef($1::regprocedure)", [`public.${fn}`]),
      ),
    );
    assert.deepEqual(after, definitions);
    assert.equal(
      await scalar(
        "SELECT has_function_privilege('authenticated','public.buy_cosmetic(uuid)','EXECUTE')",
      ),
      false,
    );
    assert.equal(
      await scalar(
        "SELECT has_function_privilege('authenticated','public.buy_cosmetic_quoted(uuid,integer)','EXECUTE')",
      ),
      true,
    );
  });
  console.log(`${passed} anime profile catalog checks passed.`);
} finally {
  await db.close();
}
