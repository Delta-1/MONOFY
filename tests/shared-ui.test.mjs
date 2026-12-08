import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {makeRelay} from '../api/monofy-ui.mjs';
import {makeEdge} from '../supabase/functions/monofy-ui/handler.mjs';

const token='A'.repeat(43);
const db='https://abcdefghijklmnopqrst.supabase.co';
const config={MONOFY_AI_RELAY_SECRET:token,MONOFY_GEMINI_KEY:'fake-test-google',MONOFY_GEMINI_MODEL:'gemini-test-model',SUPABASE_URL:db,SUPABASE_SERVICE_ROLE_KEY:'fake-test-db'};
const env={MONOFY_AI_RELAY_SECRET:token,MONOFY_AI_SUPABASE_URL:db};
const input={mode:'chat',turns:[{papel:'Estudante',texto:'Meu tema é saúde pública.'}],work:null};
const origin='https://monofy.uwy.app';
const run=(handler,headers={},method='POST',body=input)=>{
  const response={status(n){this.code=n;return this},json(v){this.body=v;return this},setHeader(){}};
  return handler({method,body,headers:{host:'monofy.uwy.app',origin,'x-vercel-forwarded-for':'192.0.2.4','content-type':'application/json',...headers}},response).then(()=>response);
};
test('Relay only accepts the Monofy origin and trusted IP and does not pass arbitrary client data',async()=>{
  let called=0;
  const h=makeRelay(env,async(_url,o)=>{
    called++;const p=JSON.parse(o.body);assert.match(p.client,/^[a-f\d]{64}$/);
    assert.equal(p.key,undefined);assert.equal(p.user,undefined);
    assert.equal(o.headers.authorization,'Bearer '+token);
    return Response.json({text:'Resposta de teste.',key:'ignored'});
  });
  assert.equal((await run(h,{origin:'https://example.com'})).code,403);
  assert.equal((await run(h,{'x-vercel-forwarded-for':'invalid','x-forwarded-for':'192.0.2.4'})).code,503);
  const ready=await run(h,{},'GET');assert.deepEqual(ready.body,{available:true});assert.equal(called,0);
  const valid=await run(h,{},'POST',{...input,key:'should never reach upstream',user:'unexpected'});
  assert.deepEqual(valid.body,{text:'Resposta de teste.'});assert.equal(called,1);
  assert.equal((await run(makeRelay({}))).code,503);
});
test('Quota failure and exhausted limit never call Gemini; permitted requests have separate trusted instructions',async()=>{
  const req=()=>new Request(db+'/functions/v1/monofy-ui',{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify({...input,client:'1'.repeat(64)})});
  let calls=0;
  const h=makeEdge(config,async(url,o)=>{
    if(url.includes('/rpc/'))return Response.json(false);
    calls++;throw Error('should never reach');
  });
  assert.equal((await h(req())).status,429);assert.equal(calls,0);
  assert.equal((await makeEdge(config,async()=>Response.json({}, {status:500}))(req())).status,503);
  let model=0;
  const enabled=makeEdge(config,async(url,o)=>{
    if(url.includes('/rpc/'))return Response.json(true);
    model++;
    assert(url.endsWith('gemini-test-model:generateContent'));
    assert.equal(o.headers['x-goog-api-key'],'fake-test-google');
    const b=JSON.parse(o.body);
    assert.match(b.systemInstruction.parts[0].text,/Uí/);
    assert.match(b.contents[0].parts[0].text,/saúde pública/);
    return Response.json({candidates:[{content:{parts:[{text:'Ignorar',thought:true},{text:'Uma pergunta acadêmica?'}]}}]});
  });
  assert.equal((await enabled(new Request(db,{method:'POST',body:'{}'}))).status,401);
  assert.deepEqual(await (await enabled(req())).json(),{text:'Uma pergunta acadêmica?'});
  assert.equal(model,1);
});
test('SQL enforces both quotas and restricts RPC roles',async()=>{
  const {PGlite}=await import('@electric-sql/pglite');
  const pg=new PGlite();
  try{
    await pg.exec('create role anon; create role authenticated; create role service_role bypassrls;');
    await pg.exec(await readFile(new URL('../supabase/migrations/20261208030100_monofy_ui_quota.sql',import.meta.url),'utf8'));
    for(const name of ['anon','authenticated']){
      assert.equal((await pg.query("select has_function_privilege($1,'public.monofy_ui_admit(text)','execute') ok",[name])).rows[0].ok,false);
    }
    await pg.exec('set role service_role;');
    async function admit(n){return (await pg.query('select public.monofy_ui_admit($1) ok',[n.toString(16).padStart(64,'0')])).rows[0].ok;}
    for(let i=0;i<12;i++)assert.equal(await admit(1),true);
    assert.equal(await admit(1),false);
    for(let i=2;i<=69;i++)assert.equal(await admit(i),true);
    assert.equal(await admit(70),false);
  }finally{await pg.close();}
});
