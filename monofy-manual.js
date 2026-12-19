(() => {
  'use strict';
  const byId=id=>document.getElementById(id);
  const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;};
  const types=[['Monografia','monografia'],['Trabalho acadêmico','trabalho'],['Informe ou relatório','relatorio'],['Apresentação em slides','slides'],['Resumo','resumo'],['Questionário ou prova','questionario']];
  const visual=(label,art,action)=>{
    const b=node('button','','mm-card');b.type='button';b.onclick=action;
    const img=node('img');img.src='monofy-models/'+art+'.webp';img.alt='';img.width=128;img.height=128;
    b.append(img,node('strong',label));return b;
  };
  function create(type,variant,initial=null){
    const hp=window.monofyProjectHome;
    const slides=hp.isSlides(type), title=initial?.title||(slides?'Nova apresentação':type);
    const spec={type,amount:slides?3:type==='Questionário ou prova'?3:'',draft:'',title,authors:'',teacher:''};
    const sections=initial?.sections||(variant==='blank'?[{id:'sec-'+crypto.randomUUID(),title:slides?'Notas da apresentação':'Introdução',content:'<p><br></p>'}]
      :hp.sections(spec,()=>'<p><br></p>'));
    const deck=slides&&variant!=='blank'?hp.slides(spec,newSlideObj):[newSlideObj('cover')];
    if(slides)for(const [i,s] of deck.entries()){if(!i)s.heading=title;if(s.body?.startsWith('['))s.body='';}
    monofyFlushPending();
    const oldDoc=monofyCurrentHistoryEntry();
    if(oldDoc&&!oldDoc.normTemplateId)monofyUpdateCurrentEntry({normTemplateId:state.activeNormTemplateId});
    const oldId=typeof monofyOpenHistoryId==='string'?monofyOpenHistoryId:null;
    monofyChangeHistoryId(null);
    try{
      const emptyCover={universidade:'',faculdade:'',carreira:'',local:''};
      for(const field of ['student','university','subject','professor','faculty','career','city'])byId('in-'+field).value='';
      byId('in-title').value=title;byId('in-year').value=String(new Date().getFullYear());
      byId('raw-text').value='';byId('uploaded-files-list').replaceChildren();
      state.uploadedContextText='';state.generatedSections=sections;state.references=[];state.slides=deck;
      state.activeSlideId=deck[0].id;state.currentDocWatermarkRemoved=false;
      state.lastFocusedPageKey=null;state.lastFocusedSectionId=null;setCustomLogo('');
      state.slideLogoBase64='';state.slideLogoTopBase64='';state.slideTheme='escuro';
      const norm=BUILTIN_NORM_TEMPLATES.find(x=>x.id===(initial?.normId||(variant==='upds'?'apa-upds':'abnt')));
      if(norm&&!slides){
        if(initial)state.paperSizeOverride=null;
        applyNormTemplate(variant==='upds'||(initial&&norm.capaDados)?norm:{...norm,capaDados:emptyCover});
      }
      if(initial)for(const key of ['student','professor','university','subject'])byId('in-'+key).value=initial.cover[key]||byId('in-'+key).value||'';
      saveDocumentToHistory(title,sections,[], 'doc-manual-'+crypto.randomUUID(), type);
      updateCoverPage();renderSections();updateWatermarkButtonUI();syncWatermarkRemovedClass();resetAssistantChat();
      for(const f of ['word','pdf','txt'])byId('btn-export-'+f).disabled=false;
      switchTab(slides?'slides':'generator');
      if(slides)renderSlidesTab();
      requestAnimationFrame(()=>checkAllSectionsOverflow());
    }catch(error){
      if(oldId){const old=state.history.find(d=>d.id===oldId);if(old)applyDocumentState(old);}
      throw error;
    }
  }
  window.monofyOpenFormattedMaterial=initial=>{
    window.hubOpenEditor?.({skipOnboarding:true,tab:'generator'});
    create('Monografia','apa',initial);
  };
  window.monofyManualModels=(kind)=>{
    if(document.querySelector('.mm-picker[open]'))return;
    const type=types.find(([name])=>name===kind);
    const d=node('dialog','','mm-picker');d.setAttribute('aria-labelledby','mm-picker-title');
    const head=node('header');const title=node('h2',type?.[0]||'Criar projeto');title.id='mm-picker-title';
    const close=node('button','×','mm-close');close.type='button';close.setAttribute('aria-label','Fechar modelos');close.onclick=()=>d.close();
    const sub=node('p','Escolha um formato para começar.');const grid=node('div','','mm-models');
    const status=node('p');status.setAttribute('role','status');head.append(title,close);d.append(head,sub,grid,status);document.body.append(d);
    const origin=document.activeElement;let created=false;
    const draw=(entry)=>{
      const [name,art]=entry;
      title.textContent=name;sub.textContent='Escolha seu modelo. A edição é manual.';
      const choices=name==='Monografia'?[['Monografia ABNT','monografia','standard'],['Modelo UPDS (APA)','trabalho','upds'],['Em branco','resumo','blank']]
        :[[name==='Apresentação em slides'?'Apresentação básica':'Modelo básico',art,'standard'],['Em branco','resumo','blank']];
      grid.replaceChildren(...choices.map(([label,pic,id])=>visual(label,pic,()=>{
        try{create(name,id);created=true;d.close();}catch(e){console.error(e);status.textContent='Não consegui salvar o projeto neste navegador. Tente novamente.';}
      })));
      grid.querySelector('button')?.focus();
    };
    window.hubOpenEditor?.({skipOnboarding:true,tab:kind==='Apresentação em slides'?'slides':'generator'});
    if(type)draw(type);else grid.append(...types.map(entry=>visual(entry[0],entry[1],()=>draw(entry))));
    d.addEventListener('close',()=>{d.remove();if(!created){window.goToHub?.();if(origin?.isConnected)origin.focus();}},{once:true});
    d.showModal();
  };
})();
