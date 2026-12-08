(() => {
  'use strict';
  const text=(value,max)=>typeof value==='string'?value.trim().slice(0,max):'';
  const locale={
    'pt-BR':['Fontes desta resposta','Resumo consultado','Registro bibliográfico','Ver mais fontes'],
    es:['Fuentes de esta respuesta','Resumen consultado','Registro bibliográfico','Ver más fuentes'],
    en:['Sources for this reply','Abstract consulted','Bibliographic record','See more sources'],
    ja:['この回答の出典','要旨を参照','書誌情報','さらに出典を見る']
  };
  const tr=i=>(locale[window.monofyUiLanguage]||locale['pt-BR'])[i];
  const el=(tag,cls,content)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(content)n.textContent=content;return n;};
  function cleanReply(str){
    const lines=text(str,6500).split(/\r?\n/), out=[];let fence=null;
    for(const line of lines){
      const mark=line.match(/^\s*(\x60{3,}|~{3,})/);
      if(mark){
        if(!fence)fence=mark[1];
        else if(mark[1][0]===fence[0]&&mark[1].length>=fence.length&&line.trim()===mark[1])fence=null;
        out.push(line);continue;
      }
      if(!fence&&/^Fontes localizadas \(revise a pertinência\):\s*$/i.test(line.trim()))break;
      out.push(fence?line:line.replace(/[ \t]*\[(?:S\d+)(?:[\s,;]+S\d+)*\]/gi,''));
    }
    return out.join('\n').trim();
  }
  function paragraphs(value){
    const grouped=[];let current=[],fence=null;
    const flush=()=>{if(current.length){const block=current.join('\n').trim();if(block)grouped.push(block);current=[];}};
    for(const line of cleanReply(value).split('\n')){
      const mark=line.match(/^\s*(\x60{3,}|~{3,})/);
      if(mark){if(!fence)fence=mark[1];else if(mark[1][0]===fence[0]&&mark[1].length>=fence.length&&line.trim()===mark[1])fence=null;}
      if(!line.trim()&&!fence)flush();else current.push(line);
    }
    flush();return grouped;
  }
  function split(turn){
    const structured=Array.isArray(turn?.parts)?turn.parts.slice(0,5).filter(p=>typeof p==='string'&&p.trim()):[];
    const parts=(structured.length?structured:[turn?.text]).flatMap(paragraphs);
    return parts.length>5?[...parts.slice(0,4),parts.slice(4).join('\n\n')]:parts;
  }
  const hosts=new Set(['doi.org','pubmed.ncbi.nlm.nih.gov','europepmc.org','www.ebi.ac.uk']);
  function safeURL(raw){
    try{const u=new URL(raw);if(u.protocol==='https:'&&!u.port&&!u.username&&!u.password&&hosts.has(u.hostname)&&u.pathname.length>1)return u.href;}catch{}
    return '';
  }
  function cleanSources(value){
    const out=[],seen=new Set();if(!Array.isArray(value))return out;
    for(const raw of value.slice(0,12)){
      const url=safeURL(raw?.url),title=text(raw?.title,260);
      if(!url||!title||seen.has(url))continue;
      seen.add(url);
      out.push({url,title,authors:text(raw.authors,240),year:text(String(raw.year??''),8),journal:text(raw.journal,120),database:text(raw.database,60),hasAbstract:raw.hasAbstract===true});
    }
    return out.slice(0,8);
  }
  function bubbles(turn,play){
    if(turn.role!=='assistant')return [el('p','muc-message',turn.text)];
    return split(turn).map((value,i)=>{
      const b=el('p','muc-message muc-human-bubble'+(play?' muc-human-reveal':''),value);
      if(play)b.style.setProperty('--muc-reveal',(i*315)+'ms');return b;
    });
  }
  function cards(turn,play){
    if(turn.role!=='assistant')return null;
    const sources=cleanSources(turn.sourceCards);if(!sources.length)return null;
    const panel=el('aside','muc-source-cards'+(play?' muc-human-reveal':''));
    panel.setAttribute('aria-label',tr(0));
    if(play)panel.style.setProperty('--muc-reveal',(Math.max(0,split(turn).length-1)*315+140)+'ms');
    panel.append(el('h4','muc-sources-heading',tr(0)));
    function card(source){
      const a=el('a','muc-source-card');a.href=source.url;a.target='_blank';a.rel='noopener noreferrer';
      a.append(el('strong','',source.title));
      const secondary=[source.authors,source.year,source.journal].filter(Boolean).join(' · ');
      if(secondary)a.append(el('span','muc-source-meta',secondary));
      a.append(el('span','muc-source-kind',[source.database,tr(source.hasAbstract?1:2)].filter(Boolean).join(' · ')));
      return a;
    }
    panel.append(...sources.slice(0,3).map(card));
    if(sources.length>3){const more=el('details','muc-source-more');more.append(el('summary','',tr(3)),...sources.slice(3).map(card));panel.append(more);}
    return panel;
  }
  window.monofyHumanReply=Object.freeze({bubbles,cards,cleanReply,cleanSources,split});
})();
