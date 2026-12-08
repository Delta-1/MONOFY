import { createHash } from 'node:crypto';
import { isIP } from 'node:net';

const WORKS='https://api.crossref.org/works';
const CANONICAL_ORIGIN='https://monofy.uwy.app';
const safe=(x,n)=>String(typeof x==='string'?x:'').replace(/<[^>]{1,200}>/gu,'').replace(/[\p{Cc}\p{Cf}]/gu,' ').replace(/\s+/gu,' ').trim().slice(0,n);
const heading=/^[\p{L}\p{M}\p{N}\s.,:;?()'’"\-/]+$/u;
const doiPattern=/^10\.\d{4,9}\/[\x21-\x7E]{1,220}$/i;

export function cleanQuery(input) {
  if(typeof input!=='string'||input.length>150||/[\p{Cc}\p{Cf}]/u.test(input))return '';
  const normalized=input.normalize('NFC').replace(/\s+/gu,' ').trim();
  return normalized.length<=120 && !/\b(?:https?:\/\/|www\.)/i.test(normalized) && heading.test(normalized)
    && (normalized.match(/[\p{L}\p{N}]/gu)||[]).length>=5 ? normalized : '';
}

export function normalizeWorks(items){
  const used=new Set();
  if(!Array.isArray(items))return [];
  return items.slice(0,12).flatMap(a=>{
    const doi=safe(a?.DOI,240),title=safe(a?.title?.[0],250);
    if(!title || !doiPattern.test(doi)||used.has(doi.toLowerCase()))return [];
    used.add(doi.toLowerCase());
    const year=Number(a?.issued?.['date-parts']?.[0]?.[0]);
    const authors=(Array.isArray(a?.author)?a.author:[]).slice(0,3).map(y=>[safe(y?.given,65),safe(y?.family,65)].filter(Boolean).join(' ')).filter(Boolean).join(', ');
    // Encode each DOI segment. The URL starts at the public DOI resolver; no arbitrary provider URLs.
    const url='https://doi.org/'+doi.split('/').map(encodeURIComponent).join('/');
    return [{title,url,source:safe(a?.['container-title']?.[0],160)||safe(a?.publisher,160)||'Crossref',
      ...(year>=1400&&year<=2100?{year}:{}),...(authors?{authors}:{})}];
  }).slice(0,6);
}

export function makeSearch({fetcher=fetch,clock=Date.now,env=process.env}={}){
  const rate=new Map();
  let busy=false,nextAt=0;
  const origins=new Set([CANONICAL_ORIGIN]);
  if(env.VERCEL_ENV==='preview'&&/^[a-z\d-]+\.vercel\.app$/i.test(env.VERCEL_URL||''))origins.add('https://'+env.VERCEL_URL);
  return async (req,res)=>{
    res.setHeader('Cache-Control','no-store');
    if(req.method!=='POST'){res.setHeader('Allow','POST');return res.status(405).json({error:'method'});}
    if(!origins.has(req.headers.origin)||new URL(req.headers.origin).host!==req.headers.host)return res.status(403).json({error:'origin'});
    if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))return res.status(415).json({error:'format'});
    const query=cleanQuery(req.body?.query);
    if(!query)return res.status(400).json({error:'invalid_query'});
    const ip=req.headers['x-vercel-forwarded-for'];
    if(typeof ip!=='string'||!isIP(ip))return res.status(503).json({error:'unavailable'});
    const now=clock();
    const bucket=Math.floor(now/60000);
    // Instance-local backpressure; no storage/logs of topics or user drafts.
    if(rate.size>320)for(const [k,v] of rate)if(v.bucket!==bucket)rate.delete(k);
    const key=createHash('sha256').update(bucket+':'+ip).digest('base64url');
    const state=rate.get(key)||{bucket,count:0};
    if(state.count>=6||busy||now<nextAt||rate.size>=1000){
      res.setHeader('Retry-After',state.count>=6?'30':'2');
      return res.status(429).json({error:'limit'});
    }
    state.count++;rate.set(key,state);busy=true;nextAt=now+900;
    try{
      const url=new URL(WORKS);
      url.searchParams.set('query.bibliographic',query);
      url.searchParams.set('rows','10');
      url.searchParams.set('select','DOI,title,container-title,author,publisher,issued');
      const reply=await fetcher(url,{signal:AbortSignal.timeout(5600),headers:{Accept:'application/json','User-Agent':'Monofy research suggestions (https://monofy.uwy.app/)'},redirect:'error'});
      if(reply.status===429){res.setHeader('Retry-After','10');return res.status(429).json({error:'limit'});}
      if(!reply.ok)return res.status(502).json({error:'provider'});
      const result=await reply.json();
      if(result?.status!=='ok'||!Array.isArray(result?.message?.items))return res.status(502).json({error:'provider'});
      return res.status(200).json({results:normalizeWorks(result.message.items)});
    }catch{return res.status(502).json({error:'provider'});}
    finally{busy=false;}
  };
}
export default makeSearch();
