import assert from 'node:assert/strict';
import {test} from 'node:test';
import {planResearch,relevantWorks,stripChatCitations} from '../server/monofy-academic-relevance.mjs';
const input=(text,project)=>({turns:[{role:'student',text}],project:project?{title:project}:null});
const legacy={researchQuery:'Fisiologia renal Oi Lila, tudo bem?'};
test('greetings, ordinary chat, and disabled research do not search even with project context',()=>{
 assert.equal(planResearch(legacy,input('Oi Uí, tudo bem?','Fisiologia renal')).topic,'');
 assert.equal(planResearch(legacy,input('Oi UY, tudo bem?','Fisiologia renal')).topic,'');
 assert.equal(planResearch(legacy,input('O que é filtrado?','Fisiologia renal')).topic,'');
 assert.equal(planResearch({researchEnabled:false},input('Me dê referências sobre fisiologia renal')).topic,'');
});
test('explicit sources and complete writing use only a bounded theme, never the user turn',()=>{
 assert.equal(planResearch({researchEnabled:true},input('Me dê fontes sobre fisiologia renal.')).topic,'fisiologia renal');
 assert.equal(planResearch({researchEnabled:true},input('Procure artigos.','Fisiologia renal')).topic,'Fisiologia renal');
 assert.equal(planResearch({researchEnabled:true},input('Faça uma monografia sobre metabolismo de lipídios.'),true).topic,'metabolismo de lipídios');
 assert.equal(planResearch({researchEnabled:true},input('Busque fontes sobre joao@email.com')).topic,'');
});
test('relevance gates abstracts and conference proceedings; supports renal synonyms',()=>{
 const correct={title:'Integrated kidney physiology and electrolyte transport',doi:'10.1000/good'};
 const collection={title:'Conference Abstracts on Renal Medicine',doi:'10.1000/collection'};
 const wrong={title:'Annual Congress of Neurology Outcomes',abstract:'Renal function is described briefly.',doi:'10.1000/wrong'};
 assert.deepEqual(relevantWorks('Fisiologia renal',[wrong,collection,correct]),[correct]);
 assert.deepEqual(relevantWorks('metabolismo de lipídios',[{title:'Renal glucose metabolism',doi:'10.1000/irrelevant-small-match'},{title:'Lipid metabolism during fasting'}]).map(s=>s.title),['Lipid metabolism during fasting']);
 assert.deepEqual(relevantWorks('Fisiologia renal',[wrong]),[]);
});
test('chat text suppresses opaque IDs and technical placeholders',()=>{
 assert.equal(stripChatCitations('O rim filtra [S12345]. Revise [fonte a verificar].'),'O rim filtra. Revise.');
});
