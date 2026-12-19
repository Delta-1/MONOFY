const headingPattern=/^(resumo|resumen|abstract|introdu[cç][aã]o|introducci[oó]n|introduction|objetivo[s]?(?: gerais?| espec[ií]ficos?)?|objectives?|justificativa|justificaci[oó]n|referencial te[oó]rico|marco te[oó]rico|revis[aã]o da literatura|metodologia|metodolog[ií]a|methods?|materiais e m[eé]todos|materiales y m[eé]todos|resultados?|results?|discuss[aã]o|discusi[oó]n|discussion|conclus[aã]o|conclusiones?|conclusions?|considera[cç][oõ]es finais|recomenda[cç][oõ]es|recomendaciones|refer[eê]ncias(?: bibliogr[aá]ficas)?|referencias(?: bibliogr[aá]ficas)?|references|bibliograf[ií]a|bibliography|ap[eê]ndices?|anexos?|appendix)$/iu;
export const escapeHtml=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const headingLabel=value=>String(value).replace(/^#{1,6}\s+/,'').replace(/^\d+(?:\.\d+)*[.)]?\s+/,'').replace(/:$/,'').trim();
export function materialSections(text,{justify=true,hints=[],id=()=>crypto.randomUUID()}={}){
 const parts=[];
 const key=s=>s.normalize('NFC').replace(/\s+/g,' ').trim();
 const lines=text.replace(/\r\n?/g,'\n').split('\n');
 const hasExplicitHeading=lines.some(line=>headingPattern.test(headingLabel(line.trim())));
 const anchors=hasExplicitHeading?new Map():new Map(hints.map(h=>[key(h.anchor),h.heading]));
 let current={heading:'Texto do trabalho',lines:[]};
 const push=()=>{if(current.lines.length)parts.push(current);};
 for(const line of lines){
  const content=line.trim();if(!content)continue;
  const title=headingLabel(content);
  if(title.length<85&&headingPattern.test(title)&&parts.length<34){
   if(current.lines.length)push();
   else if(current.heading!=='Texto do trabalho'){current.lines.push(current.heading);current.heading='Texto do trabalho';push();}
   current={heading:content,lines:[]};continue;
  }
  const suggestion=anchors.get(key(content));
  if(suggestion){push();current={heading:suggestion,lines:[]};anchors.delete(key(content));}
  current.lines.push(content);
 }
 if(!current.lines.length&&current.heading!=='Texto do trabalho')current.lines.push(current.heading);
 push();
 return parts.map(({heading,lines})=>({
   id:(/^abstract$/i.test(headingLabel(heading))?'sec-abstract-':/^(?:resumo|resumen)$/i.test(headingLabel(heading))?'sec-resumo-':'sec-apa-')+id(),
   title:escapeHtml(heading),
   content:lines.map(line=>'<p style="text-align:'+(justify?'justify':'left')+'">'+escapeHtml(line)+'</p>').join('')
 }));
}
export function explicitCover(text){
 const lines=text.split(/\r?\n/).slice(0,50);
 const fields={title:/^(?:t[ií]tulo|title)\s*:\s*(.+)$/i,student:/^(?:alun[oa]s?|estudiantes?|participantes?|integrantes?|autores?|authors?)\s*:\s*(.+)$/i,professor:/^(?:professor(?:a)?|profesor(?:a)?|docente|instructor|orientador(?:a)?)\s*:\s*(.+)$/i,university:/^(?:universidade|universidad|university|institui[cç][aã]o|instituci[oó]n)\s*:\s*(.+)$/i,subject:/^(?:disciplina|asignatura|mat[eé]ria|course)\s*:\s*(.+)$/i};
 return Object.fromEntries(Object.entries(fields).map(([key,pattern])=>{
   const found=Array.from(new Set(lines.map(line=>line.trim().match(pattern)?.[1]?.trim()).filter(Boolean)));
   return [key,found.length===1?found[0]:''];
 }));
}


export const documentFormats=Object.freeze([
  {id:'modelo-basico',label:'Modelo normal',detail:'Formatação simples, sem declarar uma norma acadêmica.',justify:false},
  {id:'apa-institucional',label:'APA institucional',detail:'Texto justificado e espaçamento 1,5. Confira a norma da sua faculdade.',justify:true},
  {id:'apa-estudante',label:'APA 7 · estudante',detail:'Texto alinhado à esquerda e espaçamento duplo.',justify:false},
  {id:'abnt',label:'ABNT · genérica',detail:'Modelo do Monofy para trabalhos acadêmicos em A4.',justify:true},
  {id:'apa-upds',label:'UPDS · Domingo Savio',detail:'Modelo institucional com capa e margem esquerda de 3 cm.',justify:true},
  {id:'upds-inv4',label:'UPDS · Trabajo de Investigación',detail:'Modelo institucional de investigação com referências Vancouver.',justify:true},
  {id:'uap',label:'UAP · Amazónica de Pando',detail:'Modelo institucional do Monofy com capa própria.',justify:true},
].map(Object.freeze));
