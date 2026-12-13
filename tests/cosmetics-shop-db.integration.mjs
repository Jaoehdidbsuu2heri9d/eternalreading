/**
 * Isolated PostgreSQL integration checks; never connects to the live database.
 * Run: PREMIUM_PGLITE_MODULE=/absolute/path/to/@electric-sql/pglite/dist/index.js
 *      node tests/cosmetics-shop-db.integration.mjs
 * The purchase, equipment, ledger and catalog audit functions come from the
 * existing migrations. PGlite serializes queries: retries below are not a
 * substitute for a multi-session PostgreSQL concurrency test.
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { installCosmeticsShopFixture } from './cosmetics-shop.fixture.mjs';

const modulePath = process.env.PREMIUM_PGLITE_MODULE;
const { PGlite } = await import(modulePath ? pathToFileURL(modulePath).href : '@electric-sql/pglite');
const db = new PGlite();
const migration = await readFile(new URL('../drizzle/migrations/0053_cosmetic_effects_shop.sql', import.meta.url), 'utf8');
let passed = 0;

// Verified pre-change prices, independently paired with their approved targets.
const prices = [
  ['frame-aura', 200, 300], ['frame-aurora-loja', 200, 300], ['aurora-prism-frame', 250, 350],
  ['aura-neon', 300, 450], ['frame-neon-pulse', 300, 450], ['aura-particulas', 400, 550],
  ['frame-energia', 500, 700], ['frame-gelo', 500, 700], ['phantom-circuit-frame', 500, 700],
  ['aura-raio', 600, 850], ['cotton-kitten-frame', 650, 900], ['bg-nebulosa-loja', 700, 950],
  ['frame-chamas', 800, 1100], ['midnight-cat-frame', 800, 1100], ['celestial-tempest-frame', 850, 1150],
  ['aura-chama', 900, 1250], ['frame-runas', 900, 1250], ['easter-bunny-frame', 950, 1300],
  ['oni-flame-frame', 1000, 1350], ['halloween-pumpkin-frame', 1050, 1450], ['bunny-dreamland-frame', 1150, 1600],
  ['frame-galaxia', 1200, 1650], ['moonlit-garden-frame', 1200, 1650], ['sakura-spring-frame', 1200, 1650],
  ['kitsune-spirit-frame', 1250, 1700], ['christmas-wonderland-frame', 1300, 1800], ['halloween-phantom-frame', 1300, 1800],
  ['solar-crown-frame', 1300, 1800], ['christmas-spark-frame', 1400, 1900], ['aura-sol', 1600, 2200],
  ['celestial-dragon-frame', 1600, 2200], ['frame-sombra', 1600, 2200], ['crimson-eclipse-frame', 1800, 2450],
  ['galaxy-sovereign-frame', 2300, 3150], ['eternal-phoenix-frame', 2400, 3250], ['void-secret-frame', 2400, 3250],
];
const effects = [
  ['aurora', 1400, 'epic'], ['starfall', 1600, 'epic'], ['sakura', 1500, 'epic'],
  ['embers', 1900, 'legendary'], ['prism', 2200, 'legendary'], ['eclipse', 2800, 'mythic'],
];

async function scalar(sql, args = []) {
  return Object.values((await db.query(sql, args)).rows[0])[0];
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
async function asUser(user, run, role = 'authenticated') {
  assert.ok(['authenticated', 'anon'].includes(role));
  await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)", [user ?? '']);
  await db.exec(`SET ROLE ${role}`);
  try { return await run(); }
  finally { await db.exec('RESET ROLE'); }
}
async function freshUser(balance = 0, plan = 'free') {
  const id = await scalar('INSERT INTO auth.users VALUES(gen_random_uuid()) RETURNING id');
  await db.query('INSERT INTO profiles(id,plan) VALUES($1,$2)', [id, plan]);
  if (balance > 0) await scalar("SELECT coins_apply($1,$2,'admin','Fixture balance',NULL,NULL,NULL)", [id, balance]);
  return id;
}
async function itemId(slug) { return scalar('SELECT id FROM cosmetics WHERE slug=$1', [slug]); }
async function buy(user, item, price) {
  return asUser(user, () => scalar('SELECT buy_cosmetic_quoted($1,$2)', [item, price]));
}
async function createItem(overrides = {}) {
  const slug = `fixture-${await scalar('SELECT gen_random_uuid()')}`;
  const item = {
    slug, name: slug, description: 'Fixture shop item', kind: 'effect', rarity: 'common', preview: '#000000',
    coin_price: 100, in_shop: true, availability: 'shop', ...overrides,
  };
  const fields = Object.keys(item);
  // Only hard-coded fixture keys reach this statement; no external input.
  return scalar(`INSERT INTO cosmetics(${fields.join(',')}) VALUES(${fields.map((_, i) => `$${i + 1}`).join(',')}) RETURNING id`, Object.values(item));
}
async function snapshot(tables) {
  const values = {};
  for (const table of tables) {
    values[table] = await scalar(`SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text),'[]'::jsonb) FROM public.${table} t`);
  }
  return values;
}
const purchaseTables = ['cosmetics', 'coin_wallets', 'coin_transactions', 'user_cosmetics', 'cosmetic_events', 'admin_logs'];

try {
  await installCosmeticsShopFixture(db);
  for (const [slug, price] of prices) await createItem({ slug, kind: slug.startsWith('aura-') ? 'border' : 'frame', coin_price: price });
  const freeItem = await createItem({ slug: 'free-shop-fixture', coin_price: 0 });
  await createItem({ slug: 'exclusive-reward-fixture', in_shop: false, availability: 'exclusive', coin_price: 5000 });
  await createItem({ slug: 'subscription-reward-fixture', in_shop: false, availability: 'subscription', coin_price: null, required_plan: 'eternal' });
  const existingUser = await freshUser(5000, 'eternal');
  const existingFrame = await itemId('frame-aura');
  await db.query("INSERT INTO user_cosmetics(user_id,cosmetic_id,equipped,source,acquired_at) VALUES($1,$2,true,'shop','2026-01-01')", [existingUser, existingFrame]);
  await db.query('UPDATE cosmetics SET sold=5,stock=8 WHERE id=$1', [existingFrame]);
  await db.query("INSERT INTO subscriptions(user_id,plan,status,provider,contract_price_cents,current_period_end) VALUES($1,'eternal','active','manual',800,now()+interval '1 month')", [existingUser]);
  await db.query("INSERT INTO payments(user_id,provider,amount_cents,status) VALUES($1,'asaas',800,'PENDING')", [existingUser]);
  const preservedTables = ['coin_wallets', 'coin_transactions', 'user_cosmetics', 'subscriptions', 'subscription_plans', 'payments', 'premium_catalog', 'premium_loyalty'];
  const preservedBefore = await snapshot(preservedTables);
  const catalogBefore = (await db.query('SELECT * FROM cosmetics ORDER BY slug')).rows;
  const buyDefinition = await scalar("SELECT pg_get_functiondef('public.buy_cosmetic(uuid)'::regprocedure)");
  const equipDefinition = await scalar("SELECT pg_get_functiondef('public.equip_cosmetic(uuid)'::regprocedure)");
  await db.exec(migration);

  await test('all 36 verified prices receive their fixed approved targets', async () => {
    assert.equal(prices.length, 36);
    for (const [slug, oldPrice, target] of prices) {
      assert.equal(target, Math.ceil(oldPrice * 135 / 5000) * 50);
      assert.equal(await scalar('SELECT coin_price FROM cosmetics WHERE slug=$1', [slug]), target, slug);
    }
  });
  await test('migration preserves existing cosmetics except targeted prices, plus inventory and real billing', async () => {
    const targetBySlug = new Map(prices.map(([slug, , target]) => [slug, target]));
    for (const row of catalogBefore) {
      const after = (await db.query('SELECT * FROM cosmetics WHERE id=$1', [row.id])).rows[0];
      assert.deepEqual(after, { ...row, coin_price: targetBySlug.get(row.slug) ?? row.coin_price });
    }
    assert.deepEqual(await snapshot(preservedTables), preservedBefore);
  });
  await test('six permanent effects use the existing effect slot without granting or premium catalog inclusion', async () => {
    const rows = (await db.query("SELECT * FROM cosmetics WHERE slug LIKE 'profile-effect-%' ORDER BY slug")).rows;
    assert.equal(rows.length, 6);
    for (const [style, price, rarity] of effects) {
      const c = rows.find(row => row.slug === `profile-effect-${style}`);
      assert.equal(c.kind, 'effect'); assert.equal(c.effect.style, style); assert.equal(c.coin_price, price); assert.equal(c.rarity, rarity);
      assert.equal(c.required_plan, 'free'); assert.equal(c.required_level, 1); assert.equal(c.keep_after_plan, true);
      assert.equal(c.active, true); assert.equal(c.in_shop, true); assert.equal(c.availability, 'shop');
      assert.equal(c.starts_at, null); assert.equal(c.ends_at, null); assert.equal(c.stock, null); assert.match(c.preview, /^linear-gradient\(/);
      assert.equal(await scalar('SELECT count(*)::int FROM premium_catalog WHERE cosmetic_id=$1', [c.id]), 0);
      assert.equal(await scalar('SELECT count(*)::int FROM user_cosmetics WHERE cosmetic_id=$1', [c.id]), 0);
    }
  });
  await test('safe retry never compounds prices, duplicates items, or overwrites later admin edits', async () => {
    await db.query("UPDATE cosmetics SET coin_price=9999,description='Administrator description' WHERE slug='profile-effect-prism'");
    const before = await snapshot(purchaseTables);
    await db.exec(migration);
    assert.deepEqual(await snapshot(purchaseTables), before);
    await db.query("UPDATE cosmetics SET coin_price=2200 WHERE slug='profile-effect-prism'");
  });
  await test('fixed targets skip free, hidden, inactive and reward items and never reduce admin prices', async () => {
    const cases = [
      ['frame-aura', 'coin_price=0'], ['frame-aurora-loja', 'coin_price=NULL'],
      ['aurora-prism-frame', 'coin_price=1,in_shop=false'], ['aura-neon', 'coin_price=1,active=false'],
      ['frame-neon-pulse', "coin_price=1,availability='exclusive'"], ['aura-raio', 'coin_price=9900'],
    ];
    const originals = [];
    for (const [slug, patch] of cases) {
      originals.push((await db.query('SELECT * FROM cosmetics WHERE slug=$1', [slug])).rows[0]);
      await db.query(`UPDATE cosmetics SET ${patch} WHERE slug=$1`, [slug]);
    }
    const before = await snapshot(purchaseTables);
    await db.exec(migration);
    assert.deepEqual(await snapshot(purchaseTables), before);
    for (const c of originals) await db.query('UPDATE cosmetics SET coin_price=$1,in_shop=$2,active=$3,availability=$4 WHERE id=$5', [c.coin_price, c.in_shop, c.active, c.availability, c.id]);
  });
  await test('authenticated quoted purchase uses the original ledger, ownership, counters and audit event', async () => {
    const id = await itemId('profile-effect-aurora');
    assert.equal(await buy(existingUser, id, 1400), 3600);
    assert.deepEqual((await db.query('SELECT balance,earned,spent FROM coin_wallets WHERE user_id=$1', [existingUser])).rows[0], { balance: 3600, earned: 5000, spent: 1400 });
    assert.deepEqual((await db.query('SELECT equipped,source FROM user_cosmetics WHERE user_id=$1 AND cosmetic_id=$2', [existingUser, id])).rows[0], { equipped: false, source: 'shop' });
    const tx = (await db.query("SELECT amount,balance_after,cosmetic_id,actor_id FROM coin_transactions WHERE user_id=$1 AND source='purchase'", [existingUser])).rows;
    assert.deepEqual(tx, [{ amount: -1400, balance_after: 3600, cosmetic_id: id, actor_id: existingUser }]);
    assert.equal(await scalar('SELECT sold FROM cosmetics WHERE id=$1', [id]), 1);
    assert.equal(await scalar("SELECT price FROM cosmetic_events WHERE user_id=$1 AND cosmetic_id=$2 AND action='purchase'", [existingUser, id]), 1400);
  });
  await test('stale displayed prices fail before any wallet, stock, ownership or audit mutation', async () => {
    const id = await itemId('profile-effect-starfall');
    await db.query('UPDATE cosmetics SET coin_price=1700 WHERE id=$1', [id]);
    const before = await snapshot(purchaseTables);
    await assert.rejects(() => buy(existingUser, id, 1600), /price changed/);
    assert.deepEqual(await snapshot(purchaseTables), before);
    await db.query('UPDATE cosmetics SET coin_price=1600 WHERE id=$1', [id]);
  });
  await test('invalid, forged and missing-item quotes cannot debit Coins', async () => {
    const id = await itemId('profile-effect-eclipse');
    const before = await snapshot(purchaseTables);
    for (const quote of [-1, null]) await assert.rejects(() => buy(existingUser, id, quote), /invalid price/);
    await assert.rejects(() => buy(existingUser, id, 0), /price changed/);
    await assert.rejects(() => buy(existingUser, 'ffffffff-ffff-4fff-8fff-ffffffffffff', 100), /not for sale/);
    assert.deepEqual(await snapshot(purchaseTables), before);
  });
  await test('legacy calls and anonymous calls are denied, while the quote wrapper requires an authenticated identity', async () => {
    const id = await itemId('profile-effect-eclipse');
    const before = await snapshot(purchaseTables);
    await assert.rejects(() => asUser(existingUser, () => scalar('SELECT buy_cosmetic($1)', [id])), /permission denied/);
    await assert.rejects(() => asUser(null, () => scalar('SELECT buy_cosmetic_quoted($1,2800)', [id]), 'anon'), /permission denied/);
    await assert.rejects(() => buy(null, id, 2800), /not authenticated/);
    assert.deepEqual(await snapshot(purchaseTables), before);
  });
  await test('repeated purchase requests debit once and preserve the original ownership guard', async () => {
    const user = await freshUser(5000);
    const id = await itemId('profile-effect-prism');
    assert.equal(await buy(user, id, 2200), 2800);
    const before = await snapshot(purchaseTables);
    await assert.rejects(() => buy(user, id, 2200), /already owned/);
    assert.deepEqual(await snapshot(purchaseTables), before);
    assert.equal(await scalar("SELECT count(*)::int FROM coin_transactions WHERE user_id=$1 AND source='purchase'", [user]), 1);
  });
  await test('insufficient balance rolls back wallet initialization, stock and inventory together', async () => {
    const user = await freshUser();
    const id = await itemId('profile-effect-embers');
    const before = await snapshot(purchaseTables);
    await assert.rejects(() => buy(user, id, 1900), /insufficient coins/);
    assert.deepEqual(await snapshot(purchaseTables), before);
  });
  await test('the original plan, level, achievement, availability, stock and active checks still apply', async () => {
    const user = await freshUser(5000);
    const cases = [
      [{ required_plan: 'eternal' }, /plan required/], [{ required_level: 2 }, /level required/],
      [{ required_achievement_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' }, /achievement required/],
      [{ starts_at: '2999-01-01T00:00:00Z' }, /unavailable/],
      [{ ends_at: '2000-01-01T00:00:00Z', after_event: 'unavailable' }, /unavailable/],
      [{ stock: 0 }, /sold out/], [{ active: false }, /not for sale/], [{ in_shop: false }, /not for sale/],
    ];
    for (const [overrides, message] of cases) {
      const id = await createItem(overrides);
      const before = await snapshot(purchaseTables);
      await assert.rejects(() => buy(user, id, 100), message);
      assert.deepEqual(await snapshot(purchaseTables), before);
    }
  });
  await test('last-stock purchase remains atomic across different buyers', async () => {
    const first = await freshUser(1000), second = await freshUser(1000);
    const id = await createItem({ stock: 1 });
    assert.equal(await buy(first, id, 100), 900);
    const before = await snapshot(purchaseTables);
    await assert.rejects(() => buy(second, id, 100), /sold out/);
    assert.deepEqual(await snapshot(purchaseTables), before);
    assert.deepEqual((await db.query('SELECT stock,sold FROM cosmetics WHERE id=$1', [id])).rows[0], { stock: 0, sold: 1 });
  });
  await test('failure in the final purchase event rolls back every earlier debit and inventory change', async () => {
    const user = await freshUser(1000), id = await createItem({ stock: 1 });
    await db.exec(`CREATE FUNCTION fixture_reject_purchase() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.action='purchase' THEN RAISE EXCEPTION 'fixture late failure'; END IF; RETURN NEW; END $$;
      CREATE TRIGGER fixture_reject_purchase BEFORE INSERT ON cosmetic_events FOR EACH ROW EXECUTE FUNCTION fixture_reject_purchase();`);
    try {
      const before = await snapshot(purchaseTables);
      await assert.rejects(() => buy(user, id, 100), /fixture late failure/);
      assert.deepEqual(await snapshot(purchaseTables), before);
    } finally {
      await db.exec('DROP TRIGGER fixture_reject_purchase ON cosmetic_events; DROP FUNCTION fixture_reject_purchase();');
    }
  });
  await test('effect equipment requires ownership and swaps only the effect slot, preserving the existing frame', async () => {
    const aurora = await itemId('profile-effect-aurora'), starfall = await itemId('profile-effect-starfall');
    const outsider = await freshUser();
    await assert.rejects(() => asUser(outsider, () => scalar('SELECT equip_cosmetic($1)', [aurora])), /not owned/);
    await asUser(existingUser, () => scalar('SELECT equip_cosmetic($1)', [aurora]));
    await buy(existingUser, starfall, 1600);
    await db.query("UPDATE profiles SET plan='free' WHERE id=$1", [existingUser]);
    await asUser(existingUser, () => scalar('SELECT equip_cosmetic($1)', [starfall]));
    const equipped = (await db.query('SELECT cosmetic_id FROM user_cosmetics WHERE user_id=$1 AND equipped ORDER BY cosmetic_id', [existingUser])).rows.map(c => c.cosmetic_id);
    assert.deepEqual(equipped, [existingFrame, starfall].sort());
    assert.equal(await scalar('SELECT equipped FROM user_cosmetics WHERE user_id=$1 AND cosmetic_id=$2', [existingUser, aurora]), false);
  });
  await test('free shop items retain their zero-price purchase without a fake ledger debit', async () => {
    const user = await freshUser(100);
    assert.equal(await buy(user, freeItem, 0), 100);
    assert.equal(await scalar("SELECT count(*)::int FROM coin_transactions WHERE user_id=$1 AND source='purchase'", [user]), 0);
    assert.equal(await scalar('SELECT count(*)::int FROM user_cosmetics WHERE user_id=$1 AND cosmetic_id=$2', [user, freeItem]), 1);
  });
  await test('clients cannot write wallet, stock or inventory directly or invoke the internal ledger', async () => {
    await asUser(existingUser, async () => {
      await assert.rejects(() => db.query('UPDATE coin_wallets SET balance=999999'), /permission denied/);
      await assert.rejects(() => db.query('UPDATE cosmetics SET stock=999999'), /permission denied/);
      await assert.rejects(() => db.query('UPDATE user_cosmetics SET equipped=true'), /permission denied/);
      await assert.rejects(() => scalar("SELECT coins_apply($1,1,'admin','forged',NULL,NULL,NULL)", [existingUser]), /permission denied/);
    });
  });
  await test('wrapper is hardened and leaves the original purchase and equipment implementations intact', async () => {
    assert.equal(await scalar("SELECT pg_get_functiondef('public.buy_cosmetic(uuid)'::regprocedure)"), buyDefinition);
    assert.equal(await scalar("SELECT pg_get_functiondef('public.equip_cosmetic(uuid)'::regprocedure)"), equipDefinition);
    const security = (await db.query("SELECT prosecdef,proconfig FROM pg_proc WHERE oid='public.buy_cosmetic_quoted(uuid,integer)'::regprocedure")).rows[0];
    assert.equal(security.prosecdef, true);
    assert.ok(security.proconfig.includes('search_path=""'));
    assert.equal(await scalar("SELECT has_function_privilege('authenticated','public.buy_cosmetic(uuid)','EXECUTE')"), false);
    assert.equal(await scalar("SELECT has_function_privilege('authenticated','public.buy_cosmetic_quoted(uuid,integer)','EXECUTE')"), true);
  });
  console.log(`${passed} cosmetic shop database checks passed.`);
} finally {
  await db.close();
}
