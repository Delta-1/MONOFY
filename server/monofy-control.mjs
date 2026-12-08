import {ownerEmail,seal,unseal} from './account-security.mjs';
export const ORIGIN='https://monofy.uwy.app', SESSION='__Host-monofy_account',FLOW='__Host-monofy_flow',TTL=8*3600;
const secret=s=>/^[A-Za-z0-9_-]{43}$/.test(s||'')?Buffer.from(s,'base64url'):null;
export function readConfig(e){
 const sessionKey=secret(e.MONOFY_SESSION_KEY),cryptoKey=secret(e.MONOFY_AI_KEY_ENCRYPTION),owner=ownerEmail(e.MONOFY_OWNER_EMAIL);
 const dbUrl=e.MONOFY_DB_URL,dbKey=e.MONOFY_DB_SERVER_KEY;
 if(!sessionKey||!owner||!e.MONOFY_LINKY_CLIENT_ID||!/^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(dbUrl||'')||typeof dbKey!=='string'||dbKey.length<25)return null;
 return {origin:ORIGIN,sessionKey,cryptoKey,owner,client:e.MONOFY_LINKY_CLIENT_ID,dbUrl,dbKey,
  open:e.MONOFY_ACCOUNTS_OPEN==='true',aiReady:!!cryptoKey&&(e.MONOFY_ACCOUNTS_OPEN!=='true'||e.MONOFY_ADULT_AI_AUDIENCE_READY==='true')};
}
export function readCookie(req,c,k,seconds) {
 const pairs=String(req.headers.cookie||'').split(';').map(s=>s.trim().split('='));
 const raw=pairs.find(x=>x[0]===k)?.[1];
 return unseal(c.sessionKey,k,raw,seconds*1000);
}
export function session(req,c){
 const data=readCookie(req,c,SESSION,TTL);
 if(!/^[a-f0-9]{64}$/.test(data?.subject||'')||!ownerEmail(data.email))return null;
 const admin=ownerEmail(data.email)===c.owner;
 if(!c.open&&!admin)return null;
 return {subject:data.subject,email:ownerEmail(data.email),displayName:typeof data.displayName==='string'?data.displayName.slice(0,100):'',admin};
}
export function prepare(res){res.setHeader('Cache-Control','private, no-store');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Content-Type-Options','nosniff');}
export const allowed=(req,c)=>req.headers.host===new URL(c.origin).host;
export const sameOrigin=(req,c)=>allowed(req,c)&&req.headers.origin===c.origin;
export const asJson=req=>/^application\/json(?:\s*;|$)/i.test(req.headers['content-type']||'');
export const goodModel=s=>typeof s==='string'&&/^gemini-[a-z\d.-]{3,80}$/.test(s)&&!/[.]{2}/.test(s);
export const validApiKey=s=>typeof s==='string'&&(/^[A-Za-z0-9_-]{20,180}$/.test(s)||/^AQ\.[A-Za-z0-9_-]{16,509}$/.test(s));
export const encryptKey=(cfg,s)=>seal(cfg.cryptoKey,'monofy:gemini-key:v1',s);
export const decryptKey=(cfg,s)=>unseal(cfg.cryptoKey,'monofy:gemini-key:v1',s,Number.MAX_SAFE_INTEGER);
export function makeDb(c,fetcher=fetch){
 return async function db(path,{method='GET',query={},body,prefer='return=representation'}={}){
  const url=new URL('/rest/v1/'+path,c.dbUrl);
  url.search=new URLSearchParams(query).toString();
  const headers={apikey:c.dbKey,'Content-Type':'application/json',Prefer:prefer};
  if(!c.dbKey.startsWith('sb_secret_'))headers.Authorization='Bearer '+c.dbKey;
  const r=await fetcher(url,{method,headers,body:body===undefined?undefined:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(6000)});
  if(!r.ok)throw Error('storage unavailable');
  if(r.status===204||r.headers.get('content-length')==='0')return null;
  const raw=await r.text();return raw?JSON.parse(raw):null;
 };
}
export async function readProvider(db){
 return (await db('monofy_app_ai',{query:{id:'eq.1',select:'enabled,model,key_ciphertext',limit:1}}))?.[0]??null;
}
