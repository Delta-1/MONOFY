const fold=s=>String(s||'').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'');
const stop=new Set('abordagem about agora analise analysis application applied artigo artigo artigos articles aspects assunto baseado basic completa completo concept conceptos conceitos content contexto definir desenvolvimento documento estudo estudie example exemplo explique explicacao explicacao fais fazer fontes fuentes guia informacao information introducao investigation investigacion investigacao lecture monografia overview paper pesquise pesquisar pesquisa perguntas project projeto question questions referencias references related report research resumo resultados review revisao revision reviews scientific scientificas sobre source sources student study studies summary tema textos topic trabalho trabalhos treatment university universidade use using voce voices western with without'.split(' '));
const common=new Set('cardiaco cardiac cardiaca cardiovascular clinic clinical clinical clinico clinica clinicos efeitos effect effects fator factors factor risk risks risco riscos human humans humana humano humanos health saude salud patient patients pacientes prevalence prevalencia diagnosis diagnostico treatment tratamiento tratamento therapy terapia relationship correlacao correlacion associated associacao association risk basic system sistemico sistemica sistema systems fisiologia physiology physiologie fisiologico fisiologica functioning funcionamento function functions funcional anatomia anatomy mechanisms mecanismo mecanismos program evidence evidencias medicine medicina'.split(' '));
const aliases=Object.fromEntries([
 ['kidney','renal renais renales kidney kidneys nephro kidneyfunction rin rines rinon rinones reno renalfunction rins nefro nefrologia nephrology nefrologico nephrologic'],
 ['glomerular','glomerular glomerulos glomerulo glomeruli glomerulus glomerulos glomerulares'],
 ['filtration','filtration filtracao filtracion filtering'],
 ['tubular','tubular tubules tubule tubulo tubulos'],
 ['hypertension','hypertension hipertensao hipertension'],
 ['diabetes','diabetes diabetico diabetic diabetica'],
 ['glucose','glucose glicose glucosa'],
 ['metabolism','metabolism metabolismo metabolica metabolico metabolic'],
 ['lipid','lipid lipids lipido lipidos lipidios lipideos lipideo lipoproteins lipoproteinas basichepaticlipid'],
 ['teratogen','teratogens teratogen teratogeno teratogenos teratogenic teratogenico'],
 ['skin','skin pele piel tegumentario tegumentar cutaneous cutaneo cutanea integumentary'],
 ['malformation','malformation malformations malformacao malformacoes malformacion malformaciones congenital congenita congenitas congenito congenitos'],
 ['pregnancy','pregnancy gestacao embarazo gravidez prenatal'],
 ['nervous','neurology neurologia neurological neurologico neural neuron'],
 ['physiology','physiology fisiologia fisiologico'],
].flatMap(([k,words])=>words.split(' ').map(w=>[w,k])));
const terms=s=>fold(s).match(/[\p{L}\p{N}]+/gu)?.filter(w=>w.length>=3&&!stop.has(w)&&!common.has(w)&&!/^\d+$/.test(w)).map(w=>aliases[w]||w)||[];
export function academicWords(s){return [...new Set(terms(s))];}
const privateText=/@|https?:\/\/|www\.|\b(?:telefone|celular|cpf|rg|passaporte|password|senha|endereco|correo|direccion|email|e-mail)\b|\d{3,}|\+?\d(?:[\s().+-]?\d){8,}/i;
const filler=/^(?:oi|ola|e ai|hey|hi|hello|hola|bom dia|boa tarde|boa noite|buen[oa]s? (?:dias|tardes|noches)|obrigad[oa]|valeu|gracias|thanks|thank you|tudo bem|como vai|eu estou bem|certo|otimo|beleza|legal|entendi|okay|ok)(?:[\s.,!?;:]+(?:ui|u[ií]|tudo bem|como vai|obrigad[oa]|valeu|so isso))*[\s.,!?;:]*$/u;
const ask=/\b(?:fontes?|citacoes?|citations?|doi|referencias?|bibliografia|literatura|artigos?|papers?|estudos?|pesquis[ae]|investig[ae]|fuentes?|sources?|search|find studies|research papers?)\b/u;
const action=/\b(?:busc[ae]|pesquis[ae]|procur[ae]|investig[ae]|encontr[ae]|traga|mostr[ae]|envi[ae]|pass[ae]|quais|qual|quero|preciso|cite|tem|me de|da|find|search|show|suggest|give|send|list|mu[eé]strame|dame|necesito|quiero|buscar|sugira)\b/u;
const academicRequest=/(?:\b(?:fac[ao]|faz|mont[ae]|cri[ae]|elabor[ae]|escrev[ae]|redij[ae]|desenvolv[ae]|elaborar|escrever|redacta|write|draft|desarrol[la]+)\b.{0,55}\b(?:monografia|trabalho|artigo|rascunho|paper|report|tesis|informe|monograph)\b|\bmonografia completa\b)/u;
const genericTitle=/^(?:nova? (?:monografia|trabalho)|trabalho academico|sem titulo|monografia|documento|untitled)$/u;
export function boundedKeywords(s){
 if(typeof s!=='string'||s.length>300||privateText.test(fold(s)))return '';
 const q=s.normalize('NFC').replace(/[^\p{L}\p{M}\p{N}\s-]/gu,' ').replace(/\s+/g,' ').trim().slice(0,105).trim();
 if(q.length<6||academicWords(q).length===0)return '';
 return q.split(/\s+/u).slice(0,12).join(' ');
}
export function planResearch(body,input,complete=false){
 const last=String(input?.turns?.at(-1)?.text||'').trim(), line=fold(last);
 const explicit=ask.test(line)&&(action.test(line)||/^(?:fontes?|referencias?|artigos?|papers?|sources?|fuentes?)\s+(?:sobre|de|para|about|for)\b/u.test(line))&&!filler.test(line);
 const draftRequest=academicRequest.test(line)&&!filler.test(line);
 const enabled=body?.researchEnabled!==false&&(body?.researchEnabled===true||typeof body?.researchQuery==='string'||typeof body?.researchTopic==='string');
 if(!enabled||filler.test(line)||(!explicit&&!draftRequest))return {topic:'',explicit:false};
 const override=boundedKeywords(body.researchTopic||'');
 const title=String(input?.project?.title||'').trim();
 const scopedTitle=!genericTitle.test(fold(title))?boundedKeywords(title):'';
 // Never forward a conversation turn. At most forward its isolated, explicitly named topic after a connector word.
 const named=last.match(/(?:\bsobre\b|\bacerca de\b|\bregarding\b|\babout\b|\btema\s*:|\b(?:fontes|referências|artigos|fuentes)\s+(?:de|do|da|para)\b)\s*([^.!?;\n]{5,140})[.!?;]?$/iu)?.[1]||'';
 const namedTopic=boundedKeywords(named);
 const topic=override||namedTopic||scopedTitle;
 return {topic,explicit,draftRequest,complete};
}
const badCollection=/\b(?:conference abstracts|abstracts of the|abstract book|meeting program|annual meeting abstracts|program and abstracts|collection of abstracts|congreso resumenes|anais do congresso|sumario do congresso|author index|editorial board|volume contents)\b/u;
const similar=(a,b)=>a===b||(a.length>=6&&b.length>=6&&a.slice(0,6)===b.slice(0,6));
export function relevantWorks(topic,records,limit=6){
 const required=academicWords(topic);
 if(!required.length||!Array.isArray(records))return [];
 const scores=[];
 for(const x of records){
  const cleanTitle=fold(x?.title);
  if(!cleanTitle||badCollection.test(cleanTitle))continue;
  const title=academicWords(cleanTitle);
  const matches=required.filter(k=>title.some(t=>similar(t,k)));
  const minimum=required.length<=2?required.length:Math.max(2,Math.ceil(required.length*.45));
  if(matches.length<minimum)continue;
  scores.push({record:x,score:matches.length*3+(x.abstract?1:0)});
 }
 return scores.sort((a,b)=>b.score-a.score).slice(0,limit).map(x=>x.record);
}
export const stripChatCitations=s=>typeof s==='string'?s.replace(/\s*\[(?:S\d+|fonte a verificar)\]/gi,'').replace(/[ \t]+([.,;!?])/g,'$1').trim():'';
