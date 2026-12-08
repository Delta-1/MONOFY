import {readConfig,session,allowed,sameOrigin,prepare,asJson,goodModel,validApiKey,encryptKey,decryptKey,makeDb,readProvider} from '../server/monofy-control.mjs';
const subjectOk=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x);
const balanceOk=x=>Number.isSafeInteger(x)&&x>=0&&x<=1000000;
async function response(db,row,offset=0,ready=false,owner='') {
 const stats=await db('rpc/monofy_app_admin_summary',{method:'POST',body:{}}).catch(()=>null);
 const creditsReady=Number.isSafeInteger(stats?.registered)&&Number.isSafeInteger(stats?.active7d);
 const users=await db('monofy_app_users',{query:{select:'subject,display_name,email,last_seen_at'+(creditsReady?',credits':''),order:'last_seen_at.desc,subject.asc',limit:51,offset}});
 return {enabled:row?.enabled===true,configured:!!row?.key_ciphertext,model:row?.model||'',provider:'Gemini',ready,hasMore:users.length>50,
  creditsReady,stats:creditsReady?stats:null,
  users:users.slice(0,50).map(x=>{
   const unlimited=String(x.email||'').trim().toLowerCase()===owner;
   return {subject:x.subject,displayName:x.display_name,email:x.email,lastSeenAt:x.last_seen_at,unlimited,credits:!unlimited&&balanceOk(x.credits)?x.credits:null};
  })};
}
export function makeAdmin(env=process.env,fetcher=fetch) {
 return async(req,res)=>{
  prepare(res);const c=readConfig(env);
  if(!c)return res.status(503).json({error:'setup'});
  if(!allowed(req,c))return res.status(403).json({error:'origin'});
  const actor=session(req,c);
  if(!actor)return res.status(401).json({error:'session'});
  if(!actor.admin)return res.status(403).json({error:'role'});
  try{
   const db=makeDb(c,fetcher);
   if(req.method==='GET'){
    const raw=String(req.query?.offset||'0');if(!/^\d{1,7}$/.test(raw))return res.status(400).json({error:'offset'});
    return res.status(200).json(await response(db,await readProvider(db),Number(raw),c.aiReady,c.owner));
   }
   if(req.method!=='POST')return res.status(405).json({error:'method'});
   if(!sameOrigin(req,c))return res.status(403).json({error:'origin'});
   if(!asJson(req))return res.status(415).json({error:'format'});
   if(Buffer.byteLength(JSON.stringify(req.body??null))>2048)return res.status(413).json({error:'size'});
   if(req.body?.action==='setCredits'){
    const {subject,expected,credits}=req.body;
    if(!subjectOk(subject)||!balanceOk(expected)||!balanceOk(credits))return res.status(400).json({error:'invalid_credits'});
    const target=(await db('monofy_app_users',{query:{select:'email',subject:'eq.'+subject,limit:1}}))?.[0];
    if(!target)return res.status(404).json({error:'user_not_found'});
    if(String(target.email||'').trim().toLowerCase()===c.owner)return res.status(422).json({error:'owner_unlimited'});
    const result=await db('rpc/monofy_app_set_credits',{method:'POST',body:{p_actor:actor.subject,p_subject:subject,p_expected:expected,p_credits:credits}});
    if(result?.status==='conflict')return res.status(409).json({error:'credits_conflict'});
    if(result?.status!=='saved'||result.credits!==credits)return res.status(503).json({error:'storage_unconfirmed'});
    return res.status(200).json({credits:result.credits});
   }
   const {enabled,model,apiKey,verifyOnly}=req.body||{};
   if(typeof enabled!=='boolean'||!goodModel(model)||(apiKey!==undefined&&!validApiKey(apiKey)))return res.status(400).json({error:'invalid_settings'});
   if(!c.cryptoKey)return res.status(503).json({error:'setup'});
   if(enabled&&!c.aiReady&&!verifyOnly)return res.status(422).json({error:'activation_not_ready'});
   const old=await readProvider(db);
   if(enabled&&!apiKey&&!old?.key_ciphertext)return res.status(400).json({error:'missing_key'});
   const candidate=apiKey|| (old?.key_ciphertext?decryptKey(c,old.key_ciphertext):null);
   if(verifyOnly&&!candidate)return res.status(400).json({error:'missing_key'});
   if(candidate&&(verifyOnly||apiKey||model!==old?.model||enabled)){
    if(!validApiKey(candidate))return res.status(400).json({error:'invalid_key'});
    let check;
    try{check=await fetcher('https://generativelanguage.googleapis.com/v1beta/models/'+model,{method:'GET',redirect:'error',headers:{'x-goog-api-key':candidate},signal:AbortSignal.timeout(7000)});}
    catch{return res.status(502).json({error:'provider_unavailable'});}
    if(!check.ok){
     const error=check.status===401||check.status===403?'key_rejected':check.status===404?'model_unavailable':check.status===429?'provider_quota':check.status===400?'key_or_model_invalid':'provider_unavailable';
     return res.status(422).json({error});
    }
    const info=await check.json();
    if(!Array.isArray(info.supportedGenerationMethods)||!info.supportedGenerationMethods.includes('generateContent'))return res.status(422).json({error:'model_unavailable'});
   }
   if(verifyOnly)return res.status(200).json({verified:true});
   // Omission preserves any existing key, including during concurrent toggles.
   if(apiKey)await db('monofy_app_ai',{method:'POST',query:{on_conflict:'id'},prefer:'resolution=merge-duplicates,return=minimal',
     body:{id:1,model,enabled,key_ciphertext:encryptKey(c,apiKey),updated_at:new Date().toISOString()}});
   else if(old)await db('monofy_app_ai',{method:'PATCH',query:{id:'eq.1'},prefer:'return=minimal',body:{model,enabled,updated_at:new Date().toISOString()}});
   const persisted=await readProvider(db);
   if((apiKey||old)&&(!persisted?.key_ciphertext||persisted.model!==model||persisted.enabled!==enabled))return res.status(503).json({error:'storage_unconfirmed'});
   return res.status(200).json(await response(db,persisted,0,c.aiReady,c.owner));
  }catch{return res.status(503).json({error:'unavailable'});}
 };
}
export default makeAdmin();
