const tpl={
 'português brasileiro':[
  ['Objetivos','Delimitação do problema','Objetivo geral e objetivos específicos'],
  ['Metodologia','Desenho e critérios de seleção','Procedimento de análise e suas limitações'],
  ['Fundamentação teórica','Definições e conceitos essenciais','Classificações e diferenças relevantes','Contexto e fatores que influenciam o tema','Mecanismos ou relações que explicam o problema'],
  ['Evidências e aplicações','Como o fenômeno é observado ou medido','Comparação entre as abordagens disponíveis','Aplicações e exemplos documentados','Limites das evidências e lacunas de conhecimento'],
  ['Discussão','Interpretação dos achados e contrapontos','Implicações e possíveis próximos passos']
 ],
 español:[
  ['Objetivos','Delimitación del problema','Objetivo general y objetivos específicos'],
  ['Metodología','Diseño y criterios de selección','Procedimiento de análisis y limitaciones'],
  ['Marco teórico','Definiciones y conceptos esenciales','Clasificaciones y diferencias relevantes','Contexto y factores que influyen en el tema','Mecanismos o relaciones que explican el problema'],
  ['Evidencias y aplicaciones','Cómo se observa o mide el fenómeno','Comparación de enfoques disponibles','Aplicaciones y ejemplos documentados','Límites de la evidencia y lagunas de conocimiento'],
  ['Discusión','Interpretación de hallazgos y contrapuntos','Implicaciones y próximos pasos']
 ],
 English:[
  ['Objectives','Scope and research problem','Primary and secondary objectives'],
  ['Methods','Design and selection criteria','Analysis procedure and limitations'],
  ['Theoretical background','Definitions and core concepts','Categories and meaningful distinctions','Context and influencing factors','Explanatory mechanisms or relationships'],
  ['Evidence and applications','How the phenomenon is observed or measured','Comparison of available approaches','Applications and documented examples','Limits of evidence and research gaps'],
  ['Discussion','Interpretation and counterarguments','Implications and next steps']
 ],
 日本語:[
  ['目的','研究課題の範囲','主目的と個別目標'],
  ['方法','研究設計と選定基準','分析手順と限界'],
  ['理論的背景','定義と重要な概念','分類と主な違い','背景と関連要因','現象を説明する仕組みと関係'],
  ['研究の根拠と応用','観察と測定方法','既存アプローチの比較','応用と文献に記載された事例','証拠の限界と未解明の課題'],
  ['考察','結果の解釈と異なる見解','示唆と今後の課題']
 ],
};
const kinds=['objectives','method','theory','discussion'];
const outlineKind=value=>{
 const key=String(value??'').trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu,'');
 return ({objectives:'objectives',objective:'objectives',objetivos:'objectives',method:'method',methods:'method',methodology:'method',metodologia:'method',theory:'theory',teoria:'theory',theoretical:'theory',discussion:'discussion',discussao:'discussion',discusion:'discussion'})[key]||'';
};
const tidy=(s,n)=>typeof s==='string'?s.trim().slice(0,n):'';
export function normalizeOutline(raw){
 const title=tidy(raw?.title,120);
 const chapters=Array.isArray(raw?.chapters)?raw.chapters.slice(0,10).map(c=>{
  const heading=tidy(c?.heading,120);
  return {heading,scope:tidy(c?.scope,2000)||heading,kind:outlineKind(c?.kind),
   topics:Array.isArray(c?.topics)?c.topics.slice(0,6).map(t=>{
    const heading=tidy(typeof t==='string'?t:t?.heading,120);
    return {heading,scope:tidy(t?.scope,1400)||heading};
   }):[]};
 }):[];
 const theory=chapters.filter(c=>c.kind==='theory');
 if(!title||chapters.length>9||kinds.some(kind=>!chapters.some(c=>c.kind===kind))||
   theory.length<2||theory.reduce((total,c)=>total+c.topics.length,0)<8||
   chapters.some(c=>!c.heading||!kinds.includes(c.kind)||!c.topics.length||c.topics.length>5||
    c.topics.some(t=>!t.heading)||new Set(c.topics.map(t=>t.heading.toLowerCase())).size!==c.topics.length)||
   new Set(chapters.map(c=>c.heading.toLowerCase())).size!==chapters.length)return null;
 return {title,chapters,brief:tidy(raw.brief,15000)};
}
export function fallbackOutline(generation,language){
 const topic=tidy(generation.topic||generation.question,120);
 if(!topic)return null;
 const roles=['objectives','method','theory','theory','discussion'];
 const chapters=(tpl[language]||tpl.English).map(([heading,...heads],i)=>({
  heading,kind:roles[i],scope:heading+': '+topic,
  topics:heads.map(h=>({heading:h,scope:h+': '+topic})),
 }));
 return normalizeOutline({title:topic,brief:'Use the selected topic and verified material; do not invent a field study or results.',chapters});
}
