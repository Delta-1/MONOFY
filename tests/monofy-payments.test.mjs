import assert from 'node:assert/strict';
import {test} from 'node:test';
import {randomUUID,createHmac} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import {paymentConfig,checkoutURL,verifyHub,matchesCharge} from '../server/monofy-payments.mjs';
import {ORIGIN,SESSION} from '../server/monofy-control.mjs';
import {seal} from '../server/account-security.mjs';
import {makeCredits} from '../api/monofy-credits.mjs';

const config={MONOFY_HUBCASH_API_KEY:'hc_live_'+ 'x'.repeat(32),MONOFY_HUBCASH_WEBHOOK_SECRET:'whsec_'+ 'x'.repeat(32),MONOFY_HUBCASH_APP_ID:'app_abcdefghijk',MONOFY_HUBCASH_ACCOUNT_ID:'acc_abcdefghijk',MONOFY_PACKAGE_BRL_CENTS:'1990',MONOFY_PACKAGE_CREDITS:'10',MONOFY_COMPLETE_CREDITS:'10'};
const order={id:randomUUID(),charge_id:'chg_123456789abcdef',app_id:config.MONOFY_HUBCASH_APP_ID,account_id:config.MONOFY_HUBCASH_ACCOUNT_ID,amount_cents:1990};
const approved={id:order.charge_id,appId:order.app_id,accountId:order.account_id,object:'checkout',mode:'once',currency:'BRL',amount:19.9,externalReference:order.id,status:'paid',paidCount:1,paidTotal:19.9};
test('demo is inert even with live credentials present; checkout URL allowlists exact hosts',async()=>{
 assert.equal(paymentConfig(config),null);
 assert.ok(paymentConfig({...config,MONOFY_PAID_ENABLED:'true'}));
 assert.equal(checkoutURL('https://mercadopago.com.br.evil.test/pay'),null);
 assert.equal(checkoutURL('https://www.mercadopago.com.br/checkout/v1/redirect'), 'https://www.mercadopago.com.br/checkout/v1/redirect');
 const res={setHeader(){},status(s){this.code=s;return this;},json(x){this.body=x;}};
 await makeCredits(config,()=>assert.fail('Outbound payment call in demo'))({query:{action:'create'}},res);
 assert.equal(res.code,503);assert.equal(res.body.error,'payments_disabled');
});
test('signed body and freshness; currency, expected account/app, order, mode, and amount must match',()=>{
 const body=Buffer.from('{"type":"charge.paid"}'),sec=config.MONOFY_HUBCASH_WEBHOOK_SECRET,ts=Math.floor(Date.now()/1000),sig='t='+ts+',v1='+createHmac('sha256',sec).update(ts+'.').update(body).digest('hex');
 assert(verifyHub(body,sig,sec));assert(!verifyHub(body,sig,sec,Date.now()+301000));assert(!verifyHub(Buffer.from('{}'),sig,sec));
 assert(matchesCharge(approved,order,true));
 for(const [k,v] of Object.entries({appId:'app_other',accountId:'acc_other',currency:'BOB',externalReference:randomUUID(),object:'pix',mode:'fixed',amount:1,paidTotal:1,paidCount:2,status:'pending'}))assert(!matchesCharge({...approved,[k]:v},order,true),k);
});
test('database grants, isolated account, once-only settlement, refund, reservation and return',async()=>{
 const db=new PGlite();
 try{
  await db.exec("create role anon; create role authenticated; create role service_role; create table public.monofy_app_users(subject text primary key, credits integer not null default 0);");
  await db.exec(await readFile(new URL('../supabase/migrations/20261209191000_monofy_hubcash_credits.sql',import.meta.url),'utf8'));
  const s='a'.repeat(64),other='b'.repeat(64), id=order.id, job=randomUUID();
  await db.query('insert into public.monofy_app_users values($1,0),($2,0)',[s,other]);
  const read=async(subject=s)=>(await db.query('select credits from public.monofy_app_users where subject=$1',[subject])).rows[0].credits;
  const run=async(fn,params)=>(await db.query('select public.monofy_'+fn+'('+params.map((_,i)=>'$'+(i+1)).join(',')+') as r',params)).rows[0].r;
  assert.equal((await run('reserve_credit_job',[job,s,10])).status,'insufficient');
  assert.equal((await run('start_credit_order',[id,s,1990,10,order.app_id,order.account_id])).status,'create');
  assert.equal((await run('start_credit_order',[randomUUID(),s,1990,10,order.app_id,order.account_id])).id,id);
  assert.equal(await run('bind_credit_charge',[id,order.charge_id]),true);
  assert.equal(await run('bind_credit_charge',[id,'chg_wrong']),false);
  assert.equal((await run('apply_credit_order',[id,order.charge_id,'paid'])).status,'credited');
  assert.equal((await run('apply_credit_order',[id,order.charge_id,'paid'])).status,'credited');
  assert.equal(await read(),10);assert.equal(await read(other),0);
  assert.equal((await run('reserve_credit_job',[job,s,10])).status,'reserved');
  assert.equal((await run('reserve_credit_job',[job,s,10])).status,'duplicate');
  assert.equal(await read(),0);
  assert.equal(await run('settle_credit_job',[job,s,false]),true);
  assert.equal(await run('settle_credit_job',[job,s,false]),true);
  assert.equal(await read(),10);
  assert.equal((await run('apply_credit_order',[id,order.charge_id,'refunded'])).status,'refunded');
  assert.equal((await run('apply_credit_order',[id,order.charge_id,'paid'])).status,'refunded');
  assert.equal(await read(),0);
  await db.exec('set role authenticated');
  await assert.rejects(()=>db.query('select * from public.monofy_credit_orders'),/permission denied/);
 }finally{await db.close();}
});

test('ADM can simulate inside an authenticated demo; no fetch or balance change',async()=>{
 const key=Buffer.alloc(32,125),email='owner@example.org';
 const env={...config,MONOFY_SESSION_KEY:key.toString('base64url'),MONOFY_AI_KEY_ENCRYPTION:key.toString('base64url'),MONOFY_OWNER_EMAIL:email,MONOFY_LINKY_CLIENT_ID:'test',MONOFY_DB_URL:'https://abcdefghijklmnopqrst.supabase.co',MONOFY_DB_SERVER_KEY:'test_012345678901234567890123456789'};
 const req={method:'POST',query:{action:'demo'},headers:{host:new URL(ORIGIN).host,origin:ORIGIN,'content-type':'application/json',cookie:SESSION+'='+seal(key,SESSION,{subject:'a'.repeat(64),email})}};
 const res={setHeader(){},status(s){this.code=s;return this;},json(x){this.body=x;}};
 await makeCredits(env,()=>assert.fail('Outbound payment call in demo'))(req,res);
 assert.equal(res.code,200);assert.equal(res.body.charged,false);assert.equal(res.body.balanceChanged,false);
 assert.equal(res.body.offer.amount,1990);assert.equal(res.body.offer.credits,10);
});
