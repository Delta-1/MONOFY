import {readConfig,makeDb,session,prepare,allowed,sameOrigin,asJson} from '../server/monofy-control.mjs';
import {paymentConfig,demoOffer,rpc,hub,uuid,chargeId,matchesCharge,checkoutURL,verifyHub} from '../server/monofy-payments.mjs';
export const config={api:{bodyParser:false}};
const prefix='monofy-credit:';
async function readBody(req){
 let size=0;const chunks=[];
 for await(const c of req){const b=Buffer.from(c);size+=b.length;if(size>32000)throw Error('body');chunks.push(b);}
 const raw=Buffer.concat(chunks);
 return {raw,value:JSON.parse(raw.toString('utf8'))};
}
const findOrder=(db,id,subject)=>db('monofy_credit_orders',{query:{id:'eq.'+id,...(subject?{subject:'eq.'+subject}:{}),select:'id,amount_cents,credits,charge_id,status,app_id,account_id',limit:1}}).then(r=>r?.[0]);
async function applyCharge(db,o,c){
 if(!matchesCharge(c,o)||c.status==='paid'&&!matchesCharge(c,o,true))throw Error('mismatch');
 if(c.status==='paid'||c.status==='refunded'){
  const r=await rpc(db,'apply_credit_order',{p_order:o.id,p_charge:c.id,p_state:c.status});
  if(!['credited','refunded','unchanged'].includes(r?.status))throw Error('settle');
  return r.status==='unchanged'?(c.status==='paid'?'credited':'refunded'):r.status;
 }
 return o.status;
}
export function makeCredits(env=process.env,fetcher=fetch){
 return async(req,res)=>{
  prepare(res);const c=readConfig(env),cfg=paymentConfig(env);
  if(!c)return res.status(503).json({error:'payments_disabled'});
  if(!allowed(req,c))return res.status(403).json({error:'origin'});

  const action=req.query?.action;
  if(action==='demo'){
   if(req.method!=='POST'||!sameOrigin(req,c)||!asJson(req))return res.status(403).json({error:'origin'});
   if(!session(req,c))return res.status(401).json({error:'session'});
   return res.status(200).json({mode:'demo',provider:'Mercado Pago via HubCash',steps:['pacote exibido','pagamento simulado','saldo preservado'],offer:demoOffer,charged:false,balanceChanged:false});
  }
  if(!cfg)return res.status(503).json({error:'payments_disabled'});
  const db=makeDb(c,fetcher);
  if(action==='webhook'){
   if(req.method!=='POST'||!asJson(req))return res.status(405).json({error:'method'});
   let event;try{event=await readBody(req);}catch{return res.status(400).json({error:'body'});}
   if(!verifyHub(event.raw,req.headers['x-hubcash-signature'],cfg.secret))return res.status(401).json({error:'signature'});
   const id=event.value?.data?.id,order=event.value?.data?.externalReference;
   if(!['charge.paid','charge.refunded','charge.updated'].includes(event.value?.type)||!uuid(order)||!chargeId(id))return res.status(200).json({ok:true});
   try{
    const o=await findOrder(db,order);if(!o)return res.status(200).json({ok:true});
    const live=await hub(cfg,fetcher,'charges/'+id);
    await applyCharge(db,o,live);
    return res.status(200).json({ok:true});
   }catch{return res.status(503).json({error:'payment_unconfirmed'});}
  }
  const user=session(req,c);
  if(!user)return res.status(401).json({error:'session'});
  if(user.admin)return res.status(403).json({error:'unlimited_credits'});
  if(req.method!=='POST'||!sameOrigin(req,c)||!asJson(req))return res.status(403).json({error:'origin'});
  let obj;try{obj=(await readBody(req)).value;}catch{return res.status(400).json({error:'body'});}
  if(!uuid(obj?.id))return res.status(400).json({error:'order'});
  try{
   if(action==='status'){
    const o=await findOrder(db,obj.id,user.subject);if(!o)return res.status(404).json({error:'order'});
    const r=o.charge_id?await hub(cfg,fetcher,'charges/'+o.charge_id):null;
    const status=r?await applyCharge(db,o,r):o.status;
    return res.status(200).json({status});
   }
   if(action!=='create'||obj.amount!==cfg.amount||obj.credits!==cfg.credits)return res.status(409).json({error:'offer_changed'});
   const claim=await rpc(db,'start_credit_order',{p_order:obj.id,p_subject:user.subject,p_amount:cfg.amount,p_credits:cfg.credits,p_app:cfg.app,p_account:cfg.account});
   if(!['create','recover'].includes(claim?.status))return res.status(409).json({error:'order_unavailable'});
   const id=claim.id;const o=await findOrder(db,id,user.subject);if(!o)throw Error('order');
   let created;
   if(claim.status==='create'){
    created=await hub(cfg,fetcher,'checkouts',{amount:o.amount_cents/100,description:'Monofy · '+o.credits+' créditos',customer:{email:user.email},externalReference:o.id,returnUrl:c.origin+'/?creditOrder='+o.id,mode:'once',expiresInMinutes:30,maxInstallments:1},prefix+o.id);
   }else if(o.charge_id)created=await hub(cfg,fetcher,'charges/'+o.charge_id);
   else{
    const list=await hub(cfg,fetcher,'charges?externalReference='+o.id);
    created=Array.isArray(list?.data)&&list.data.length===1?list.data[0]:null;
    if(!created)return res.status(409).json({error:'payment_pending',id});
   }
   if(!matchesCharge(created,o))throw Error('mismatch');
   const bound=await rpc(db,'bind_credit_charge',{p_order:o.id,p_charge:created.id});
   if(bound!==true)throw Error('bind');
   if(created.status==='paid'||created.status==='refunded'){
    const status=await applyCharge(db,{...o,charge_id:created.id},created);
    return res.status(200).json({id,status});
   }
   const url=checkoutURL(created.checkoutUrl);
   if(created.status!=='pending'||!url)return res.status(409).json({error:'payment_pending',id});
   return res.status(200).json({id,url,status:'pending'});
  }catch{return res.status(503).json({error:'payment_unconfirmed'});}
 };
}
export default makeCredits();
