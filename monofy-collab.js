(() => {
  'use strict';
  const labels={
    'pt-BR':['Prévia do trabalho','Prévia em andamento','Rascunho da conversa','Projeto aberto','Seu trabalho aparece aqui','Converse com a Uí para criar a estrutura, revisar um capítulo ou desenvolver o texto.','Abrir no editor','Desenvolver com a Uí','Quero desenvolver meu trabalho junto com você. ','É só uma prévia. O editor continua disponível para revisar e ajustar.','Figuras de apoio'],
    en:['Document preview','Live preview','Draft from the conversation','Open project','Your work appears here','Chat with Uí to outline, revise a section, or develop your text.','Open in editor','Develop with Uí','Help me develop my project. ','This is a preview. Use the editor to review and refine the work.','Supporting figures'],
    es:['Vista previa del trabajo','Vista previa en curso','Borrador de la conversación','Proyecto abierto','Tu trabajo aparecerá aquí','Habla con Uí para crear el esquema, revisar un capítulo o desarrollar el texto.','Abrir en el editor','Desarrollar con Uí','Quiero desarrollar mi trabajo contigo. ','Esta es una vista previa. Puedes revisar y ajustar en el editor.','Figuras de apoyo'],
    ja:['文書プレビュー','作成中のプレビュー','会話から作成した下書き','開いているプロジェクト','ここに文書が表示されます','Uíと話して、構成や本文を作成・修正できます。','エディターで開く','Uíと作成する','一緒に文書を作成したいです。','これはプレビューです。エディターで確認・調整できます。','補助図']
  };
  const t=i=>(labels[window.monofyUiLanguage]||labels['pt-BR'])[i];
  const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=String(text);return n;};
  const instances=new WeakMap();
  window.monofyStartCollabPreview=chat=>instances.get(chat)?.start();
  window.monofyAttachCollabPreview=(chat,api)=>{
    if(instances.has(chat)){instances.get(chat).open(api);return;}
    const panel=el('aside','muc-collab');
    const disclosure=el('details','muc-collab-toggle');
    const summary=el('summary','muc-collab-summary');
    const title=el('strong','',t(0));
    const indicator=el('span','muc-collab-caret','⌄');indicator.setAttribute('aria-hidden','true');
    summary.append(title,indicator);
    const body=el('section','muc-collab-body');
    const status=el('span','muc-collab-label',t(1));
    const paper=el('article','muc-collab-paper');
    const footer=el('div','muc-collab-footer');
    const action=el('button','muc-edit');action.type='button';
    const hint=el('p','',t(9));
    footer.append(action,hint);
    body.append(status,paper,footer);
    disclosure.append(summary,body);
    panel.append(disclosure);chat.append(panel);chat.classList.add('muc-has-collab');
    const mobile=matchMedia('(max-width: 870px)');
    let live=api,observer,frame=0,lastDraft,lastIdentity,lastText,lastLang,lastTitle;
    const modes=new Map();
    let scope=null;
    const applyMode=(open)=>{disclosure.open=open;chat.classList.toggle('muc-preview-open',open);if(open)render(true);};
    function choose(open){
      if(scope!==null){if(modes.size>=24&&!modes.has(scope))modes.delete(modes.keys().next().value);modes.set(scope,open);}
      applyMode(open);
    }
    summary.addEventListener('click',event=>{event.preventDefault();choose(!disclosure.open);});
    function start(){if(scope!==null&&!modes.has(scope))choose(true);}
    const addParagraphs=(parent,value)=>{for(const line of String(value||'').slice(0,36000).split(/\n+/).filter(x=>x.trim()))parent.append(el('p','',line));};
    function render(force=false){
      frame=0;
      if(!chat.open)return;
      const data=live.read()||{}, proj=data.project, draft=data.draft;
      const identity=proj?.id||data.scope, text=proj?.text||'', lang=window.monofyUiLanguage;
      if(!force&&draft===lastDraft&&identity===lastIdentity&&text===lastText&&lang===lastLang&&proj?.title===lastTitle)return;
      lastDraft=draft;lastIdentity=identity;lastText=text;lastLang=lang;lastTitle=proj?.title;
      const oldScroll=paper.scrollTop;
      title.textContent=t(0);
      status.textContent=draft?t(2):proj?t(3):t(1);
      hint.textContent=t(9);
      action.textContent=draft||proj?t(6):t(7);
      action.onclick=()=>{if(draft||proj)live.editor(action);else{if(mobile.matches)choose(false);live.invite(t(8));}};
      paper.replaceChildren();
      if(draft){
        paper.append(el('h2','',draft.title));
        for(const section of draft.sections.slice(0,15)){paper.append(el('h3','',section.heading));addParagraphs(paper,section.text);}
        if(draft.figures?.length){
          paper.append(el('h3','',t(10)));
          for(const item of draft.figures.slice(0,2)){
            const src=live.figure(item);if(!src?.startsWith('data:image/png;base64,'))continue;
            const figure=el('figure',''), image=el('img','');
            image.alt=item.title||'';image.loading='lazy';image.src=src;
            figure.append(image,el('figcaption','',item.caption||item.title));paper.append(figure);
          }
        }
      }else if(proj){
        paper.append(el('h2','',proj.title));
        if(text.trim())addParagraphs(paper,text);else paper.append(el('p','',t(5)));
      }else{
        const spark=el('span','muc-collab-spark','✦');spark.setAttribute('aria-hidden','true');
        paper.append(spark,el('h2','',t(4)),el('p','',t(5)));
      }
      paper.scrollTop=oldScroll;
    }
    function schedule(){if(!frame)frame=requestAnimationFrame(()=>render());}
    function open(next){
      live=next;
      scope=live.read()?.scope??null;
      observer?.disconnect();
      observer=new MutationObserver(schedule);
      const log=chat.querySelector('.muc-log');if(log)observer.observe(log,{childList:true,subtree:true});
      const draftSurface=document.getElementById('generated-content');
      if(draftSurface)observer.observe(draftSurface,{childList:true,characterData:true,subtree:true});
      applyMode(scope!==null&&modes.get(scope)===true);paper.scrollTop=0;render(true);
    }
    chat.addEventListener('close',()=>{if(chat.open)return;observer?.disconnect();if(frame)cancelAnimationFrame(frame);frame=0;paper.replaceChildren();});
    instances.set(chat,{open,start});
    open(api);
  };
})();
