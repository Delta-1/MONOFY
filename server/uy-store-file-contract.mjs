export const storeFileMimes=Object.freeze({
 monografia:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
 informe:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
 slides:'application/vnd.openxmlformats-officedocument.presentationml.presentation'
});
const modelSet=new Set(['normal','apa','abnt']);
const languageSet=new Set(['pt-BR','es','en']);
const int=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
const clean=(x,max)=>typeof x==='string'&&x.trim().length<=max&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/u.test(x)?x.trim():null;
export function validateStoreItem(item){
 if(!item||!Object.hasOwn(storeFileMimes,item.product))return {ok:false,reason:'product_not_automated'};
 const title=clean(item.title,120), materialText=clean(item.materialText,24000);
 if(!title||title.length<4||/[\r\n\t]/u.test(title))return {ok:false,reason:'title_required'};
 if(!materialText||[...materialText.matchAll(/\p{L}{2,}/gu)].length<20||materialText.length<100)return {ok:false,reason:'source_material_required'};
 if(item.product==='monografia'){
  if(!modelSet.has(item.model))return {ok:false,reason:'model_not_automated'};
  if(!int(item.pages,1,12)||item.pagesIsTarget!==true)return {ok:false,reason:'page_target_required'};
  if(item.material!=='ready'||item.sources!=='ready')return {ok:false,reason:'scope_review_required'};
 }
 if(item.product==='slides'&&!int(item.slides,1,12))return {ok:false,reason:'slide_count_not_automated'};
 if(item.quantity!==1)return {ok:false,reason:'quantity_not_automated'};
 const language=item.language??'pt-BR';
 if(!languageSet.has(language))return {ok:false,reason:'language_not_automated'};
 return {ok:true,payload:{product:item.product,title,materialText,language,quantity:1,
  ...(item.product==='monografia'?{model:item.model,pages:item.pages,pagesIsTarget:true,material:'ready',sources:'ready'}:{}),
  ...(item.product==='slides'?{slides:item.slides}:{})
 }};
}
export function storeFileName(item){
 const title=item.title.normalize('NFKD').replace(/\p{Diacritic}/gu,'').replace(/[^A-Za-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,65).toLowerCase();
 return item.product+'-'+(title||'uy')+'.'+(item.product==='slides'?'pptx':'docx');
}
export const storeServiceToken=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{43,100}$/.test(x);
