/** Run with PREMIUM_PGLITE_MODULE=/absolute/path/to/@electric-sql/pglite/dist/index.js node tests/premium-db.integration.mjs.
 * Also runs with @electric-sql/pglite installed normally; test-only dependency, never in app bundle. */
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const modulePath = process.env.PREMIUM_PGLITE_MODULE;
const { PGlite } = await import(modulePath ? pathToFileURL(modulePath).href : '@electric-sql/pglite');
process.on('uncaughtException', e => { console.error(e.message, e.position ?? '', e.where ?? ''); process.exit(1); });
const db = new PGlite();
await db.exec(await readFile(new URL('./premium-db.fixture.sql',import.meta.url),'utf8'));
// Use the actual existing wallet ledger implementation, not a stub.
const coinsMigration = await readFile(new URL('../drizzle/migrations/0010_coins_shop_effects.sql',import.meta.url),'utf8');
const ledger = coinsMigration.slice(coinsMigration.indexOf('CREATE OR REPLACE FUNCTION public.coins_apply('),coinsMigration.indexOf('CREATE OR REPLACE FUNCTION public.admin_adjust_coins('));
await db.exec(ledger);
// Exercise the real equipment rules, permanent ownership and equip event log.
const framesMigration = await readFile(new URL('../drizzle/migrations/0021_frames_v2.sql',import.meta.url),'utf8');
function functionSegment(source, name, nextName) {
  const start=source.indexOf(`CREATE OR REPLACE FUNCTION public.${name}(`);
  const end=source.indexOf(`CREATE OR REPLACE FUNCTION public.${nextName}(`,start);
  assert.ok(start>=0 && end>start,`Missing real SQL function ${name}`);
  return source.slice(start,end);
}
await db.exec(functionSegment(framesMigration,'cosmetic_available','buy_cosmetic'));
await db.exec(functionSegment(framesMigration,'equip_cosmetic','frame_popularity'));
// Preserve the execution grants installed before 0021 replaced its function body.
await db.exec('REVOKE ALL ON FUNCTION public.equip_cosmetic(uuid) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.equip_cosmetic(uuid) TO authenticated;');
await db.exec(await readFile(new URL('../drizzle/migrations/0052_premium_immortals.sql',import.meta.url),'utf8'));
let passed = 0;
const ids = {
  user:'11111111-1111-4111-8111-111111111111', other:'22222222-2222-4222-8222-222222222222',
  manual:'33333333-3333-4333-8333-333333333333', sandbox:'44444444-4444-4444-8444-444444444444',
  unverified:'55555555-5555-4555-8555-555555555555', sunshine:'66666666-6666-4666-8666-666666666666',
};
for (const id of Object.values(ids)) {await db.query('INSERT INTO auth.users VALUES($1)',[id]);await db.query('INSERT INTO profiles(id) VALUES($1)',[id]);}
async function login(user=ids.user){await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)",[user??'']);}
async function scalar(sql,args=[]){const r=await db.query(sql,args);return Object.values(r.rows[0])[0];}
async function test(name,fn){try{await fn();passed++;process.stdout.write(`PASS ${name}\n`);}catch(e){process.stderr.write(`FAIL ${name}\n`);throw e;}}
async function payment({user=ids.user,plan='eternal',provider='asaas',verified=true,offset=0,status='RECEIVED',price=800,sub=null,monthOffset=0,legacy=false}={}){
  const customer='cus_'+user;
  const subId=sub??await scalar(`INSERT INTO subscriptions(user_id,plan,status,provider,external_id,external_customer_id,contract_price_cents,current_period_end)
    VALUES($1,$2,'active',$3,gen_random_uuid()::text,$4,$5,now()+interval '2 months') RETURNING id`,[user,plan,provider,customer,price]);
  const paymentId=await scalar(`INSERT INTO payments(user_id,subscription_id,provider,external_id,amount_cents,status,due_date,paid_at)
    VALUES($1,$2,$3,gen_random_uuid()::text,$4,$5,(CURRENT_DATE+($6||' months')::interval+($7||' days')::interval)::date,now()+($7||' seconds')::interval) RETURNING id`,[user,subId,provider,price,status,monthOffset,offset]);
  if(verified) await db.query(`INSERT INTO payment_events(provider,event_id,event_type,payload,processed)
    SELECT 'asaas',gen_random_uuid()::text,'VERIFIED_PAYMENT',jsonb_build_object('id',p.external_id,'status','RECEIVED','dueDate',p.due_date,'subscription',s.external_id,'customer',s.external_customer_id),true FROM payments p JOIN subscriptions s ON s.id=p.subscription_id WHERE p.id=$1`,[paymentId]);
  if(legacy) await db.query("SELECT coins_apply($1,500,'subscription','Bônus antigo','sub:'||$2::text,NULL,NULL)",[user,subId]);
  return {subId,paymentId};
}
await login();
const first = await payment({legacy:true});
let hub;
await test('verified first cycle counts existing activation Coins once',async()=>{
  hub=await scalar('SELECT premium_hub()');
  assert.equal(hub.available,true);assert.equal(hub.plan,'eternal');assert.equal(hub.cycle.coinsClaimed,true);assert.equal(hub.cycle.coinsAlreadyGranted,500);assert.equal(hub.balance,500);assert.equal(hub.loyalty.paidMonths,1);assert.equal(hub.loyalty.milestones[0].earned,true);
  assert.equal(await scalar('SELECT count(*)::int FROM premium_cycles'),1);
});
await test('repeat hub and repeated coin claim do not grant again',async()=>{
  await scalar('SELECT premium_hub()');
  assert.equal((await scalar('SELECT premium_claim_coins($1)',[first.paymentId])).claimed,false);
  assert.equal(await scalar('SELECT balance FROM coin_wallets WHERE user_id=$1',[ids.user]),500);
});
await test('Eternal chooses one guaranteed permanent cosmetic',async()=>{
  const item=hub.collection.find(x=>x.requiredPlan==='eternal');
  const r=await scalar('SELECT premium_claim_cosmetic($1,$2)',[first.paymentId,item.id]);assert.equal(r.claimed,true);
  assert.equal((await scalar('SELECT premium_claim_cosmetic($1,$2)',[first.paymentId,item.id])).claimed,false);
  const next=hub.collection.find(x=>x.requiredPlan==='eternal'&&x.id!==item.id);
  await assert.rejects(()=>scalar('SELECT premium_claim_cosmetic($1,$2)',[first.paymentId,next.id]),/escolhas/);
  assert.equal(await scalar('SELECT count(*)::int FROM user_cosmetics WHERE user_id=$1 AND cosmetic_id=$2',[ids.user,item.id]),1);
});
await test('another user cannot redeem someone else cycle',async()=>{
  await login(ids.other);await assert.rejects(()=>scalar('SELECT premium_claim_coins($1)',[first.paymentId]),/Ciclo não encontrado/);await login();
});
await test('duplicate invoices in same month never create extra cycles',async()=>{
  await payment({sub:first.subId,offset:1});await scalar('SELECT premium_hub()');
  assert.equal(await scalar('SELECT count(*)::int FROM premium_cycles WHERE user_id=$1',[ids.user]),1);
});
await test('manual active plans get visuals and presets but no paid rewards or loyalty',async()=>{
  await db.query("INSERT INTO subscriptions(user_id,plan,status,provider) VALUES($1,'eternal_sunshine','active','manual')",[ids.manual]);
  await login(ids.manual);const h=await scalar('SELECT premium_hub()');assert.equal(h.plan,'eternal_sunshine');assert.equal(h.cycle,null);assert.equal(h.loyalty.paidMonths,0);
  await scalar("SELECT premium_save_preferences('sunshine','arcana')");
});
await test('Sandbox and missing provider verification confer no new entitlements',async()=>{
  await payment({user:ids.sandbox,provider:'asaas_sandbox'});await login(ids.sandbox);assert.equal((await scalar('SELECT premium_hub()')).plan,'free');
  await payment({user:ids.unverified,verified:false});await login(ids.unverified);const h=await scalar('SELECT premium_hub()');assert.equal(h.plan,'free');assert.equal(h.cycle,null);
});
await test('new cycle without activation credit grants once, even concurrent retry',async()=>{
  const p=await payment({user:ids.sunshine,plan:'eternal_sunshine',price:1300});await login(ids.sunshine);
  const results=await Promise.all([scalar('SELECT premium_claim_coins($1)',[p.paymentId]),scalar('SELECT premium_claim_coins($1)',[p.paymentId])]);
  assert.equal(results.filter(x=>x.claimed).length,1);assert.equal(await scalar('SELECT balance FROM coin_wallets WHERE user_id=$1',[ids.sunshine]),1000);
  const h=await scalar('SELECT premium_hub()');for(const item of h.collection.slice(0,3))await scalar('SELECT premium_claim_cosmetic($1,$2)',[p.paymentId,item.id]);
  await assert.rejects(()=>scalar('SELECT premium_claim_cosmetic($1,$2)',[p.paymentId,h.collection[3].id]),/escolhas/);
});
await test('refund blocks claims and removes active access while keeping owned cosmetics',async()=>{
  await db.query("UPDATE payments SET status='REFUNDED' WHERE user_id=$1",[ids.sunshine]);await login(ids.sunshine);
  const h=await scalar('SELECT premium_hub()');assert.equal(h.plan,'free');assert.equal(h.cycle.available,false);
  assert.equal(await scalar('SELECT count(*)::int FROM premium_cosmetic_claims WHERE user_id=$1',[ids.sunshine]),3);
});
await test('preset snapshot derives owned items and enforces limit and ownership',async()=>{
  await login();const owned=await scalar("SELECT cosmetic_id FROM user_cosmetics WHERE user_id=$1 AND source='premium_monthly' LIMIT 1",[ids.user]);await scalar('SELECT equip_cosmetic($1)',[owned]);
  const a=await scalar("SELECT premium_save_preset('Meu visual')");await scalar("SELECT premium_save_preset('Segundo')");await scalar("SELECT premium_save_preset('Terceiro')");
  await assert.rejects(()=>scalar("SELECT premium_save_preset('Quarto')"),/limite/);
  await db.query('UPDATE user_cosmetics SET equipped=false WHERE user_id=$1',[ids.user]);await scalar('SELECT premium_apply_preset($1)',[a]);
  assert.equal(await scalar('SELECT equipped FROM user_cosmetics WHERE user_id=$1 AND cosmetic_id=$2',[ids.user,owned]),true);
  assert.equal(await scalar("SELECT count(*)::int FROM cosmetic_events WHERE user_id=$1 AND cosmetic_id=$2 AND action='equip'",[ids.user,owned]),2);
  await login(ids.manual);await assert.rejects(()=>scalar('SELECT premium_apply_preset($1)',[a]),/não encontrado/);
});
await test('Eternal cannot apply Sunshine visuals, reset remains allowed after expiry',async()=>{
  await login();await assert.rejects(()=>scalar("SELECT premium_save_preferences('sunshine','arcana')"),/não incluído/);
  await scalar("SELECT premium_save_preferences('royal','royal')");await db.query("UPDATE subscriptions SET current_period_end=now()-interval '1 day' WHERE user_id=$1",[ids.user]);
  const h=await scalar('SELECT premium_hub()');assert.equal(h.plan,'free');assert.equal(h.preferences.themeId,null);
  await scalar('SELECT premium_save_preferences(NULL,NULL)');await assert.rejects(()=>scalar("SELECT premium_save_preset('Expirado')"),/ativa/);
});
await test('public identity exposes no billing data and rejects oversized lists',async()=>{
  const r=await db.query('SELECT * FROM premium_public_identity($1)',[[ids.user,ids.manual]]);
  assert.deepEqual(Object.keys(r.rows[0]).sort(),['loyalty_months','loyalty_name','plan','user_id']);
  await assert.rejects(()=>scalar('SELECT premium_public_identity($1)',[Array(101).fill(ids.user)]),/100/);
});
await test('admin writes require a role and create audit entries',async()=>{
  await assert.rejects(()=>scalar('SELECT admin_save_premium_settings(false,500,1,1000,3)'),/administração/);
  await db.query("INSERT INTO user_roles VALUES($1,'admin')",[ids.user]);
  await scalar('SELECT admin_save_premium_settings(false,500,1,1000,3)');const d=await scalar('SELECT admin_premium_dashboard()');assert.equal(d.available,true);assert.equal(d.enabled,false);
  assert.equal(await scalar('SELECT count(*)::int FROM admin_logs'),1);
  await scalar('SELECT admin_save_premium_settings(true,500,1,1000,3)');
});
await test('authenticated role cannot mutate wallet, cycles or invoke internal proof/sync',async()=>{
  await db.exec('SET ROLE authenticated');
  await assert.rejects(()=>scalar('SELECT premium_verified_payments($1)',[ids.user]),/permission denied/);
  await assert.rejects(()=>scalar('SELECT premium_sync_user($1)',[ids.user]),/permission denied/);
  await assert.rejects(()=>db.query('UPDATE premium_cycles SET coins=90000'),/permission denied/);
  await assert.rejects(()=>db.query("SELECT coins_apply($1,999,'subscription','bad','bad',NULL,NULL)",[ids.user]),/permission denied/);
  await db.exec('RESET ROLE');
});
await test('unauthenticated hub is rejected',async()=>{await login(null);await assert.rejects(()=>scalar('SELECT premium_hub()'),/Entre/);});

