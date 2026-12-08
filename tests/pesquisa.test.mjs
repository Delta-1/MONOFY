import test from 'node:test';
import assert from 'node:assert/strict';
import {cleanQuery,makeSearch,normalizeWorks} from '../api/monofy-pesquisa.mjs';
const item={DOI:'10.1000/article',title:['<i>Pesquisas</i> revisadas'],issued:{'date-parts':[[2025,4]]},author:[{given:'A.',family:'Silva'}],publisher:'Universidade A'};
const call=async(handler,body={query:'Saúde coletiva na escola'},extra={},method='POST')=>{
 const res={headers:{},setHeader(k,v){this.headers[k]=v},status(n){this.code=n;return this},json(v){this.body=v;return this}};
 await handler({body,method,headers:{origin:'https://monofy.uwy.app',host:'monofy.uwy.app','content-type':'application/json','x-vercel-forwarded-for':'192.0.2.1',...extra}},res);
 return res;
};
test('limits topics and does not accept personal email or URL syntax',()=>{
 assert.equal(cleanQuery('fogo'), '');assert.equal(cleanQuery('email@example.org'),'');assert.equal(cleanQuery('https://example.org'),'');
 assert.equal(cleanQuery('  Revisão   bibliográfica  '),'Revisão bibliográfica');assert.equal(cleanQuery('x'.repeat(125)),'');
});
test('returns only normalized DOI sources and removes duplicates',()=>{
 assert.deepEqual(normalizeWorks([item,item,{DOI:'javascript:alert(1)',title:['no']}]),[{title:'Pesquisas revisadas',url:'https://doi.org/10.1000/article',year:2025,authors:'A. Silva',source:'Universidade A'}]);
});
test('requires same origin, trusted address and sends only the opted-in topic; rate limit works',async()=>{
 let calls=0,now=1000;
 const h=makeSearch({clock:()=>now,fetcher:async (url)=>{calls++;assert.equal(url.origin,'https://api.crossref.org');assert.equal(url.searchParams.get('query.bibliographic'),'Saúde coletiva na escola');assert.equal(url.searchParams.get('draft'),null);return Response.json({status:'ok',message:{items:[item]}});}});
 assert.equal((await call(h,undefined,{origin:'https://elsewhere.test'})).code,403);
 assert.equal((await call(h,undefined,{'x-vercel-forwarded-for':'','x-forwarded-for':'192.0.2.1'})).code,503);
 assert.equal((await call(h,undefined,{},'GET')).code,405);
 for(let i=0;i<6;i++){assert.equal((await call(h,{query:'Saúde coletiva na escola',draft:'do not send'})).code,200);now+=1000;}
 assert.equal((await call(h)).code,429);assert.equal(calls,6);
 assert.equal((await call(makeSearch({fetcher:async()=>new Response('',{status:503})}))).code,502);
});
