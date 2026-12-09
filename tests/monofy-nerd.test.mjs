import assert from 'node:assert/strict';
import {test} from 'node:test';
import {nerdTerms,runNerd} from '../server/monofy-nerd.mjs';
const record=(id,doi,abstract='Resultados do estudo.')=>({id,doi,title:'Estudo sobre arborização urbana',abstract,database:'Crossref',url:'https://doi.org/'+doi});
test('filters private queries and caps search breadth',()=>{
 assert.deepEqual(nerdTerms(['urban tree canopy','CPF 123456','https://example.org','evaporative cooling']),['urban tree canopy']);
});
test('compares abstracts, deduplicates DOI, and binds findings to actual returned sources only',async()=>{
 const stages=[], asks=[];
 const result=await runNerd({question:'Como as árvores reduzem ilhas de calor?',language:'português',locale:'pt-BR',progress:x=>stages.push(x),
 lookup:async()=>[record('S1','10.9999/a'),record('S2','10.9999/b','')],
 generate:async (instr,payload)=>{
  asks.push(payload);
  return asks.length===1?{queries:['urban trees heat','urban canopy temperature']}:{
   intro:'Vamos separar efeito e mecanismo.',findings:[{text:'A temperatura foi menor.',sourceIds:['S999','S1']},{text:'Este dado não existe.',sourceIds:['S2']}],
   limits:'Os desenhos dos estudos podem ser diferentes.',hypothesis:'Mais sombra pode reduzir a temperatura do solo.',test:'Compare áreas equivalentes.'};
 }});
 const doc=JSON.parse(result.text);
 assert.deepEqual(stages,['nerdPlan','nerdSearch','nerdCompare']);
 assert.deepEqual(asks[0],{question:'Como as árvores reduzem ilhas de calor?'});
 assert.equal(asks[1].records.length,1);
 assert.equal(doc.draft,null);
 assert.match(doc.answer,/temperatura foi menor\. \(1\)/);
 assert.match(doc.answer,/Hipótese para investigar/);
 assert.match(doc.answer,/não comprova originalidade/);
 assert.doesNotMatch(doc.answer,/Este dado não existe/);
 assert.equal(result.sources.length,1);
});
test('metadata alone cannot support a finding or trigger synthesis',async()=>{
 let calls=0;
 const out=await runNerd({question:'Árvores e ilhas de calor urbanas',language:'português',locale:'pt-BR',progress:()=>{},
 lookup:async()=>[record('S1','10.9999/a','')],generate:async()=>{calls++;return {queries:['urban canopy temperature']};}});
 assert.equal(calls,1);assert.deepEqual(out.sources,[]);
 assert.match(JSON.parse(out.text).answer,/Não encontrei resumos/);
});
test('private contact information does not reach model or indexes',async()=>{
 const fail=()=>assert.fail('external transmission');
 const result=await runNerd({question:'Pesquise com o email pessoa@example.org',locale:'pt-BR',progress:fail,lookup:fail,generate:fail});
 assert.match(JSON.parse(result.text).answer,/sem dados pessoais/);
});