async function freshUser() {
  const id=await scalar('INSERT INTO auth.users VALUES(gen_random_uuid()) RETURNING id');
  await db.query('INSERT INTO profiles(id) VALUES($1)',[id]);return id;
}
await test('renewal never reuses activation credit after the first invoice is refunded',async()=>{
  const user=await freshUser();const old=await payment({user,monthOffset:-2,legacy:true});await login(user);await scalar('SELECT premium_hub()');
  await db.query("UPDATE payments SET status='REFUNDED' WHERE id=$1",[old.paymentId]);
  const next=await payment({user,sub:old.subId});const h=await scalar('SELECT premium_hub()');
  assert.equal(h.cycle.id,next.paymentId);assert.equal(h.cycle.coinsAlreadyGranted,0);assert.equal(h.cycle.coinsToClaim,500);
  await scalar('SELECT premium_claim_coins($1)',[next.paymentId]);assert.equal(await scalar('SELECT balance FROM coin_wallets WHERE user_id=$1',[user]),1000);
});
await test('visual validity is bounded by the verified invoice and subscription ends_at',async()=>{
  const user=await freshUser();const p=await payment({user});await login(user);let h=await scalar('SELECT premium_hub()');
  assert.equal(h.validUntil,h.cycle.endsAt);
  await db.query("UPDATE subscriptions SET ends_at=now()-interval '1 minute' WHERE id=$1",[p.subId]);
  h=await scalar('SELECT premium_hub()');assert.equal(h.plan,'free');assert.equal(h.cycle.available,false);
  await assert.rejects(()=>scalar('SELECT premium_claim_coins($1)',[p.paymentId]),/não está disponível/);
});
await test('loyalty accumulates distinct paid months across gaps and ignores future invoices',async()=>{
  const user=await freshUser();const p=await payment({user,monthOffset:-8});await payment({user,sub:p.subId,monthOffset:-3});await payment({user,sub:p.subId});await payment({user,sub:p.subId,monthOffset:1});
  await login(user);const h=await scalar('SELECT premium_hub()');assert.equal(h.loyalty.paidMonths,3);
  assert.deepEqual(h.loyalty.milestones.map(m=>m.earned),[true,true,false,false]);
});
await test('incomplete or mismatched financial verification never grants access',async()=>{
  const user=await freshUser();const p=await payment({user});await login(user);
  await db.query('UPDATE payments SET amount_cents=1 WHERE id=$1',[p.paymentId]);assert.equal((await scalar('SELECT premium_hub()')).plan,'free');
  await db.query('UPDATE payments SET amount_cents=800 WHERE id=$1',[p.paymentId]);
  await db.query("UPDATE payment_events SET processed=false WHERE payload->>'id'=(SELECT external_id FROM payments WHERE id=$1)",[p.paymentId]);assert.equal((await scalar('SELECT premium_hub()')).cycle,null);
  await db.query("UPDATE payment_events SET processed=true,payload=jsonb_set(payload,'{customer}','\"wrong_customer\"') WHERE payload->>'id'=(SELECT external_id FROM payments WHERE id=$1)",[p.paymentId]);assert.equal((await scalar('SELECT premium_hub()')).cycle,null);
});
await test('admin edits cannot silently turn a monthly collectible into a nonpermanent shop reward',async()=>{
  const user=await freshUser();const p=await payment({user});await login(user);const h=await scalar('SELECT premium_hub()');const c=h.collection[0];
  await db.query('UPDATE cosmetics SET keep_after_plan=false WHERE id=$1',[c.id]);
  await assert.rejects(()=>scalar('SELECT premium_claim_cosmetic($1,$2)',[p.paymentId,c.id]),/indisponível/);
  assert.equal((await scalar('SELECT premium_hub()')).collection.some(x=>x.id===c.id),false);
  await db.query('UPDATE cosmetics SET keep_after_plan=true WHERE id=$1',[c.id]);
});
await test('failed preset application leaves the currently equipped items intact',async()=>{
  await login(ids.manual);const items=(await scalar('SELECT premium_hub()')).collection.slice(0,2);
  for(const c of items) await db.query("INSERT INTO user_cosmetics(user_id,cosmetic_id,source) VALUES($1,$2,'admin') ON CONFLICT DO NOTHING",[ids.manual,c.id]);
  await scalar('SELECT equip_cosmetic($1)',[items[0].id]);const preset=await scalar("SELECT premium_save_preset('Rollback')");
  await scalar('SELECT equip_cosmetic($1)',[items[1].id]);await db.query('DELETE FROM user_cosmetics WHERE user_id=$1 AND cosmetic_id=$2',[ids.manual,items[0].id]);
  await assert.rejects(()=>scalar('SELECT premium_apply_preset($1)',[preset]),/inventário/);
  assert.equal(await scalar('SELECT equipped FROM user_cosmetics WHERE user_id=$1 AND cosmetic_id=$2',[ids.manual,items[1].id]),true);
});
await test('benefit changes apply to future verification, including accounts with no prior hub visit',async()=>{
  const existing=await freshUser();const earlier=await payment({user:existing});
  await db.query("UPDATE payment_events SET created_at=now()-interval '1 second' WHERE payload->>'id'=(SELECT external_id FROM payments WHERE id=$1)",[earlier.paymentId]);
  await login(ids.user);await scalar('SELECT admin_save_premium_settings(true,700,2,1400,4)');
  await login(existing);assert.equal((await scalar('SELECT premium_hub()')).cycle.coins,500);
  const future=await freshUser();const p=await payment({user:future,legacy:true});await login(future);const h=await scalar('SELECT premium_hub()');
  assert.equal(h.cycle.coins,700);assert.equal(h.cycle.coinsToClaim,200);assert.equal(h.cycle.choices,2);
  await scalar('SELECT premium_claim_coins($1)',[p.paymentId]);assert.equal(await scalar('SELECT balance FROM coin_wallets WHERE user_id=$1',[future]),700);
  await login(ids.user);await scalar('SELECT admin_save_premium_settings(true,500,1,1000,3)');
});
await test('appearance reads do not initialize paid cycles or grant loyalty inventory',async()=>{
  const user=await freshUser();await payment({user});await login(user);const a=await scalar('SELECT premium_appearance()');assert.equal(a.plan,'eternal');
  assert.equal(await scalar('SELECT count(*)::int FROM premium_cycles WHERE user_id=$1',[user]),0);
  assert.equal(await scalar('SELECT count(*)::int FROM user_cosmetics WHERE user_id=$1',[user]),0);
});
await test('table row security excludes other accounts and anonymous RPC access is denied',async()=>{
  await login(ids.other);await db.exec('SET ROLE authenticated');assert.equal(await scalar('SELECT count(*)::int FROM premium_cycles'),0);assert.equal(await scalar('SELECT count(*)::int FROM premium_presets'),0);
  await db.exec('RESET ROLE');await db.exec('SET ROLE anon');await assert.rejects(()=>scalar('SELECT premium_hub()'),/permission denied/);await db.exec('RESET ROLE');
});

