import {cp,readFile,writeFile} from 'node:fs/promises';
const path='dist/ui-chat.js', html='dist/index.html', worker='dist/sw.js';
for(const name of ['monofy-human.js','monofy-human.css'])await cp(name,'dist/'+name);
const once=(s,a,b)=>{if(s.split(a).length!==2)throw Error('Monofy conversa: '+a);return s.replace(a,()=>b);};
let code=await readFile(path,'utf8');
const field='researchQuery:useShared()';
if(code.includes(field)){
  const start=code.indexOf(field),end=code.indexOf('}),signal:AbortSignal.timeout',start);
  if(end<0)throw Error('Monofy pesquisa: parâmetros de envio mudaram.');
  code=code.slice(0,start)+"researchEnabled:Boolean(useShared()&&researchControls.querySelector('[data-ui-search]').checked),researchTopic:researchControls.querySelector('[data-ui-topic]').value.trim().slice(0,240)||undefined"+code.slice(end);
}
code=code.replace('Se não indicar um termo, a Uí usa o título do trabalho e a última pergunta como consulta. Não envia os arquivos nem os trechos do editor aos índices.','A Uí pesquisa quando a pergunta ou o trabalho pede fontes. Se quiser direcionar a pesquisa, informe só palavras-chave; não inclua dados privados.');
const legacyStart=code.indexOf('    try{const doc=JSON.parse(payload.text);');
const legacyEnd=code.indexOf('\n  }',legacyStart);
if(legacyStart<0||legacyEnd<0)throw Error('Monofy conversa: resposta de IA não encontrada.');
const format=[
  "    try{",
  "      const doc=JSON.parse(payload.text), records=Array.isArray(payload.sources)?payload.sources:[];",
  "      doc.sourceCards=window.monofyHumanReply?.cleanSources(records)||[];\n  "+"      for(const figure of doc.draft?.figures||[]){figure.credits=(figure.sourceIds||[]).map(id=>records.find(s=>s.id===id)).filter(Boolean).map(s=>s.title+(s.year?' ('+s.year+')':'')+': '+s.url);}",
  "      if(Array.isArray(doc.draft?.sections)){",
  "        const cited=records.filter(s=>s?.cited===true&&/^S\\d+$/.test(s.id||''));",
  "        const newRefs=cited.map(s=>'['+s.id+'] '+(s.authors||'Autoria não informada')+' ('+(s.year||'s.d.')+'). '+s.title+'. '+s.journal+'. '+s.url).join('\\n');",
  "        const used=new Set([...doc.draft.sections.flatMap(s=>[s.text,...(s.subsections||[]).map(part=>part.text)]).join(' ').matchAll(/\\[(S\\d+)\\]/g)].map(m=>m[1]));",
  "        const old=oldReferences.split('\\n').filter(line=>{const id=line.match(/^\\[(S\\d+)\\]/)?.[1];return id&&used.has(id)&&!cited.some(s=>s.id===id);});",
  "        const refs=[...old,newRefs].filter(Boolean).join('\\n');",
  "        const body=doc.draft.sections.filter(s=>!/^(?:referências bibliográficas|references|referencias bibliográficas|参考文献)$/i.test(s.heading||''));",
  "        doc.draft.sections=[...body,{heading:'Referências bibliográficas',text:refs||'[Nenhuma fonte localizada foi citada; revise e complete as referências.]'}];",
  "      }",
  "      return JSON.stringify(doc);",
  "    }catch{return payload.text;}",
].join('\n');
code=code.slice(0,legacyStart)+format+code.slice(legacyEnd);
code=once(code,'return {answer:response,draft:title&&sections.length?{title,sections,figures}:null};',
  "return {answer:window.monofyHumanReply?.cleanReply(response)||response,parts:Array.isArray(obj?.messages)?obj.messages.slice(0,5).map(p=>cap(p,3000)).filter(Boolean):null,sourceCards:window.monofyHumanReply?.cleanSources(obj?.sourceCards)||[],draft:title&&sections.length?{title,sections,figures}:null};");
code=once(code,"node('p',turn.text,'muc-message')","...(window.monofyHumanReply?.bubbles(turn,append)||[node('p',turn.text,'muc-message')])");
code=once(code,"    if(turn.draft){","    const sourcePanel=window.monofyHumanReply?.cards(turn,append);if(sourcePanel)a.append(sourcePanel);\n    if(turn.draft){");
code=once(code,"text:parsed.answer,draft:parsed.draft","text:parsed.answer,parts:parsed.parts,sourceCards:parsed.sourceCards,draft:parsed.draft");
await writeFile(path,code);
let page=await readFile(html,'utf8');
page=once(page,'</head>','<link rel="stylesheet" href="monofy-human.css?v=1">\n</head>');
page=once(page,'</body>','<script src="monofy-human.js?v=1"></script>\n</body>');
page=page.replace(/ui-chat\.js\?v=([^"]+)/,'ui-chat.js?v=$1-human1');
await writeFile(html,page);
const sw=await readFile(worker,'utf8');
await writeFile(worker,once(sw,"  'index.html',","  'index.html',\n  'monofy-human.js?v=1',\n  'monofy-human.css?v=1',").replace(/ui-chat\.js\?v=([^']+)/,"ui-chat.js?v=$1-human1").replace(/(const CACHE_NAME = '[^']+)/,"$1-human1"));
