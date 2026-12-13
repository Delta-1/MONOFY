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
  // Rebuild a strictly local, inert subset of the real page; no remote image requests or interactive content.
  function formattedPage(raw){
    if(typeof raw!=='string'||!raw.trim())return null;
    const parsed=document.createElement('template');
    parsed.innerHTML=raw.slice(0,1650000);
    const body=el('span','mc-doc-real');
    const keep=new Set(['P','DIV','SPAN','STRONG','B','EM','I','U','S','SUB','SUP','H1','H2','H3','H4','UL','OL','LI','BLOCKQUOTE','TABLE','THEAD','TBODY','TR','TH','TD','CAPTION','BR','FIGURE','FIGCAPTION']);
    const skip=new Set(['SCRIPT','STYLE','IFRAME','OBJECT','VIDEO','AUDIO','SVG','MATH','FORM','INPUT','BUTTON','LINK','META','NOSCRIPT','TEMPLATE']);
    let count=0,chars=550,pictures=0;
    function copy(source,target,depth){
      if(depth>10||++count>90)return;
      if(source.nodeType===3){
        const value=(source.textContent||'').slice(0,chars);if(value){chars-=value.length;target.append(document.createTextNode(value));}return;
      }
      if(source.nodeType!==1||skip.has(source.tagName))return;
      if(source.tagName==='IMG'){
        if(pictures>=2)return;
        const img=image(source.getAttribute('src'),'mc-doc-real-image');
        if(img){pictures++;target.append(img);}return;
      }
      const safe=keep.has(source.tagName)?document.createElement(source.tagName.toLowerCase()):target;
      if(safe!==target){
        const orig=source.style;
        if(/^(left|center|right|justify)$/.test(orig.textAlign))safe.style.textAlign=orig.textAlign;
        if(/^(bold|[5-9]00)$/.test(orig.fontWeight))safe.style.fontWeight='bold';
        if(/^(italic|oblique)$/.test(orig.fontStyle))safe.style.fontStyle=orig.fontStyle;
        if(/^(underline|line-through)$/.test(orig.textDecorationLine))safe.style.textDecorationLine=orig.textDecorationLine;
        const color=validColor(orig.color)||(/^[\s\d(),.]+$/.test(orig.color.replace(/^rgba?/,'').trim())?orig.color:'');
        if(color)safe.style.color=color;
        target.append(safe);
      }
      for(const child of source.childNodes){if(count>=90)break;copy(child,safe,depth+1);}
    }
    for(const child of parsed.content.childNodes){if(count>=90)break;copy(child,body,0);}
    return body.textContent.trim()||pictures?body:null;
  }
  function docPreview(d){
    const fields=d.cover||{}, logo=image(d.logo,'mc-doc-logo');
    const official=[fields.uni,fields.fac,fields.car].map(s=>t(s,140)).filter(Boolean);
    const authors=[fields.stu,fields.prof,fields.city,fields.year].map(s=>t(s,110)).filter(Boolean);
    const meaningful=d.sections?.find?.(s=>/<img\b[^>]*\bsrc\s*=\s*["']data:image\/(?:png|jpe?g|webp);base64,/i.test(s?.content?.slice?.(0,1650000)||'')||plain(s?.content,60));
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
      if(meaningful){
        sheet.append(el('span','mc-doc-section',t(meaningful.title,90)));
        const body=formattedPage(meaningful.content);if(body)sheet.append(body);
      }
    }
    return sheet;
  }
  function projectCard(d,onTap,onHold,selected,selecting){
    const b=el('button','mc-project');b.type='button';b.setAttribute('aria-label','Abrir '+title(d));
    b.onclick=()=>onTap(d.id);
    if(selecting){b.setAttribute('aria-pressed',String(selected));b.classList.toggle('mc-selected',selected);}
    if(onHold){
      let point,timer,held=false;
      const stop=()=>{clearTimeout(timer);point=null;};
      b.onpointerdown=e=>{if(!e.isPrimary||e.button!==0)return;held=false;point=[e.clientX,e.clientY];timer=setTimeout(()=>{held=true;onHold(d.id);},500);};
      b.onpointermove=e=>{if(point&&Math.hypot(e.clientX-point[0],e.clientY-point[1])>12)stop();};
      b.onpointerup=b.onpointercancel=b.onpointerleave=stop;
      b.oncontextmenu=e=>{e.preventDefault();stop();if(!held)onHold(d.id);};
      b.onclick=()=>{if(!held)onTap(d.id);held=false;};
    }
    const frame=el('span','mc-project-frame');frame.setAttribute('aria-hidden','true');
    const sample=category(d)==='slides'?slidePreview(d):docPreview(d);
    frame.append(sample||el('span','mc-project-blank','Prévia indisponível'));
    const meta=el('span','mc-project-meta');
    meta.append(el('strong','',title(d)),el('small','',[t(d.projectType,85)||(category(d)==='slides'?'Apresentação':'Documento'),t(d.date,30)].filter(Boolean).join(' · ')));
    b.append(frame,meta);return b;
  }
  function launch(kind){window.monofyManualModels?.(kind);}
  const root=document.getElementById('hub-screen');if(!root)return;
  let active=null,filter='all',view='home',renderView=null;
  const currentView=()=>['projetos','aulas','comunidade'].includes(location.hash.slice(1))?location.hash.slice(1):'home';
  window.monofyCatalogGo=(page)=>{
    const hash=page==='home'?'':'#'+page;
    if(location.hash!==hash)history.pushState(null,'',location.pathname+location.search+hash);
    view=page;renderView?.(true);
  };
  window.addEventListener('popstate',()=>{view=currentView();renderView?.(true);});
  const listed=()=>Array.isArray(state.history)?state.history.filter(d=>d&&typeof d.id==='string'):[];
  const trashKey='monofy.projects.removed.v1';
  const removed=()=>{try{const x=JSON.parse(localStorage.getItem(trashKey)||'[]');return Array.isArray(x)?x:[];}catch{return [];}};
  window.monofyWasRemoved=id=>removed().includes(id);
  window.monofyRemoveLocalProjects=ids=>{
    monofyFlushPending();
    const wanted=new Set(ids),docs=listed().filter(d=>wanted.has(d.id));
    if(!docs.length)return 0;
    const previously=localStorage.getItem(trashKey);
    const history=state.history.filter(d=>!wanted.has(d.id));
    localStorage.setItem(trashKey,JSON.stringify([...new Set([...removed(),...docs.map(d=>d.id)])]));
    try{localStorage.setItem('monografia_history',JSON.stringify(history));}
    catch(e){if(previously===null)localStorage.removeItem(trashKey);else localStorage.setItem(trashKey,previously);throw e;}
    state.history=history;
    if(wanted.has(window.monofyUiContextKey?.())){
      monofyChangeHistoryId(null);state.generatedSections=[];state.references=[];state.lastFocusedSectionId=null;state.lastFocusedPageKey=null;
      try{restoreSlideBundle(null);renderSections();}catch{}
    }
    for(const d of docs)window.monofyDeleteResearchNotes?.(d.id);
    try{renderHistory();}catch{}
    return docs.length;
  };
  const book='<path d="M3 5h6l3 2 3-2h6v13h-6l-3 2-3-2H3zM12 7v13"/>';
  const people='<circle cx="9" cy="8" r="3"/><path d="M3 20v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3M17 5a3 3 0 0 1 0 6m4 9v-3a4 4 0 0 0-3-4"/>';
  function navIcon(path){
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');
    svg.setAttribute('aria-hidden','true');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');
    svg.setAttribute('stroke-width','1.7');svg.setAttribute('stroke-linejoin','round');svg.setAttribute('stroke-linecap','round');svg.innerHTML=path;return svg;
  }
  const ping=()=>{
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    try{navigator.vibrate?.(18);}catch{}
  };
  function shareFiles(docs){
    return docs.map(d=>{
      const {driveId,academicSetup,...project}=d;
      const name=title(d).replace(/[^\p{L}\p{N} ._-]/gu,'_').slice(0,80)||'projeto';
      return new File([JSON.stringify({app:'monofy',kind:'project',version:1,project},null,2)],name+'.monofy.json',{type:'application/json'});
    });
  }
  function download(file){
    const a=el('a');a.href=URL.createObjectURL(file);a.download=file.name;document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),1500);
  }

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
        b.onclick=()=>chosen==='blank'?window.monofyManualModels?.('Monografia'):window.monofyPaste?.();panel.append(b);
      }
    }
    tabs.append(...buttons(tools,id=>{chosen=id;drawTools();}));start.append(tabs,panel);drawTools();
    projects.before(start);
    const filters=el('div','mc-tabs mc-filters');filters.setAttribute('role','group');filters.setAttribute('aria-label','Filtrar projetos');
    const kinds=[['all','Todos'],['doc','Documentos'],['slides','Apresentações']];
    const head=el('div','mc-library-actions');const toolsBar=el('div','mc-selection-bar');
    const message=el('p','mc-library-status');message.setAttribute('role','status');
    const mini=el('div','mc-home-recent-action');mini.append(...buttons([['projects','Ver todos os projetos']],()=>window.monofyCatalogGo('projetos')));
    grid.before(head,filters);grid.after(mini,toolsBar,message);grid.classList.add('mc-catalog');
    const resource=el('section','mc-resource-view');resource.hidden=true;projects.after(resource);
    const nav=root.querySelector('.mu-nav>div');
    const base=nav?[...nav.children]:[];
    if(base.length>=3){
      const [home,create,projectsBtn]=base;
      home.onclick=()=>window.monofyCatalogGo('home');home.dataset.catalogPage='home';
      projectsBtn.onclick=()=>window.monofyCatalogGo('projetos');projectsBtn.dataset.catalogPage='projetos';
      for(const [page,label,icon] of [['aulas','Aulas',book],['comunidade','Comunidade',people]]){
        const btn=el('button');btn.type='button';btn.dataset.catalogPage=page;btn.append(navIcon(icon),el('span','',label));
        btn.onclick=()=>window.monofyCatalogGo(page);
        if(page==='aulas')create.before(btn);else nav.append(btn);
      }
      nav.classList.add('mc-expanded-nav');
    }
    let selecting=false,selected=new Set(),busy=false,currentResource='';
    const visible=()=>listed().filter(d=>filter==='all'||category(d)===filter);
    const toggle=id=>{if(busy)return;selecting=true;selected.has(id)?selected.delete(id):selected.add(id);drawProjects(id);};
    const renderBtn=(label,action,cls)=>{const b=el('button',cls,label);b.type='button';b.onclick=action;return b;};
    const updateStatus=text=>{message.textContent=text;};
    const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
    async function deleteFlow(){
      const ids=[...selected];if(busy||!ids.length)return;
      const d=el('dialog','mc-delete-dialog');d.setAttribute('aria-label','Excluir projetos');
      const icon=el('span','mc-bin');icon.setAttribute('aria-hidden','true');
      icon.innerHTML='<svg viewBox="0 0 72 72" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><g class="mc-lid"><path d="M17 22h38M29 22v-6h14v6"/></g><path d="m22 22 3 32q0 4 4 4h14q4 0 4-4l3-32"/><g class="mc-scraps"><path d="m31 38 4 3m5-9 4 4m-12 13 5 2"/></g></svg>';
      const title=el('h2','','Excluir '+ids.length+(ids.length===1?' projeto?':' projetos?'));
      const status=el('p','','Isso remove os projetos deste navegador. Cópias exportadas ou salvas no Drive não serão alteradas.');status.setAttribute('role','status');
      const actions=el('div','mc-delete-actions');
      const cancel=renderBtn('Cancelar',()=>d.close());
      const approve=renderBtn('Excluir',async()=>{
        busy=true;approve.disabled=true;cancel.hidden=true;
        title.textContent='Apagando projetos…';status.textContent='Removendo deste navegador';icon.classList.add('mc-bin-running');
        const bar=el('progress','mc-delete-progress');bar.setAttribute('aria-label','Exclusão em andamento');status.after(bar);
        const start=performance.now();
        try{
          await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
          const n=window.monofyRemoveLocalProjects(ids);
          if(!n)throw Error('No projects removed');
          if(!matchMedia('(prefers-reduced-motion: reduce)').matches)await wait(Math.max(0,640-(performance.now()-start)));
          selected.clear();selecting=false;bar.remove();icon.className='mc-success-mark';icon.textContent='✓';
          title.textContent='Tudo certo!';status.textContent=n===1?'Seu projeto foi apagado.':n+' projetos foram apagados.';
          actions.replaceChildren(renderBtn('OK',()=>d.close(),'mc-primary'));ping();drawProjects();
        }catch(error){console.error(error);bar.remove();icon.className='mc-bin';title.textContent='Não consegui apagar';status.textContent='Confira o armazenamento do navegador e tente novamente.';actions.replaceChildren(renderBtn('Fechar',()=>d.close()));}
        finally{busy=false;}
      },'mc-danger');
      actions.append(cancel,approve);d.append(icon,title,status,actions);document.body.append(d);
      d.addEventListener('cancel',e=>{if(busy)e.preventDefault();});d.addEventListener('close',()=>{d.remove();head.querySelector('button')?.focus();},{once:true});
      d.showModal();cancel.focus();
    }
    async function share(){
      const docs=listed().filter(d=>selected.has(d.id));if(!docs.length)return;
      try{
        monofyFlushPending();const files=shareFiles(listed().filter(d=>selected.has(d.id)));
        if(navigator.canShare?.({files})){await navigator.share({files,title:'Projetos Monofy'});updateStatus('Cópias enviadas ao compartilhamento do aparelho.');}
        else{for(const file of files)download(file);updateStatus('Cópias .monofy.json baixadas para compartilhar.');}
      }catch(e){if(e.name!=='AbortError')updateStatus('Não foi possível compartilhar estes projetos.');}
    }
    function drawProjects(focusId){
      for(const [i,b] of [...filters.children].entries())b.setAttribute('aria-pressed',String(kinds[i][0]===filter));
      const docs=view==='home'?listed().slice(0,4):visible();
      const isLibrary=view==='projetos';
      grid.replaceChildren(...docs.map(d=>{
        const card=projectCard(d,id=>selecting&&isLibrary?toggle(id):window.hubOpenProject?.(id),isLibrary?id=>{if(!selecting||!selected.has(id)){ping();toggle(id);}}:null,selected.has(d.id),selecting&&isLibrary);
        card.dataset.projectId=d.id;return card;
      }));
      if(!docs.length)grid.append(el('p','mu-empty',listed().length?'Nenhum projeto nesta categoria.':'Seus trabalhos vão aparecer aqui.'));
      head.replaceChildren();toolsBar.replaceChildren();head.hidden=!isLibrary||!listed().length;toolsBar.hidden=!isLibrary||!selecting;
      if(isLibrary&&listed().length){
        const all=docs.length>0&&docs.every(d=>selected.has(d.id));
        head.append(selecting?renderBtn('Cancelar seleção',()=>{selecting=false;selected.clear();drawProjects();})
          :renderBtn('Selecionar projetos',()=>{selecting=true;drawProjects();}),el('span','',selecting?selected.size+' selecionado(s)':''));
        if(selecting){
          const selectAll=renderBtn(all?'Limpar seleção':'Selecionar todos',()=>{for(const d of docs)all?selected.delete(d.id):selected.add(d.id);drawProjects();});selectAll.disabled=!docs.length;
          const send=renderBtn('Compartilhar',share),del=renderBtn('Excluir',deleteFlow,'mc-danger');
          send.disabled=del.disabled=!selected.size||busy;del.prepend(navIcon('<path d="M4 7h16m-14 0 1 13h10l1-13M9 7V4h6v3"/>'));toolsBar.append(selectAll,send,del);
        }
      }
      if(focusId)[...grid.children].find(b=>b.dataset.projectId===focusId)?.focus({preventScroll:true});
    }
    filters.append(...buttons(kinds,id=>{filter=id;drawProjects();}));
    const fallback=root.querySelector('.mu-manual');if(fallback)fallback.hidden=true;
    const heading=projects.querySelector('h2');
    renderView=(focus=false)=>{
      const isHome=view==='home',isLibrary=view==='projetos';
      if(!isLibrary){selecting=false;selected.clear();}
      root.querySelector('.mu-hero').hidden=!isHome;start.hidden=!isHome;
      projects.hidden=!isHome&&!isLibrary;resource.hidden=isHome||isLibrary;
      if(heading)heading.textContent='Seus projetos';
      filters.hidden=!isLibrary;mini.hidden=!isHome||!listed().length;
      if(!resource.hidden&&currentResource!==view){
        if(window.MonofyResourcePages){window.MonofyResourcePages.mount(resource,view);currentResource=view;}
      }
      if(resource.hidden){if(currentResource)resource.replaceChildren();currentResource='';}
      for(const btn of nav?.querySelectorAll('button[data-catalog-page]')||[]){
        if(btn.dataset.catalogPage===view)btn.setAttribute('aria-current','page');else btn.removeAttribute('aria-current');
      }
      root.dataset.catalogPage=view;updateStatus('');drawProjects();
      if(focus){root.scrollTo({top:0,behavior:'instant'});const h=isLibrary?heading:resource.hidden?root.querySelector('.mu-hero h1'):resource.querySelector('h1,h2');if(h){h.tabIndex=-1;h.focus({preventScroll:true});}}
    };
    view=currentView();renderView();
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>renderView?.(),{once:true});
  }
  function update(){const grid=root.querySelector('.mu-project-grid');if(grid&&grid!==active)mount(grid);}
  new MutationObserver(update).observe(root,{subtree:true,childList:true});update();
})();
