(() => {
  'use strict';
  const models=[
    ['Monografia','Monografia','monografia'],['Trabalho acadêmico','Trabalho','trabalho'],
    ['Informe ou relatório','Relatório','relatorio'],['Apresentação em slides','Slides','slides'],
    ['Resumo','Resumo','resumo'],['Questionário ou prova','Questionário','questionario']
  ];
  const t=(value,max=180)=>typeof value==='string'?value.trim().slice(0,max):'';
  const el=(tag,cl,txt)=>{const n=document.createElement(tag);if(cl)n.className=cl;if(txt)n.textContent=txt;return n;};
  const buttons=(items,pick)=>items.map(([id,label])=>{const b=el('button','',label);b.type='button';b.onclick=()=>pick(id);return b;});
  const palette={
    azul:['#eef2f9','#16215c','#0f2a6b','#0f172a'],verde:['#eefcf4','#064e3b','#065f46','#0f172a'],
    bordo:['#fdf2f2','#5c1414','#7f1d1d','#1f1f1f'],escuro:['#111827','#e2e8f0','#000','#f1f5f9']
  };
  const image=(raw,cl)=>{const s=t(raw,2700000);if(!/^data:image\/(?:png|jpe?g|webp);base64,[a-z\d+/=\s]+$/i.test(s))return null;const img=el('img',cl);img.alt='';img.decoding='async';img.loading='lazy';img.src=s;return img;};
  const plain=(snippet,max=900)=>t(snippet,5000).replace(/<\s*(?:br|\/p|\/li)\b[^>]*>/gi,'\n').replace(/<[^>]+>/g,'').replace(/&nbsp;|&#160;/gi,' ').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").trim().slice(0,max);
  const category=d=>d.projectType==='Apresentação em slides'||(!d.projectType&&!(d.sections?.length)&&d.slides?.length)?'slides':'doc';
  const title=d=>t(d.title)||'Sem título';
  const validColor=s=>typeof s==='string'&&/^#[\da-f]{3,8}$/i.test(s)?s:'';
  function slidePreview(d){
    const s=Array.isArray(d.slides)?(d.slides.find(x=>x&&/[^ ]/.test(t(x.heading)+t(x.body)+t(x.image)))||d.slides[0]):null;
    if(!s)return null;
    const [bg,accent,bar,ink]=palette[d.slideTheme]||palette.azul, cover=s.type==='cover';
    const item=el('span','mc-slide');
    item.style.setProperty('--mc-slide-bg',validColor(s.bgColor)||bg);item.style.setProperty('--mc-slide-ink',ink);
    item.style.setProperty('--mc-slide-accent',accent);item.style.setProperty('--mc-slide-bar',bar);
    const offset=(n,f)=>typeof n==='number'&&Number.isFinite(n)?Math.min(94,Math.max(0,n)):f;
    function put(widget,key,x,y,w){
      const pos=s.pos?.[key];widget.style.left=offset(pos?.x,x)+'%';widget.style.top=offset(pos?.y,y)+'%';widget.style.width=w+'%';item.append(widget);
    }
    put(el('strong',cover?'mc-slide-title mc-slide-center':'mc-slide-title',t(s.heading,115)||title(d)),'heading',cover?10:7,cover?40:8,cover?80:86);
    if(cover){
      put(el('span','mc-slide-byline',t(s.students,80)),'students',6,80,42);
      put(el('span','mc-slide-byline',t(s.professor,80)),'professor',52,80,42);
      const logo=image(d.slideLogoTopBase64,'mc-slide-picture');if(logo)put(logo,'logoTop',38,8,24);
    }else{
      put(el('span','mc-slide-text',t(s.body,290)),'body',7,23,s.image?50:85);
      const pic=image(s.image,'mc-slide-picture');if(pic)put(pic,'image',62,20,30);
      const strip=el('span','mc-slide-strip');const logo=image(d.slideLogoBase64,'mc-slide-logo');if(logo)strip.append(logo);item.append(strip);
    }
    return item;
  }
  function docPreview(d){
    const fields=d.cover||{}, logo=image(d.logo,'mc-doc-logo');
    const official=[fields.uni,fields.fac,fields.car].map(s=>t(s,140)).filter(Boolean);
    const authors=[fields.stu,fields.prof,fields.city,fields.year].map(s=>t(s,110)).filter(Boolean);
    const meaningful=d.sections?.find?.(s=>plain(s?.content,60));
    if(!(title(d)!=='Sem título'||official.length||authors.length||logo||meaningful))return null;
    const sheet=el('span','mc-doc');
    if(official.length||authors.length||logo){
      sheet.classList.add('mc-doc-cover');
      const inst=el('span','mc-doc-inst');for(const line of official)inst.append(el('span','',line));
      if(official.length)sheet.append(inst);
      if(logo)sheet.append(logo);
      if(d.projectType)sheet.append(el('span','mc-doc-kind',t(d.projectType,80).toUpperCase()));
      sheet.append(el('strong','mc-doc-title',title(d)));
      for(const line of authors.slice(0,3))sheet.append(el('span','mc-doc-person',line));
    }else{
      sheet.append(el('strong','mc-doc-title',title(d)));
      if(meaningful){sheet.append(el('span','mc-doc-section',t(meaningful.title,90)));for(const p of plain(meaningful.content).split(/\n+/).filter(Boolean).slice(0,3))sheet.append(el('span','mc-doc-copy',p));}
    }
    return sheet;
  }
  function projectCard(d){
    const b=el('button','mc-project');b.type='button';b.setAttribute('aria-label','Abrir '+title(d));
    b.onclick=()=>window.hubOpenProject?.(d.id);
    const frame=el('span','mc-project-frame');frame.setAttribute('aria-hidden','true');
    const sample=category(d)==='slides'?slidePreview(d):docPreview(d);
    frame.append(sample||el('span','mc-project-blank','Prévia indisponível'));
    const meta=el('span','mc-project-meta');
    meta.append(el('strong','',title(d)),el('small','',[t(d.projectType,85)||(category(d)==='slides'?'Apresentação':'Documento'),t(d.date,30)].filter(Boolean).join(' · ')));
    b.append(frame,meta);return b;
  }
  function launch(kind){
    const target=document.getElementById('mw-type');
    if(!target||target.closest('dialog')?.open)return;
    window.monofyNovoTrabalho?.();
    if(!target.closest('dialog')?.open)return;
    if(Array.from(target.options).some(o=>o.value===kind)){
      target.value=kind;target.dispatchEvent(new Event('change',{bubbles:true}));
    }
    const topic=document.getElementById('mw-topic');if(topic?.getClientRects().length)topic.focus();
  }
  const root=document.getElementById('hub-screen');if(!root)return;
  let active=null,filter='all';
  function mount(grid){
    if(active===grid)return;active=grid;
    const projects=root.querySelector('.mu-projects');if(!projects)return;
    const start=el('section','mc-start');start.setAttribute('aria-label','Comece um projeto');
    start.append(el('h2','','Comece por um modelo'));
    const tabs=el('div','mc-tabs');tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Ferramentas do projeto');
    const panel=el('div','mc-start-panel');
    let chosen='model';
    const tools=[['model','Modelos'],['blank','Em branco'],['paste','Colar texto']];
    function drawTools(){
      for(const [i,b] of [...tabs.children].entries())b.setAttribute('aria-pressed',String(tools[i][0]===chosen));
      panel.replaceChildren();
      if(chosen==='model'){
        const highlights=el('div','mc-highlights');
        for(const [kind,label,art] of models){
          const b=el('button','mc-template');b.type='button';b.setAttribute('aria-label','Criar '+kind);
          const sym=el('img','mc-template-mark');sym.src='monofy-models/'+art+'.webp';sym.alt='';sym.width=256;sym.height=256;sym.decoding='async';
          b.append(sym,el('span','',label));b.onclick=()=>launch(kind);highlights.append(b);
        }panel.append(highlights);
      }else{
        const b=el('button','mc-manual-action',chosen==='blank'?'Abrir editor em branco':'Colar texto no Monofy');b.type='button';
        b.onclick=()=>chosen==='blank'?window.hubNewProject?.():window.monofyPaste?.();panel.append(b);
      }
    }
    tabs.append(...buttons(tools,id=>{chosen=id;drawTools();}));start.append(tabs,panel);drawTools();
    projects.before(start);
    const filters=el('div','mc-tabs mc-filters');filters.setAttribute('role','group');filters.setAttribute('aria-label','Filtrar projetos');
    const kinds=[['all','Todos'],['doc','Documentos'],['slides','Apresentações']];
    function drawProjects(){
      for(const [i,b] of [...filters.children].entries())b.setAttribute('aria-pressed',String(kinds[i][0]===filter));
      let docs=[];try{if(Array.isArray(state.history))docs=state.history;}catch{}
      const selected=docs.filter(d=>d&&typeof d.id==='string'&&(filter==='all'||category(d)===filter));
      grid.replaceChildren(...selected.map(projectCard));
      if(!selected.length)grid.append(el('p','mu-empty',docs.length?'Nenhum projeto nesta categoria.':'Seus trabalhos vão aparecer aqui.'));
    }
    filters.append(...buttons(kinds,id=>{filter=id;drawProjects();}));grid.before(filters);grid.classList.add('mc-catalog');
    drawProjects();
    const fallback=root.querySelector('.mu-manual');if(fallback)fallback.hidden=true;
  }
  function update(){const grid=root.querySelector('.mu-project-grid');if(grid&&grid!==active)mount(grid);}
  new MutationObserver(update).observe(root,{subtree:true,childList:true});update();
})();
