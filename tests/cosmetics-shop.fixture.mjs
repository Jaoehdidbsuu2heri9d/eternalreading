import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

function realFunction(source, name) {
  const start = source.indexOf(`CREATE OR REPLACE FUNCTION public.${name}(`);
  assert.ok(start >= 0, `Missing real function ${name}`);
  const body = /\bAS\s+(\$[a-z_]*\$)/i.exec(source.slice(start));
  assert.ok(body, `Missing body for ${name}`);
  const end = source.indexOf(`${body[1]};`, start + body.index + body[0].length);
  assert.ok(end > start, `Missing end for ${name}`);
  return source.slice(start, end + body[1].length + 1);
}

/** Install only in a fresh, isolated test database. No network or credentials. */
export async function installCosmeticsShopFixture(db) {
  await db.exec(await readFile(new URL('./premium-db.fixture.sql', import.meta.url), 'utf8'));
  // Actual shop fields/constraints extend the common minimal pre-0052 fixture.
  await db.exec(`
    ALTER TABLE cosmetics
      ADD COLUMN coin_price integer CHECK(coin_price IS NULL OR coin_price>=0),
      ADD COLUMN sold integer NOT NULL DEFAULT 0,
      ADD COLUMN featured boolean NOT NULL DEFAULT false,
      ADD COLUMN updated_at timestamptz NOT NULL DEFAULT now(),
      ADD CONSTRAINT fixture_stock CHECK(stock IS NULL OR stock>=0),
      ADD CONSTRAINT fixture_kind CHECK(kind IN('banner','frame','border','badge','title','background','effect','theme')),
      ADD CONSTRAINT fixture_rarity CHECK(rarity IN('common','uncommon','rare','epic','legendary','mythic','secret')),
      ADD CONSTRAINT fixture_animation CHECK(animation IN('none','pulse','spin','shimmer','glow','drift')),
      ADD CONSTRAINT fixture_availability CHECK(availability IN('unlockable','shop','event','subscription','exclusive','limited'));
    ALTER TABLE coin_wallets ADD CONSTRAINT fixture_balance CHECK(balance>=0);
    ALTER TABLE coin_transactions ADD CONSTRAINT fixture_nonzero CHECK(amount<>0);
    CREATE TABLE subscription_plans(id public.plan_tier PRIMARY KEY,price_cents integer NOT NULL);
    INSERT INTO subscription_plans VALUES('eternal',800),('eternal_sunshine',1300);
    GRANT SELECT ON cosmetics,user_cosmetics,coin_wallets,coin_transactions,cosmetic_events TO authenticated;
  `);
  const [coinsSource, framesSource, adminSource, cosmeticsSource] = await Promise.all([
    readFile(new URL('../drizzle/migrations/0010_coins_shop_effects.sql', import.meta.url), 'utf8'),
    readFile(new URL('../drizzle/migrations/0021_frames_v2.sql', import.meta.url), 'utf8'),
    readFile(new URL('../drizzle/migrations/0005_admin_hierarchy.sql', import.meta.url), 'utf8'),
    readFile(new URL('../drizzle/migrations/0008_cosmetics_v2.sql', import.meta.url), 'utf8'),
  ]);
  await db.exec(realFunction(coinsSource, 'coins_apply'));
  for (const name of ['cosmetic_available', 'buy_cosmetic', 'equip_cosmetic']) await db.exec(realFunction(framesSource, name));
  await db.exec(realFunction(adminSource, 'write_admin_log'));
  await db.exec(realFunction(cosmeticsSource, 'log_cosmetic_change'));
  await db.exec(`
    CREATE TRIGGER cosmetics_log AFTER INSERT OR UPDATE OR DELETE ON cosmetics FOR EACH ROW EXECUTE FUNCTION log_cosmetic_change();
    REVOKE ALL ON FUNCTION coins_apply(uuid,integer,text,text,text,uuid,uuid),write_admin_log(text,uuid,jsonb) FROM PUBLIC,anon,authenticated;
    REVOKE ALL ON FUNCTION buy_cosmetic(uuid),equip_cosmetic(uuid) FROM PUBLIC,anon;
    GRANT EXECUTE ON FUNCTION buy_cosmetic(uuid),equip_cosmetic(uuid) TO authenticated;
  `);
  await db.exec(await readFile(new URL('../drizzle/migrations/0052_premium_immortals.sql', import.meta.url), 'utf8'));
}
