import assert from 'node:assert/strict';
import test from 'node:test';
import {projectApi} from '../api/uy-project.mjs';
import {seal} from '../server/account-security.mjs';
import {SESSION} from '../server/monofy-control.mjs';
const key=Buffer.alloc(32,1).toString('base64url'),secret=Buffer.alloc(32,2).toString('base64url');
const env={MONOFY_SESSION_KEY:key,MONOFY_AI_KEY_ENCRYPTION:key,MONOFY_OWNER_EMAIL:'owner@example.test',MONOFY_LINKY_CLIENT_ID:'test-client',MONOFY_DB_URL:'https://abcdefghijklmnopqrst.supabase.co',MONOFY_DB_SERVER_KEY:'test'.repeat(8),MONOFY_UY_PROJECT_TOKEN:secret};
const owner='a'.repeat(64),id='2b527171-4985-46dd-80e2-3218b5d67f2c';
function reply(){return {code:200,setHeader(){},status(code){this.code=code;return this;},json(body){this.body=body;return this;}};}
test('server credential and registered owner required; callers cannot enable billing or impersonate with a browser cookie',async()=>{
  let calls=0,generated=0;
  const handle=projectApi(env,async()=>{calls++;return Response.json([{email:'owner@example.test'}]);},async args=>{
    generated++;assert.equal(args.user.subject,owner);assert.equal(args.body.paidGeneration,undefined);assert.equal(args.body.completeTopic,'Bibliotecas escolares');return args.res.status(200).json({ok:true});
  });
  const req={method:'POST',headers:{host:'monofy.uwy.app','content-type':'application/json'},body:{subject:owner,topic:'Bibliotecas escolares',mode:'sandbox'}};
  let res=reply();await handle(req,res);assert.equal(res.code,401);assert.equal(calls,0);
  req.headers.authorization='Bearer '+secret;
  res=reply();await handle({...req,body:{...req.body,paidGeneration:{cost:1}}},res);assert.equal(res.code,400);
  res=reply();await handle(req,res);assert.equal(res.code,200);assert.equal(generated,1);
  const denied=projectApi(env,async()=>Response.json([]),()=>assert.fail('unrecognized subject'));
  res=reply();await denied(req,res);assert.equal(res.code,403);
});
test('reader resolves owner exclusively from verified Monofy session',async()=>{
  let calls=0;
  const handle=projectApi(env,async(url,opts)=>{
    calls++;assert.equal(url,'https://uy.uwy.app/api/monofy/result');assert.deepEqual(JSON.parse(opts.body),{subject:owner,id});assert.equal(opts.headers.cookie,undefined);return Response.json({projectId:id,draft:{title:'Bibliotecas',sections:[{}]}});
  });
  const req={method:'GET',headers:{host:'monofy.uwy.app'},query:{id,subject:'b'.repeat(64)}};
  let res=reply();await handle(req,res);assert.equal(res.code,401);assert.equal(calls,0);
  req.headers.cookie=SESSION+'='+seal(Buffer.from(key,'base64url'),SESSION,{subject:owner,email:'owner@example.test'});
  res=reply();await handle(req,res);assert.equal(res.code,200);assert.equal(calls,1);
});
