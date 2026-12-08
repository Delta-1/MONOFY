import { createHmac } from 'node:crypto';
import { isIP } from 'node:net';

const MAX = 72_000;
const knownCodes = new Set([400, 429, 502, 503, 504]);
const origin = 'https://monofy.uwy.app';
function config(env) {
  return /^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(env.MONOFY_AI_SUPABASE_URL || '')
    && /^[a-zA-Z0-9_-]{43}$/.test(env.MONOFY_AI_RELAY_SECRET || '')
    ? { endpoint: env.MONOFY_AI_SUPABASE_URL + '/functions/v1/monofy-ui', secret: env.MONOFY_AI_RELAY_SECRET } : null;
}
export function makeRelay(env=process.env, fetcher=fetch) {
  return async (req,res) => {
    res.setHeader('Cache-Control', 'no-store');
    const c=config(env);
    if(req.method==='GET')return res.status(200).json({available:!!c});
    if(req.method!=='POST'){res.setHeader('Allow','GET, POST');return res.status(405).json({});}
    if(req.headers.origin!==origin || req.headers.host!=='monofy.uwy.app')return res.status(403).json({});
    if(!c)return res.status(503).json({});
    if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))return res.status(415).json({});
    if(!isIP(req.headers['x-vercel-forwarded-for']||''))return res.status(503).json({});
    const body=req.body;
    if(!body||typeof body!=='object'||!['chat','summary'].includes(body.mode)||!Array.isArray(body.turns))return res.status(400).json({});
    const data=JSON.stringify({mode:body.mode,turns:body.turns,work:body.work??null,client:createHmac('sha256',c.secret).update('monofy-ip:'+req.headers['x-vercel-forwarded-for']).digest('hex')});
    if(Buffer.byteLength(data)>MAX)return res.status(413).json({});
    try{
      const upstream=await fetcher(c.endpoint,{method:'POST',redirect:'error',headers:{'content-type':'application/json','authorization':'Bearer '+c.secret},body:data,signal:AbortSignal.timeout(27_000)});
      if(!upstream.ok)return res.status(knownCodes.has(upstream.status)?upstream.status:502).json({});
      const result=await upstream.json();
      if(typeof result.text!=='string'||!result.text.trim())return res.status(502).json({});
      return res.status(200).json({text:result.text.slice(0,5000)});
    }catch(e){return res.status(e?.name==='TimeoutError'?504:502).json({});}
  };
}
export default makeRelay();

