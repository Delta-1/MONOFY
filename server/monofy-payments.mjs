import {createHmac,timingSafeEqual} from 'node:crypto';
export const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(x);
export const chargeId=x=>typeof x==='string'&&/^chg_[A-Za-z0-9_-]{8,64}$/.test(x);
const integer=(x,min,max)=>/^[1-9][0-9]*$/.test(x||'')&&+x>=min&&+x<=max?+x:null;
export const demoOffer=Object.freeze({amount:1990,credits:10,cost:10,demo:true});
export function paymentConfig(env){
 if(env.MONOFY_PAID_ENABLED!=='true')return null;
 const amount=integer(env.MONOFY_PACKAGE_BRL_CENTS,100,1000000),credits=integer(env.MONOFY_PACKAGE_CREDITS,1,100000),cost=integer(env.MONOFY_COMPLETE_CREDITS,1,100000);
 const key=env.MONOFY_HUBCASH_API_KEY,secret=env.MONOFY_HUBCASH_WEBHOOK_SECRET,app=env.MONOFY_HUBCASH_APP_ID,account=env.MONOFY_HUBCASH_ACCOUNT_ID;
 if(!amount||!credits||!cost||cost>credits||!/^hc_(?:test|live)_[a-zA-Z0-9_-]{20,120}$/.test(key||'')||!/^whsec_[a-zA-Z0-9_-]{20,120}$/.test(secret||'')||!/^app_[a-zA-Z0-9_-]{8,64}$/.test(app||'')||!/^acc_[a-zA-Z0-9_-]{8,64}$/.test(account||''))return null;
 return {amount,credits,cost,key,secret,app,account};
}
export const rpc=(db,name,body)=>db('rpc/monofy_'+name,{method:'POST',body});
export function checkoutURL(raw){
 try{const u=new URL(raw);return u.protocol==='https:'&&!u.port&&!u.username&&!u.password&&['mercadopago.com.br','www.mercadopago.com.br','mercadopago.com','www.mercadopago.com','sandbox.mercadopago.com.br','sandbox.mercadopago.com'].includes(u.hostname)?u.href:null;}catch{return null;}
}
const cents=n=>typeof n==='number'&&Number.isFinite(n)?Math.round(n*100):null;
export function matchesCharge(c,o,paid=false){
 return Boolean(chargeId(c?.id)&&(!o.charge_id||c.id===o.charge_id)&&c.appId===o.app_id&&c.accountId===o.account_id&&c.externalReference===o.id&&c.object==='checkout'&&c.mode==='once'&&c.currency==='BRL'&&cents(c.amount)===o.amount_cents&&(!paid||(c.status==='paid'&&c.paidCount===1&&cents(c.paidTotal)===o.amount_cents)));
}
export async function hub(cfg,fetcher,path,body,id){
 const r=await fetcher('https://hubcash.uwy.app/v1/'+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+cfg.key,...(body?{'Content-Type':'application/json','Idempotency-Key':id}:{})},body:body?JSON.stringify(body):undefined,redirect:'error',signal:AbortSignal.timeout(9000)});
 if(!r.ok)throw Error('hubcash');
 return r.json();
}
export function verifyHub(raw,signature,secret,now=Date.now()){
 if(typeof signature!=='string'||signature.length>130)return false;
 const match=/^t=(\d{10}),\s*v1=([0-9a-f]{64})$/.exec(signature);
 if(!match||Math.abs(now/1000-Number(match[1]))>300)return false;
 return timingSafeEqual(Buffer.from(match[2],'hex'),createHmac('sha256',secret).update(match[1]+'.').update(raw).digest());
}
