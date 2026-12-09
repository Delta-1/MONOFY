import {paymentConfig, demoOffer} from '../server/monofy-payments.mjs';
import * as oidc from 'openid-client';
import {identity,ISSUER,cookieValue,seal} from '../server/account-security.mjs';
import {readConfig,readCookie,session,makeDb,readProvider,allowed,sameOrigin,prepare,SESSION,FLOW,TTL} from '../server/monofy-control.mjs';
const path='/api/monofy-linky-callback';
const redirect=(res,target)=>{res.setHeader('Location',String(target));return res.status(303).end();};
const loginCookie=(c,k,data,ttl)=>cookieValue(k,seal(c.sessionKey,k,data),ttl);
async function provider(c) {
 const client=await oidc.discovery(new URL(ISSUER),c.client,undefined,oidc.None(),{timeout:8});
 oidc.enableNonRepudiationChecks(client);return client;
}
export default async function handler(req,res){
 prepare(res);const c=readConfig(process.env);
 if(!c)return res.status(503).json({error:'setup'});
 if(!allowed(req,c))return res.status(403).json({error:'origin'});
 const action=req.query?.action||'session';
 try {
  if(action==='session'&&req.method==='GET'){
   const user=session(req,c);
   if(!user)return res.status(200).json({signedIn:false,admin:false,sharedAi:false});
   const db=makeDb(c);
   const key=c.aiReady?await readProvider(db).catch(()=>null):null;
   const row=user.admin?null:(await db('monofy_app_users',{query:{subject:'eq.'+user.subject,select:'credits',limit:1}}).catch(()=>[]))?.[0];
   await db('monofy_app_users',{method:'PATCH',query:{subject:'eq.'+user.subject},body:{last_seen_at:new Date().toISOString()},prefer:'return=minimal'}).catch(()=>{});
   const cfg=paymentConfig(process.env);
   return res.status(200).json({creditOffer:!user.admin&&cfg?{amount:cfg.amount,credits:cfg.credits,cost:cfg.cost,demo:false}:demoOffer,signedIn:true,admin:user.admin,displayName:user.displayName,scope:user.subject,credits:user.admin?null:(Number.isSafeInteger(row?.credits)?row.credits:null),unlimitedCredits:user.admin,creditPurchasesEnabled:!user.admin&&Boolean(cfg),sharedAi:!!(key?.enabled&&key.key_ciphertext)});
  }
  if(action==='login'&&req.method==='GET'){
   const verifier=oidc.randomPKCECodeVerifier(), state=oidc.randomState(), nonce=oidc.randomNonce();
   const client=await provider(c);
   if(!client.serverMetadata().code_challenge_methods_supported?.includes('S256'))throw Error('missing pkce');
   const target=oidc.buildAuthorizationUrl(client,{scope:'openid email profile',state,nonce,redirect_uri:c.origin+path,
    code_challenge:await oidc.calculatePKCECodeChallenge(verifier),code_challenge_method:'S256'});
   res.setHeader('Set-Cookie',loginCookie(c,FLOW,{verifier,state,nonce},600));
   return redirect(res,target);
  }
  if(action==='callback'&&req.method==='GET'){
   res.setHeader('Set-Cookie',cookieValue(FLOW,'',0));
   const flow=readCookie(req,c,FLOW,600);
   if(!flow)return redirect(res,'/?conta=expirada');
   try{
    const url=new URL(req.url,c.origin);
    if(url.origin!==c.origin||url.pathname!==path)throw Error('callback location');
    const issuer=await provider(c);
    const tokens=await oidc.authorizationCodeGrant(issuer,url,{pkceCodeVerifier:flow.verifier,expectedState:flow.state,expectedNonce:flow.nonce,idTokenExpected:true});
    const claims=tokens.claims();
    let user=identity(claims,c.owner);
    if(user&&!user.email&&tokens.access_token){
     const info=await oidc.fetchUserInfo(issuer,tokens.access_token,claims.sub);
     if(info.sub===claims.sub)user=identity({...claims,email:info.email,email_verified:info.email_verified,name:info.name},c.owner);
    }
    if(!user?.email||(!c.open&&!user.admin))return redirect(res,'/?conta=restrita');
    await makeDb(c)('monofy_app_users',{method:'POST',query:{on_conflict:'subject'},prefer:'resolution=merge-duplicates,return=minimal',
      body:{subject:user.subject,email:user.email,display_name:user.displayName,last_seen_at:new Date().toISOString()}});
    res.setHeader('Set-Cookie',[cookieValue(FLOW,'',0),loginCookie(c,SESSION,user,TTL)]);
    return redirect(res,'/?conta=ok');
   }catch{return redirect(res,'/?conta=falhou');}
  }
  if(action==='logout'&&req.method==='POST'){
   if(!sameOrigin(req,c))return res.status(403).json({error:'origin'});
   res.setHeader('Set-Cookie',cookieValue(SESSION,'',0));return res.status(200).json({ok:true});
  }
  return res.status(404).json({error:'not_found'});
 }catch{return res.status(503).json({error:'unavailable'});}
}
