import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {makeAdmin} from '../api/monofy-admin.mjs';
import {makeUi} from '../api/monofy-ui.mjs';
import {seal} from '../server/account-security.mjs';
import {readConfig,SESSION,decryptKey,ORIGIN} from '../server/monofy-control.mjs';
const cred={MONOFY_SESSION_KEY:Buffer.alloc(32,1).toString('base64url'),MONOFY_AI_KEY_ENCRYPTION:Buffer.alloc(32,2).toString('base64url'),MONOFY_LINKY_CLIENT_ID:'test-linky-client',MONOFY_OWNER_EMAIL:'owner@example.invalid',MONOFY_DB_URL:'https://abcdefghijklmnopqrst.supabase.co',MONOFY_DB_SERVER_KEY:'sb_secret_simulated_only_in_tests',MONOFY_ACCOUNTS_OPEN:'true',MONOFY_ADULT_AI_AUDIENCE_READY:'true'};
const newKey='test_only_fake_gemini_key_abcd';
const member=(email,token)=>({subject:token.repeat(64),email,displayName:'Synthetic',admin:true});
const asOwner=member('owner@example.invalid','a'), asMember=member('member@example.invalid','b');
const cookie=(who)=>who?SESSION+'='+seal(readConfig(cred).sessionKey,SESSION,who):'';
const call=async(h,{who,method='GET',body,origin=ORIGIN,query}={})=>{
 const result={headers:{},setHeader(k,v){this.headers[k]=v},status(n){this.code=n;return this},json(v){this.body=v;return this;}};
 await h({method,body,query,headers:{origin,host:'monofy.uwy.app',cookie:cookie(who),'content-type':'application/json'}},result);return result;
};
test('admin requires an owner session, ignores admin flag in user cookie, and never returns key',async()=>{
 let model, dbCalls=0;
 const router=async(url,opts)=>{
  url=new URL(url);
  if(url.hostname==='generativelanguage.googleapis.com'){
   assert.equal(url.pathname,'/v1beta/models/gemini-test-model');
   assert.equal(opts.headers['x-goog-api-key'],newKey);
   return Response.json({name:'models/gemini-test-model',supportedGenerationMethods:['generateContent']});
  }
  ++dbCalls;if(url.pathname.endsWith('/rpc/monofy_app_admin_summary'))return Response.json(null);
  if(url.pathname.endsWith('/monofy_app_users'))return Response.json(Array.from({length:51},()=>({email:'member@example.invalid',display_name:'Test'})));
  if(opts.method==='GET')return Response.json(model?[model]:[]);
  model=JSON.parse(opts.body);return new Response('',{status:201});
 };
 const h=makeAdmin(cred,router);
 assert.equal((await call(h)).code,401);
 assert.equal((await call(h,{who:asMember})).code,403);
 assert.equal((await call(h,{who:asOwner,method:'POST',origin:'https://example.org'})).code,403);
 assert.equal(dbCalls,0);
 const r=await call(h,{who:asOwner,method:'POST',body:{enabled:true,model:'gemini-test-model',apiKey:newKey}});
 assert.equal(r.code,200);assert.equal(r.body.configured,true);assert.equal(r.body.hasMore,true);assert.equal(r.body.users.length,50);
 assert.notEqual(model.key_ciphertext,newKey);assert.equal(decryptKey(readConfig(cred),model.key_ciphertext),newKey);assert(!JSON.stringify(r.body).includes(model.key_ciphertext));assert(!JSON.stringify(r.body).includes(newKey));
 const disabled=await call(makeAdmin({...cred,MONOFY_ADULT_AI_AUDIENCE_READY:'false'},router),{who:asOwner,method:'POST',body:{enabled:true,model:'gemini-test-model',apiKey:newKey}});
 assert.equal(disabled.code,422);assert.equal(disabled.body.error,'activation_not_ready');
 const ui=makeUi(cred,async(url,o)=>{
  if(String(url).includes('monofy_app_ai?'))return Response.json([model]);
  if(String(url).includes('monofy_app_admit_ai')){assert.equal(JSON.parse(o.body).p_subject,asMember.subject);return Response.json('accepted');}
  if(String(url).includes('monofy_app_ai_leases'))return new Response(null,{status:204});
  const b=JSON.parse(o.body);assert.match(b.systemInstruction.parts[0].text,/日本語/);
  assert(!o.body.includes(asMember.email));assert(!o.body.includes(asMember.subject));assert.equal(o.headers['x-goog-api-key'],newKey);
  return Response.json({candidates:[{content:{parts:[{text:'{"answer":"テスト","draft":null}'}]}}]});
 });
 const body={language:'ja',turns:[{role:'student',text:'テスト'}]};
 assert.equal((await call(ui,{method:'POST',body})).code,401);
 const chat=await call(ui,{who:asMember,method:'POST',body});
 assert.equal(chat.code,200);assert.match(chat.body.text,/テスト/);
});
test('Postgres defaults to three in-flight, rate limits, no public access',async()=>{
 const {PGlite}=await import('@electric-sql/pglite');const db=new PGlite();
 try{
  await db.exec('create role anon; create role authenticated; create role service_role bypassrls;');
  await db.exec(await readFile(new URL('../supabase/migrations/20261208151800_monofy_linky_admin_ai.sql',import.meta.url),'utf8'));
  for(const u of ['anon','authenticated']){
   assert.equal((await db.query("select has_table_privilege($1,'public.monofy_app_ai','select') ok",[u])).rows[0].ok,false);
   assert.equal((await db.query("select has_function_privilege($1,'public.monofy_app_admit_ai(text,uuid)','execute') ok",[u])).rows[0].ok,false);
  }
  await db.exec('set role service_role');
  const id=n=>'10000000-0000-4000-8000-'+String(n).padStart(12,'0');
  const doIt=async(n,sub='a')=>(await db.query('select public.monofy_app_admit_ai($1,$2) x',[sub.repeat(64),id(n)])).rows[0].x;
  for(let i=1;i<=3;i++)assert.equal(await doIt(i),'accepted');
  assert.equal(await doIt(4,'b'),'busy');assert.equal(await doIt(4),'quota');
  await db.query('delete from public.monofy_app_ai_leases where request_id=$1',[id(1)]);
  assert.equal(await doIt(5,'b'),'accepted');
 }finally{await db.close();}
});