await test('talents require a paid cycle and only pay the daily difference',async()=>{
  await db.exec('CREATE TABLE chapter_reads(user_id uuid, chapter_id uuid, manga_id uuid, read_on date)');
  const {readEditorMigration}=await import('../scripts/migration-editor-utils.mjs');
  const {previous,target,original}=await readEditorMigration('0075_immortal_talents',75);
  await db.exec('CREATE SCHEMA drizzle; CREATE TABLE drizzle.__drizzle_migrations(hash text,created_at bigint)');
  for(const m of previous) await db.query('INSERT INTO drizzle.__drizzle_migrations VALUES ($1,$2)',[m.hash,m.folderMillis]);
  const sql=await readFile(new URL('../drizzle/manual/0075_immortal_talents_editor.sql',import.meta.url),'utf8');
  assert.ok(sql.includes(original));
  await db.exec(sql);
  assert.equal(await scalar('SELECT hash FROM drizzle.__drizzle_migrations ORDER BY created_at DESC LIMIT 1'),target.hash);
  const user=await freshUser();await login(user);
  const board=(ranks=null)=>scalar('SELECT immortal_talent_board($1,true)',[ranks]);
  await assert.rejects(()=>board(),/ciclo pago/);
  await payment({user});await scalar('SELECT premium_hub()');
  const hub=await scalar('SELECT premium_hub()');
  assert.equal(hub.collection.filter(item=>['Anel das marés','Halo da fênix'].includes(item.name)).length,2);
  assert.equal(hub.cycle.coins,700);assert.equal(hub.cycle.choices,2);
  assert.equal(hub.allowances.eternal_sunshine.presets,20);
  for(let i=1;i<=6;i++) await scalar("SELECT premium_save_preset($1)",['look '+i]);
  await assert.rejects(()=>scalar("SELECT premium_save_preset('extra')"),/limite/);
  assert.equal((await board()).budget,3);
  await assert.rejects(()=>board([4,0,0]),/inválida/);
  await assert.rejects(()=>board([-1,2,2]),/inválida/);
  assert.equal((await board([1,1,1])).delta,0);
  await db.query("INSERT INTO chapter_reads SELECT $1,gen_random_uuid(),gen_random_uuid(),(now() AT TIME ZONE 'America/Sao_Paulo')::date FROM generate_series(1,3)",[user]);
  assert.equal((await board([1,0,0])).delta,1);
  assert.equal((await board([1,1,1])).delta,2);
  assert.equal((await board([3,0,0])).delta,0);
  assert.equal(await scalar('SELECT balance FROM coin_wallets WHERE user_id=$1',[user]),3);
  await login(ids.manual);await assert.rejects(()=>board(),/ciclo pago/);
  const sun=await freshUser();await login(sun);
  const sub=await payment({user:sun,plan:'eternal_sunshine',price:1300});
  await payment({user:sun,plan:'eternal_sunshine',price:1300,monthOffset:-1,sub:sub.subId});
  await scalar('SELECT premium_hub()');
  assert.equal((await board()).budget,7);
  await assert.rejects(()=>board([6,0,0]),/inválida/);
});

