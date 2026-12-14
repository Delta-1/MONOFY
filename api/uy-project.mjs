import {createHash,timingSafeEqual} from 'node:crypto';
import {generateForAccount} from './monofy-ui.mjs';
import {readConfig,session,allowed,asJson,makeDb,prepare} from '../server/monofy-control.mjs';
const idPattern=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const digest=s=>createHash('sha256').update(s).digest();

export function projectApi(env=process.env,fetcher=fetch,generate=generateForAccount) {
  return async function handle(req,res){
    prepare(res);
    const c=readConfig(env),token=env.MONOFY_UY_PROJECT_TOKEN;
    if(!c||!/^[-_a-zA-Z0-9]{43,100}$/.test(token||''))return res.status(503).json({error:'integration_setup'});
    if(!allowed(req,c))return res.status(403).json({error:'origin'});
    if(req.method==='POST'){
      const auth=req.headers.authorization;
      if(typeof auth!=='string'||auth.length>128||!timingSafeEqual(digest(auth),digest('Bearer '+token)))return res.status(401).json({error:'service_auth'});
      if(!asJson(req))return res.status(415).json({error:'format'});
      const {subject,topic,mode}=req.body||{};
      if(!/^[a-f0-9]{64}$/.test(subject||'')||typeof topic!=='string'||topic.trim().length<4||topic.length>140||mode!=='sandbox'||Object.keys(req.body).length!==3)return res.status(400).json({error:'request'});
      if(!c.aiReady)return res.status(503).json({error:'setup'});
      try{
        const db=makeDb(c,fetcher);
        const rows=await db('monofy_app_users',{query:{subject:'eq.'+subject,select:'email',limit:1}});
        if(!rows?.[0]||rows[0].email!==c.owner)return res.status(403).json({error:'owner_link_required'});
        return await generate({env,fetcher,c,user:{subject,admin:true},res,body:{language:'pt-BR',completeTopic:topic.trim(),researchEnabled:true,progress:true,turns:[{role:'student',text:'Gere uma monografia completa sobre '+topic.trim()}]}});
      }catch{return res.headersSent?res.end():res.status(503).json({error:'generation_unavailable'});}
    }
    if(req.method!=='GET')return res.status(405).json({error:'method'});
    const account=session(req,c);
    if(!account)return res.status(401).json({error:'session'});
    const id=req.query?.id;
    if(!idPattern.test(id||''))return res.status(400).json({error:'project_id'});
    try{
      const response=await fetcher('https://uy.uwy.app/api/monofy/result',{method:'POST',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(12000),
        headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify({subject:account.subject,id})});
      if(!response.ok)return res.status(response.status===404?404:502).json({error:response.status===404?'project_not_found':'unavailable'});
      const data=await response.json();
      if(data.projectId!==id||!data.draft?.sections?.length)return res.status(502).json({error:'invalid_project'});
      return res.status(200).json({projectId:id,draft:data.draft,sources:data.sources||[]});
    }catch{return res.status(503).json({error:'unavailable'});}
  };
}
export default projectApi();
