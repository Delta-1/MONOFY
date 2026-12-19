import test from 'node:test';
import assert from 'node:assert/strict';
import {apaEvidence,APA_MAX_TEXT} from '../server/monofy-apa-review.mjs';
import {explicitCover,materialSections} from '../monofy-apa-format.mjs';

test('preserves ordered section content and literal references; escapes HTML',()=>{
 const sample='Capa\n\nIntrodução\nOriginal <b>& trecho</b>\n\nMétodo original.\n\nReferências\nSilva (2020).';
 const sections=materialSections(sample,{id:()=>String(Math.random())});
 assert.deepEqual(sections.map(s=>s.title),['Texto do trabalho','Introdução','Referências']);
 assert.match(sections[1].content,/Original &lt;b&gt;&amp; trecho&lt;\/b&gt;/);
 assert.match(sections[1].content,/Método original/);
 assert.match(sections[2].content,/Silva \(2020\)/);
 assert.match(sections[1].content,/text-align:justify/);
 assert.match(materialSections(sample,{justify:false,id:()=>1})[1].content,/text-align:left/);
});
test('uses exact cover evidence only and does not fill absent fields',()=>{
 const source='Título: Las aves\nIntegrantes: Ana Real; Julia Verde\nDocente: Laura Luna\n';
 assert.deepEqual(explicitCover(source),{title:'Las aves',student:'Ana Real; Julia Verde',professor:'Laura Luna',university:'',subject:''});
 assert.deepEqual(apaEvidence({title:'Las aves',student:['Ana Real','Autor Falso','Julia   Verde'],professor:'Pessoa inventada',university:null,subject:'Engenharia'},source),
 {title:'Las aves',student:'Ana Real; Julia Verde',professor:'',university:'',subject:''});
 assert.equal(explicitCover(source+'Docente: Outra Pessoa').professor,'');
 assert.equal(APA_MAX_TEXT,60000);
});
test('optional AI hints insert headings without moving or manufacturing source paragraphs',async()=>{
 const {apaSectionHints}=await import('../server/monofy-apa-review.mjs');
 const a='Este parágrafo pertence ao texto de abertura.';
 const b='Este parágrafo descreve as etapas da coleta.';
 const source=a+'\n'+b;
 const hints=apaSectionHints({sections:[null,{heading:'Metodologia',anchor:b},{heading:'Conclusão',anchor:'texto sem evidência no material'},{heading:'HTML proibido',anchor:a}]},source);
 assert.equal(hints.length,1);
 assert.deepEqual(materialSections(source,{hints,id:()=>1}).map(s=>s.title),['Texto do trabalho','Metodologia']);
 assert.deepEqual(materialSections('Introdução\n'+source,{hints,id:()=>1}).map(s=>s.title),['Introdução']);
 assert.match(materialSections(source,{hints,id:()=>1})[1].content,/etapas da coleta/);
});

test('numbered Resumen and Markdown Abstract remain distinct preliminary sections',()=>{
 const material='1. Resumen:\nResumen en español.\n## 2) Abstract\nEnglish abstract.\n3. Introducción\nTexto original.';
 const sections=materialSections(material,{id:()=>1});
 assert.deepEqual(sections.map(section=>section.id),['sec-resumo-1','sec-abstract-1','sec-apa-1']);
 assert.deepEqual(sections.map(section=>section.title),['1. Resumen:','## 2) Abstract','3. Introducción']);
 assert.match(sections[0].content,/Resumen en español/);
 assert.match(sections[1].content,/English abstract/);
});

test('guided formatting offers local models beyond APA and sets each alignment',async()=>{
 const {documentFormats}=await import('../monofy-apa-format.mjs');
 assert.deepEqual(documentFormats.map(f=>f.id),['modelo-basico','apa-institucional','apa-estudante','abnt','apa-upds','upds-inv4','uap']);
 for(const f of documentFormats){
  assert.ok(f.label&&f.detail);
  assert.match(materialSections('Texto original.',{justify:f.justify,id:()=>1})[0].content,new RegExp('text-align:'+(f.justify?'justify':'left')));
 }
});