await test('member signatures follow verified plans, preserve themes and are hidden on expiry',async()=>{
  const {readEditorMigration}=await import('../scripts/migration-editor-utils.mjs');
  const {original,previous,target}=await readEditorMigration('0102_insignias_de_membro',102);
  const editor=await readFile('drizzle/manual/0102_insignias_de_membro_editor.sql','utf8');
  assert(editor.includes(original.replaceAll('--> statement-breakpoint\n','')));
  for(const m of previous.slice(76)) await db.query("INSERT INTO drizzle.__drizzle_migrations VALUES ($1,$2)",[m.hash,m.folderMillis]);
  await db.exec(editor);
  assert.equal(await scalar('select hash from drizzle.__drizzle_migrations where created_at=$1',[target.folderMillis]),target.hash);
  const reader=await freshUser();
  await login(reader);
  const get=async()=> (await db.query('select * from premium_public_identity($1)',[[reader]])).rows[0];
  const save=(f,n,e)=>scalar('select save_member_signature($1,$2,$3)',[f,n,e]);
  await assert.rejects(save('royal','royal','auto'),/indisponível/);
  const {subId}=await payment({user:reader});
  assert.equal((await get()).member_frame,'auto');
  await scalar("select premium_save_preferences('royal','royal')");
  await save('abyss','royal','off');
  assert.equal((await get()).member_frame,'abyss');
  assert.equal(await scalar('select theme_id from premium_preferences where user_id=$1',[reader]),'royal');
  for(const args of [['eclipse','auto','auto'],['auto','sunshine','auto'],['auto','royal','celestial'],['auto','invalid','auto'],[null,'off','off']])
    await assert.rejects(save(...args),/indisponível/);
  await db.query("update subscriptions set ends_at=now()-interval '1 minute' where id=$1",[subId]);
  const expired=await get();
  assert.equal(expired.plan,'free');
  assert.equal(expired.member_frame,'auto');
  assert.equal(expired.member_nick,'auto');
  await db.query("insert into subscriptions(user_id,plan,status,provider) values($1,'eternal_sunshine','active','manual')",[reader]);
  await db.exec('SET ROLE authenticated');
  await save('celestial','eclipse','sunshine');
  await scalar("select premium_save_preferences('aurora','royal')");
  assert.equal((await get()).member_emblem,'sunshine');
  await assert.rejects(db.query('select * from premium_identity_base($1)',[[reader]]));
  await assert.rejects(db.query('select * from premium_public_identity($1)',[Array(101).fill(reader)]),/100/);
  await db.exec('RESET ROLE');
  await db.query("update subscriptions set plan='eternal' where user_id=$1 and provider='manual'",[reader]);
  const down=await get();
  assert.equal(down.plan,'eternal');
  assert.equal(down.member_frame,'auto');
  assert.equal(down.member_nick,'auto');
  assert.equal(down.member_emblem,'auto');
});
await db.close();
process.stdout.write(`${passed} premium database checks passed.\n`);
