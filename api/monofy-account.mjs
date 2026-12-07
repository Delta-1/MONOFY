import {randomUUID} from 'node:crypto';
import * as oidc from 'openid-client';
import {identity,ownerEmail,ISSUER,MAX,cookieValue,seal,unseal,canMutate,validId,filterFor} from '../server/account-security.mjs';
import {sanitizeDocument} from '../server/account-document.mjs';

const FLOW='__Host-monofy_flow', SESSION='__Host-monofy_account';
const SESSION_SECONDS=60*60*8;
function settings(env) {
  const privatePilot=env.MONOFY_ACCOUNTS_OPEN !== 'true';
  const owner=ownerEmail(env.MONOFY_OWNER_EMAIL);
  if (privatePilot && !owner) return null;
  if (!/^https:\/\/[^/]+$/.test(env.MONOFY_ACCOUNT_ORIGIN || '') ||
      !env.MONOFY_LINKY_CLIENT_ID || !/^[A-Za-z0-9_-]{43}$/.test(env.MONOFY_SESSION_KEY || '')) return null;
  return {
    origin: new URL(env.MONOFY_ACCOUNT_ORIGIN).origin,
    key: Buffer.from(env.MONOFY_SESSION_KEY,'base64url'),
    client: env.MONOFY_LINKY_CLIENT_ID,
    privatePilot, owner,
    db: /^https:\/\/[a-z0-9]+\.supabase\.co$/.test(env.MONOFY_DB_URL || '') && env.MONOFY_DB_SERVER_KEY
      ? {url:env.MONOFY_DB_URL,key:env.MONOFY_DB_SERVER_KEY} : null
  };
}
const cookies = req => Object.fromEntries((req.headers.cookie || '').split(';').map(c=>c.trim().split(/=(.*)/s).slice(0,2)));
const respond = (res,status,payload) => res.status(status).json(payload);
const redirect = (res,url) => {res.setHeader('Location',String(url)); return res.status(303).end();};
const path='/api/monofy-linky-callback';
function cookieRead(req,config,kind,seconds) {
  return unseal(config.key,kind,cookies(req)[kind],seconds*1000);
}
function cookieWrite(config,kind,data,seconds) {
  return cookieValue(kind, data === null ? '' : seal(config.key,kind,data), seconds);
}
async function clientConfig(config) {
  const client=await oidc.discovery(new URL(ISSUER),config.client,undefined,oidc.None(),{timeout:8});
  oidc.enableNonRepudiationChecks(client);
  return client;
}
async function dbCall(config, method, query, data) {
  const url=new URL('/rest/v1/monofy_documents',config.db.url);
  url.search=new URLSearchParams(query).toString();
  const response=await fetch(url,{
    method, headers:{apikey:config.db.key,Authorization:'Bearer '+config.db.key,
      'Content-Type':'application/json',Prefer:'return=representation'},
    body:data ? JSON.stringify(data) : undefined, redirect:'error',signal:AbortSignal.timeout(8000)
  });
  if (!response.ok) throw new Error('storage failure');
  return response.json();
}
export default async function handler(req,res) {
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  const config=settings(process.env);
  const action=req.query?.action || 'session';
  if (!config) return respond(res,503,{error:'Conta Monofy ainda não configurada.'});
  try {
    const saved=cookieRead(req,config,SESSION,SESSION_SECONDS);
    const active=saved ? {...saved,admin:!!saved.email && saved.email===config.owner} : null;
    const session=active && (!config.privatePilot || active.admin) ? active : null;
    if (action==='session' && req.method==='GET') {
      return respond(res,200,{signedIn:!!session, email:session?.email || '',admin:!!session?.admin, cloud:!!config.db});
    }
    if (action==='login' && req.method==='GET') {
      const verifier=oidc.randomPKCECodeVerifier(), state=oidc.randomState(), nonce=oidc.randomNonce();
      const client=await clientConfig(config);
      if (!client.serverMetadata().code_challenge_methods_supported?.includes('S256')) throw new Error('S256 required');
      const target=oidc.buildAuthorizationUrl(client,{
        scope:'openid email profile', state, nonce,
        redirect_uri:config.origin+path,
        code_challenge:await oidc.calculatePKCECodeChallenge(verifier), code_challenge_method:'S256'
      });
      res.setHeader('Set-Cookie',cookieWrite(config,FLOW,{verifier,state,nonce},600));
      return redirect(res,target);
    }
    if (action==='callback' && req.method==='GET') {
      res.setHeader('Set-Cookie',cookieWrite(config,FLOW,null,0));
      const flow=cookieRead(req,config,FLOW,600);
      if (!flow) return redirect(res,'/?conta=expirada');
      try {
        const client=await clientConfig(config);
        const url=new URL(req.url,config.origin);
        if (url.origin!==config.origin || url.pathname!==path) throw new Error('unexpected callback path');
        const tokens=await oidc.authorizationCodeGrant(client,url,{
          pkceCodeVerifier:flow.verifier, expectedState:flow.state, expectedNonce:flow.nonce, idTokenExpected:true
        });
        const verified=identity(tokens.claims(),config.owner);
        if (!verified || (config.privatePilot && !verified.admin)) return redirect(res,'/?conta=restrita');
        res.setHeader('Set-Cookie',[cookieWrite(config,FLOW,null,0),cookieWrite(config,SESSION,verified,SESSION_SECONDS)]);
        return redirect(res,'/?conta=ok');
      } catch { return redirect(res,'/?conta=falhou'); }
    }
    if (action==='logout' && req.method==='POST') {
      if (!canMutate(req,config.origin)) return respond(res,403,{error:'Origem inválida.'});
      res.setHeader('Set-Cookie',cookieWrite(config,SESSION,null,0));
      return respond(res,200,{ok:true});
    }
    if (action!=='documents') return respond(res,404,{error:'Não encontrado.'});
    if (!session || (config.privatePilot && !session.admin)) return respond(res,401,{error:'Entre na sua conta.'});
    if (!config.db) return respond(res,503,{error:'Histórico em nuvem ainda não configurado.'});
    const owner=filterFor(session.subject);
    const uuid=req.query?.id;
    if (uuid !== undefined && !validId(uuid)) return respond(res,400,{error:'Documento inválido.'});
    if (req.method==='GET') {
      const rows=await dbCall(config,'GET',uuid ? {...owner,id:'eq.'+uuid,select:'id,title,document,updated_at'} : {...owner,select:'id,title,updated_at',order:'updated_at.desc',limit:100});
      return uuid ? (rows[0] ? respond(res,200,rows[0]) : respond(res,404,{error:'Documento não encontrado.'})) : respond(res,200,rows);
    }
    if (req.method!=='POST') return respond(res,405,{error:'Método inválido.'});
    if (!canMutate(req,config.origin)) return respond(res,403,{error:'Origem inválida.'});
    if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || '')) return respond(res,415,{error:'Envie JSON.'});
    const bytes=Buffer.byteLength(JSON.stringify(req.body ?? null));
    if (bytes>MAX) return respond(res,413,{error:'Documento muito grande. Reduza o tamanho das imagens.'});
    let document;
    try { document=sanitizeDocument(req.body?.document); }
    catch { return respond(res,400,{error:'Inclua o conteúdo do trabalho antes de salvar.'}); }
    const data={title:document.title,document,updated_at:new Date().toISOString()};
    const select='id,title,updated_at';
    if (uuid) {
      const version=req.body?.updated_at;
      if (typeof version!=='string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,6})?(?:Z|\+00:00)$/.test(version)) return respond(res,400,{error:'Versão inválida.'});
      const result=await dbCall(config,'PATCH',{...owner,id:'eq.'+uuid,updated_at:'eq.'+version,select},data);
      return result[0] ? respond(res,200,result[0]) : respond(res,409,{error:'Reabra a versão mais recente no histórico antes de salvar.'});
    }
    const result=await dbCall(config,'POST',{select},{...data,id:randomUUID(),owner:session.subject});
    return respond(res,201,result[0]);
  } catch {
    return respond(res,503,{error:'Não foi possível acessar a conta agora. Tente novamente.'});
  }
}
