import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import handler from '../api/monofy-account.mjs';
import {identity,ISSUER,ownerEmail,seal,unseal,filterFor} from '../server/account-security.mjs';
import {sanitizeDocument} from '../server/account-document.mjs';

const OWNER='owner@example.org';
const identify=claims=>identity(claims,OWNER);
const claims=(sub,email=OWNER,verified=true)=>({iss:ISSUER,sub,email,email_verified:verified});
test('admin requires verified owner email from the pinned issuer',()=>{
  assert.equal(identify(claims('owner')).admin,true);
  assert.equal(identity(claims('owner')).admin,false);
  assert.equal(ownerEmail(' Owner@Example.ORG '),OWNER);
  assert.equal(ownerEmail('test@example.org,data'), '');
  assert.equal(identify(claims('owner',OWNER,false)).admin,false);
  assert.equal(identify({...claims('owner'),email_verified:'true'}).admin,false);
  assert.equal(identity({...claims('owner'),iss:'https://elsewhere.invalid'}),null);
  assert.equal(identify(claims('person','student@example.org')).admin,false);
  assert.notEqual(identify(claims('person')).subject,identify(claims('other')).subject);
  assert.throws(()=>filterFor('eq.victim'),/invalid/);
});
test('cookies are confidential, tamper resistant, timed and purpose-bound',()=>{
  const key=randomBytes(32), value={email:OWNER,admin:true,subject:'person'};
  const token=seal(key,'session',value,1000);
  assert(!token.includes(OWNER));
  assert.deepEqual(unseal(key,'session',token,100,1050),value);
  assert.equal(unseal(key,'login',token,100,1050),null);
  assert.equal(unseal(key,'session',token,100,1101),null);
  assert.equal(unseal(key,'session',(token[0]==='A'?'B':'A')+token.slice(1),100,1050),null);
});
test('serialized document protects classic editor and preserves basic formatting',()=>{
  const doc=sanitizeDocument({
    title:'Teste <script>', cover:{prof:'Docente'},owner:'someone',logo:'data:image/svg+xml;base64,PHM=',
    sections:[{id:'" onclick="oops',title:'<b>Introdução</b>',content:'<p style="text-align: center" onclick="run()">Texto <strong>negrito</strong></p><img src="https://tracking.example/x" /><img src="data:image/svg+xml;base64,PHM=" /><a href="javascript:bad()">Link</a><script>bad()</script>'}]
  });
  assert.match(doc.sections[0].id,/^cloud-section-0$/);
  assert.match(doc.sections[0].content,/text-align:center/);
  assert.match(doc.sections[0].content,/<strong>negrito<\/strong>/);
  assert.doesNotMatch(doc.sections[0].content,/javascript|onclick|script|tracking|svg/);
  assert.equal(doc.logo,'');
  assert.equal(doc.owner,undefined);
});
test('requests cannot select another owner, and private pilot refuses non-admin accounts',async t=>{
  const key=randomBytes(32), origin='https://monofy.example';
  const env={MONOFY_ACCOUNT_ORIGIN:origin,MONOFY_LINKY_CLIENT_ID:'test',MONOFY_SESSION_KEY:key.toString('base64url'),MONOFY_DB_URL:'https://testmonofy.supabase.co',MONOFY_DB_SERVER_KEY:'fake-key',MONOFY_ACCOUNTS_OPEN:'false',MONOFY_OWNER_EMAIL:OWNER};
  for (const [k,v] of Object.entries(env)) {const before=process.env[k];process.env[k]=v;t.after(()=>{if(before===undefined) delete process.env[k];else process.env[k]=before;});}
  const alice=identify(claims('alice')), bob=identify(claims('bob','bob@example.org'));
  const rows=[], requests=[];
  const prev=globalThis.fetch;
  t.after(()=>{globalThis.fetch=prev});
  globalThis.fetch=async(url,request)=>{
    requests.push(String(url));
    const owner=url.searchParams.get('owner')?.slice(3);
    const id=url.searchParams.get('id')?.slice(3);
    let results=[];
    if(request.method==='POST'){
      const data=JSON.parse(request.body);
      rows.push(data); results=[data];
    } else results=rows.filter(doc=>doc.owner===owner && (!id || doc.id===id));
    return Response.json(results);
  };
  const call=async (method, who, query, body, site=origin)=>{
    const req={method,url:'/api/monofy-account',query,body,headers:{'content-type':'application/json',origin:site}};
    if(who) req.headers.cookie='__Host-monofy_account='+seal(key,'__Host-monofy_account',who);
    const res={code:0,payload:null,setHeader(){},status(x){this.code=x;return this;},json(x){this.payload=x;return x;}};
    await handler(req,res);return res;
  };
  delete process.env.MONOFY_OWNER_EMAIL;
  assert.equal((await call('GET',null,{action:'session'})).code,503);
  process.env.MONOFY_OWNER_EMAIL='invalid';
  assert.equal((await call('GET',alice,{action:'session'})).code,503);
  process.env.MONOFY_OWNER_EMAIL=OWNER;
  assert.equal((await call('GET',null,{action:'documents'})).code,401);
  assert.equal((await call('GET',bob,{action:'documents'})).code,401);
  assert.equal((await call('POST',alice,{action:'documents'},{},'https://external.test')).code,403);
  const made=await call('POST',alice,{action:'documents'},{owner:bob.subject,document:{title:'Privado',sections:[{title:'Introdução',content:'<p>Teste</p>'}]}});
  assert.equal(made.code,201);
  assert.equal(rows[0].owner,alice.subject);
  process.env.MONOFY_ACCOUNTS_OPEN='true';
  assert.equal((await call('GET',bob,{action:'documents',id:made.payload.id,owner:alice.subject})).code,404);
  assert.equal((await call('GET',alice,{action:'documents',id:made.payload.id})).code,200);
  assert(requests.some(url=>url.includes('owner=eq.'+bob.subject)));
});
