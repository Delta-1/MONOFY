import {createHash,timingSafeEqual} from 'node:crypto';
import {EventEmitter} from 'node:events';
import {generateForAccount} from './monofy-ui.mjs';
import {readConfig,allowed,asJson,prepare,makeDb,readProvider,goodModel,validApiKey,decryptKey} from '../server/monofy-control.mjs';
import {validateStoreItem,storeFileMimes,storeServiceToken} from '../server/uy-store-file-contract.mjs';
import {docxBytes,slidesBytes} from '../server/uy-store-office.mjs';
const digest=value=>createHash('sha256').update(value).digest();
const models={apa:'APA 7, alinhada à esquerda e espaço duplo',abnt:'modelo acadêmico ABNT genérico',normal:'modelo acadêmico básico'};
const langPrompt={
 'pt-BR':{monografia:'Estruture uma monografia aprofundada sobre o tema indicado. Use o material do cliente e a pesquisa bibliográfica.',informe:'Desenvolva o informe solicitado usando o material que enviei.',slides:'Estruture a apresentação solicitada usando o material que enviei.'},
 es:{monografia:'Estructure una monografía sobre el tema indicado. Use el material del cliente y la investigación bibliográfica.',informe:'Prepare el informe solicitado con el material enviado.',slides:'Prepare la presentación solicitada con el material enviado.'},
 en:{monografia:'Structure a monograph on the topic provided. Use the supplied material and bibliographic research.',informe:'Prepare the requested report using the supplied material.',slides:'Prepare the requested presentation using the supplied material.'}
};
function generationBody(item){
 const common={language:item.language,turns:[{role:'student',text:langPrompt[item.language][item.product]}],project:{title:item.title}};
 if(item.product==='monografia')return {...common,project:{...common.project,tipo:models[item.model],paginas:String(item.pages)},
  completeTopic:item.title,previousDraft:item.materialText,researchEnabled:true,progress:true,
  notes:'Meta de '+item.pages+' páginas, sujeita a conteúdo e formatação, sem prometer paginação exata.'};
 if(item.product==='slides')return {...common,presentation:'slides',presentationSource:item.materialText,researchEnabled:false,progress:true};
 return {...common,presentationSource:item.materialText,researchEnabled:false,progress:true};
}
class Capture extends EventEmitter{
 constructor(real){super();this.real=real;this.statusCode=200;this.chunks=[];this.bytes=0;this.response=null;}
 get destroyed(){return this.real.destroyed;}
 status(status){this.statusCode=status;return this;}
 json(payload){this.response={status:this.statusCode,payload};return this;}
 setHeader(){}
 write(chunk){
  this.bytes+=Buffer.byteLength(chunk);if(this.bytes>1_500_000)throw Error('generation_result_too_large');
  this.chunks.push(chunk);
 }
 end(){
  const value=this.chunks.join('').split('\n').filter(x=>x.trim()).at(-1);
  if(!value)return;
  const message=JSON.parse(value);
  if(message.type==='result')this.response={status:message.status,payload:message.payload};
 }
}
export function makeStoreGenerationApi(env=process.env,fetcher=fetch,generate=generateForAccount){
 return async function handler(req,res){
  prepare(res);
  const token=env.MONOFY_UY_STORE_GENERATION_TOKEN,c=readConfig(env);
  if(!storeServiceToken(token)||env.MONOFY_UY_STORE_GENERATION_ENABLED!=='true'||!c?.aiReady)return res.status(503).json({error:'integration_disabled'});
  if(!allowed(req,c))return res.status(403).json({error:'origin'});
  if(req.method!=='POST')return res.status(405).json({error:'method'});
  const auth=req.headers.authorization;
  if(typeof auth!=='string'||auth.length>110||!timingSafeEqual(digest(auth),digest('Bearer '+token)))return res.status(401).json({error:'service_auth'});
  if(!asJson(req))return res.status(415).json({error:'format'});
  const raw=req.body;
  if(raw?.action==='ready'&&Object.keys(raw).length===1){
   try{
    const settings=await readProvider(makeDb(c,fetcher));
    if(!settings?.enabled||!goodModel(settings.model)||!validApiKey(decryptKey(c,settings.key_ciphertext)))throw Error('provider');
    return res.status(200).json({ready:true});
   }catch{return res.status(503).json({error:'generation_unavailable'});}
  }
  const check=validateStoreItem(raw?.item);
  if(!check.ok||!raw||Object.keys(raw).length!==1)return res.status(422).json({error:check.reason||'request'});
  const item=check.payload;
  const capture=new Capture(res);
  const aborted=()=>capture.emit('close');
  res.once?.('close',aborted);
  try{
   // This service identity is internal and cannot access projects or purchase
   // credits; the trusted Store worker already checked the paid order.
   await generate({env,fetcher,c,user:{admin:true},body:generationBody(item),res:capture,storeScope:item});
   if(res.destroyed)return;
   const result=capture.response;
   if(result?.status===429)return res.status(429).json({error:'generation_quota'});
   if(result?.status===503)return res.status(503).json({error:'generation_unavailable'});
   const expected={monografia:'complete',slides:'presentation',informe:'store-report'}[item.product];
   if(result?.status!==200||result?.payload?.mode!==expected||typeof result.payload.text!=='string'){
    console.info('[store generation] unexpected result',item.product,result?.status??0);
    return res.status(422).json({error:'generation_quality'});
   }
   const material=JSON.parse(result.payload.text);
   const file=item.product==='slides'?await slidesBytes({item,presentation:material.presentation}):await docxBytes({item,draft:material.draft,sources:result.payload.sources});
   if(file.byteLength<200||file.byteLength>2_000_000)return res.status(422).json({error:'generation_quality'});
   res.setHeader('Content-Type',storeFileMimes[item.product]);
   return res.status(200).send(Buffer.from(file));
  }catch(e){
   const qualityCodes=new Set(['generation_quality','quality_monograph_structure','quality_report_structure','quality_slide_count','quality_slide_text']);
   const quality=qualityCodes.has(e?.message);
   console.info('[store generation] validation',item.product,quality?e.message:'render_unavailable');
   if(!res.destroyed)return res.status(quality?422:503).json({error:quality?'generation_quality':'generation_unavailable'});
  }finally{res.off?.('close',aborted);}
 };
}
export default makeStoreGenerationApi();
