(() => {
  'use strict';
  const byId=id=>document.getElementById(id);
  const button=(label,handler)=>{
    const element=document.createElement('button');
    element.type='button';element.className='muc-edit';element.textContent=label;element.onclick=handler;
    return element;
  };
  const strip=s=>String(s||'').replace(/[<>"'&]/g,' ').trim();
  function projectSource(){
    monofyFlushPending();
    const sections=state.generatedSections||[];
    const budget=Math.floor(80000/Math.max(1,sections.length));
    return sections.map(s=>{
      const text=stripHtmlToText(s.content);
      return strip(s.title)+'\n'+(text.length<=budget?text:
        text.slice(0,Math.floor(budget*.7))+'\n[…]\n'+text.slice(-Math.floor(budget*.3)));
    }).join('\n\n').slice(0,85000);
  }
  function open(deck,projectId,presentationId){
    monofyFlushPending();
    const target=projectId?state.history.find(entry=>entry.id===projectId):null;
    if(projectId&&!target)throw Error('O projeto original não está no histórico. Os slides não foram aplicados em outro trabalho.');
    const alreadySaved=target?.presentationId===presentationId;
    if(!alreadySaved&&target?.slides?.length&&!confirm('Substituir os slides deste projeto pela apresentação da Uí?'))return null;
    let entry=target;
    if(!alreadySaved){
      const slides=deck.slides.map(slide=>({...newSlideObj(slide.type),heading:slide.heading,body:slide.body,
        image:window.monofyFigures?.image(slide.figure,{slide:true})||'',
        students:target?.cover?.stu||'',professor:target?.cover?.prof||''}));
      const fields={slides,slideTheme:target?.slides?.length?target.slideTheme:'escuro',presentationId,presentationScript:deck.script||'',presentationSummary:deck.summary||''};
      entry=target?{...target,...fields}:{...fields,id:'deck-'+crypto.randomUUID(),
        title:strip(deck.title)||'Apresentação',projectType:'Apresentação',cover:{},logo:'',
        sections:[],references:[],date:new Date().toLocaleString()};
      const history=target?state.history.map(item=>item.id===target.id?entry:item):[entry,...state.history];
      localStorage.setItem('monografia_history',JSON.stringify(history));state.history=history;
      void Promise.resolve().then(()=>window.driveSaveProject?.(entry)).catch(()=>{});
    }
    if(monofyCurrentHistoryEntry()?.id!==entry.id){
      if(!entry.logo)setCustomLogo('');
      applyDocumentState(entry);
    }else if(!alreadySaved)restoreSlideBundle(structuredClone(entry));
    window.hubOpenEditor?.({tab:'slides',skipOnboarding:true});
    return entry.id;
  }
  function render(turn,article,hooks){
    const deck=turn.presentation;
    const card=document.createElement('section');card.className='muc-draft';
    const title=document.createElement('h3');title.textContent=deck.title||'Apresentação';card.append(title);
    if(deck.slides.length){
      const label=document.createElement('p');label.textContent=deck.slides.length+' slides editáveis';card.append(label);
      card.append(button('Abrir editor de slides',()=>{
        try{
          turn.presentationId??=crypto.randomUUID();
          const project=hooks.resolveProject(turn);
          const id=open(deck,project,turn.presentationId);
          if(!id)return;
          turn.presentationProject=id;
          hooks.persist();
          hooks.linkProject(id,turn);
          hooks.close();
        }catch(error){hooks.status(error.message);}
      }));
    }
    for(const [label,value] of [['Resumo para apresentação',deck.summary],['Roteiro de fala',deck.script]]){
      if(!value)continue;
      const details=document.createElement('details');
      const heading=document.createElement('summary');heading.textContent=label;
      const text=document.createElement('p');text.textContent=value;
      const download=button('Baixar texto',()=>{
        const url=URL.createObjectURL(new Blob([value],{type:'text/plain;charset=utf-8'}));
        const link=document.createElement('a');link.href=url;link.download=(label.startsWith('Roteiro')?'roteiro':'resumo')+'.txt';link.click();
        setTimeout(()=>URL.revokeObjectURL(url),1000);
      });
      details.append(heading,text,download);card.append(details);
    }
    article.append(card);
  }
  const palettes=[['#5844c5','#e4deff'],['#1c806b','#c4ead9'],['#cc6c3a','#ffddbe']];
  const graphics=[
    ['Linha',(c)=>{c.beginPath();c.moveTo(38,175);c.lineTo(602,175);c.stroke();}],
    ['Seta',(c)=>{c.beginPath();c.moveTo(48,175);c.lineTo(590,175);c.moveTo(512,101);c.lineTo(590,175);c.lineTo(512,249);c.stroke();}],
    ['Cartão',(c)=>{c.beginPath();c.roundRect(36,27,568,296,34);c.fill();c.stroke();}],
    ['Círculo',(c)=>{c.beginPath();c.arc(320,175,132,0,Math.PI*2);c.fill();c.stroke();}],
    ['Fluxo de três etapas',(c)=>{for(let i=0;i<3;i++){c.beginPath();c.roundRect(62+i*190,130,142,93,24);c.fill();if(i<2){c.beginPath();c.moveTo(204+i*190,175);c.lineTo(252+i*190,175);c.stroke();c.beginPath();c.moveTo(238+i*190,162);c.lineTo(252+i*190,175);c.lineTo(238+i*190,188);c.stroke();}}}],
    ['Diagrama de conexões',(c)=>{for(const [x,y] of [[150,96],[490,96],[150,252],[490,252]]){c.beginPath();c.moveTo(320,174);c.lineTo(x,y);c.stroke();c.beginPath();c.arc(x,y,33,0,Math.PI*2);c.fill();}c.beginPath();c.arc(320,174,58,0,Math.PI*2);c.fill();}],
    ['Linha do tempo',(c)=>{c.beginPath();c.moveTo(75,174);c.lineTo(565,174);c.stroke();for(let i=0;i<4;i++){const x=95+i*150;c.beginPath();c.arc(x,174,19,0,Math.PI*2);c.fill();c.beginPath();c.roundRect(x-35,i%2?222:90,70,26,8);c.fill();}}],
    ['Ciclo de quatro fases',(c)=>{c.beginPath();c.arc(320,175,110,0,Math.PI*2);c.stroke();for(const [x,y] of [[320,65],[430,175],[320,285],[210,175]]){c.beginPath();c.arc(x,y,30,0,Math.PI*2);c.fill();}}],
    ['Quadrantes',(c)=>{for(let i=0;i<4;i++){c.beginPath();c.roundRect(155+i%2*175,46+Math.floor(i/2)*132,155,112,19);c.fill();}}],
    ['Camadas de análise',(c)=>{for(let i=0;i<3;i++){const w=300-i*80;c.beginPath();c.roundRect(320-w/2,242-i*76,w,55,15);c.fill();c.stroke();}}],
  ];
  const artCache=new Map();
  function art(type,color){
    const key=type+':'+color;
    if(artCache.has(key))return artCache.get(key);
    const canvas=document.createElement('canvas');canvas.width=640;canvas.height=350;
    const c=canvas.getContext('2d');c.fillStyle=color+'55';c.strokeStyle=color;c.lineWidth=11;c.lineJoin='round';c.lineCap='round';
    graphics[type][1](c);
    const png=canvas.toDataURL('image/png');
    if(artCache.size>=64)artCache.delete(artCache.keys().next().value);
    artCache.set(key,png);return png;
  }
  let selected=null;
  const currentSlide=()=>state.slides.find(item=>item.id===state.activeSlideId);
  const hex=/^#[a-fA-F0-9]{6}$/;
  const valid=obj=>obj&&/^[a-f0-9-]{36}$/.test(obj.id)&&Number.isInteger(obj.type)&&graphics[obj.type]&&hex.test(obj.color)&&
    [obj.x,obj.y,obj.w].every(Number.isFinite)&&obj.w>=12&&obj.w<=55&&obj.x>=0&&obj.y>=0&&obj.x<=100&&obj.y<=100;
  const objects=s=>Array.isArray(s?.objects)?s.objects.filter(valid).slice(0,12):[];
  const at=()=>objects(currentSlide()).find(obj=>obj.id===selected);
  function syncObjects(){
    const obj=at(), controls=byId('ms-object-controls');
    controls.classList.toggle('hidden-state',!obj);
    if(obj){
      byId('ms-object-name').textContent=graphics[obj.type][0];
      byId('ms-object-size').value=obj.w;
      byId('ms-object-color').value=obj.color;
    }
    byId('slide-canvas-wrap').querySelectorAll('.ms-object').forEach(el=>el.classList.toggle('ms-object-selected',el.dataset.object===selected));
  }
  function objectMarkup(slide,editable){
    return objects(slide).map(obj=>{
      const label=graphics[obj.type][0];
      const src=art(obj.type,obj.color);
      const target=editable?'<button type="button" class="ms-object-target" title="Selecionar '+label+'" aria-label="Selecionar '+label+'" onclick="monofyPresentation.selectObject(this)" onkeydown="monofyPresentation.keyObject(event,this)"><img src="'+src+'" alt=""></button>':'<img src="'+src+'" alt="'+label+'">';
      return '<div class="slide-drag-wrap ms-object" data-object="'+obj.id+'" style="left:'+obj.x+'%;top:'+obj.y+'%;width:'+obj.w+'%">'+target+
        (editable?slideDragHandle(slide,'object:'+obj.id,true):'')+'</div>';
    }).join('');
  }
  function exportObjects(s,slide,W,H){
    for(const obj of objects(s)){
      const w=obj.w*W/100;
      slide.addImage({data:art(obj.type,obj.color),x:obj.x*W/100,y:obj.y*H/100,w,h:w*350/640,altText:graphics[obj.type][0]});
    }
  }
  function place(obj,x,y){
    obj.x=Math.max(0,Math.min(100-obj.w,x));
    obj.y=Math.max(0,Math.min(100-obj.w*350/360,y));
  }
  function elements(){
    const active=currentSlide();
    if(!active){alert('Crie ou selecione um slide primeiro.');return;}
    const dialog=byId('monofy-graphics'),grid=byId('monofy-graphics-grid');
    grid.replaceChildren();
    graphics.forEach(([label],type)=>{
      const color=palettes[type%palettes.length][0];
      const uri=art(type,color);
      const tile=button(label,()=>{
        if(currentSlide()!==active)return;
        const list=objects(active);
        if(list.length>=12){alert('Este slide já tem 12 elementos. Remova um para adicionar outro.');return;}
        const obj={id:crypto.randomUUID(),type,color,w:26};
        place(obj,66-(list.length%3)*4,48+(list.length%3)*4);
        active.objects=[...list,obj];selected=obj.id;
        saveSlidesState();renderSlidesTab();dialog.close();
        byId('slide-canvas-wrap').querySelector('.ms-object-selected button')?.focus();
      });
      const image=document.createElement('img');image.src=uri;image.alt='';tile.prepend(image);grid.append(tile);
    });
    dialog.showModal();
  }
  function notes(){
    const project=monofyCurrentHistoryEntry();
    const pane=byId('monofy-presentation-notes-body');
    pane.replaceChildren();
    const data=[['Resumo',project?.presentationSummary],['Roteiro',project?.presentationScript]];
    for(const [label,value] of data){
      if(!value)continue;
      const heading=document.createElement('h3');heading.textContent=label;
      const paragraph=document.createElement('p');paragraph.textContent=value;pane.append(heading,paragraph);
    }
    if(!pane.childElementCount){
      const message=document.createElement('p');message.textContent='Crie slides e roteiro com a Uí para ver as notas aqui.';pane.append(message);
    }
    byId('monofy-presentation-notes').showModal();
  }
  window.monofyPresentation={projectSource,render,elements,notes,objectMarkup,syncObjects,exportObjects,
    chat(){window.monofyOpenUiChat?.(false);},
    selectObject(trigger){selected=trigger.closest('.ms-object').dataset.object;syncObjects();},
    keyObject(event,trigger){
      const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key];
      if(!delta)return;
      event.preventDefault();this.selectObject(trigger);const obj=at();if(!obj)return;
      place(obj,obj.x+delta[0],obj.y+delta[1]);saveSlidesState();renderSlidesTab();
      byId('slide-canvas-wrap').querySelector('.ms-object-selected button')?.focus();
    },
    moveObject(slide,key,x,y){
      if(!key.startsWith('object:'))return false;
      const obj=objects(slide).find(o=>'object:'+o.id===key);
      if(obj){selected=obj.id;place(obj,x,y);}
      return true;
    },
    resize(raw){const obj=at(),w=Number(raw);if(!obj||!Number.isFinite(w))return;obj.w=Math.max(12,Math.min(55,w));place(obj,obj.x,obj.y);saveSlidesState();renderSlidesTab();},
    recolor(color){const obj=at();if(!obj||!hex.test(color))return;obj.color=color;saveSlidesState();renderSlidesTab();},
    removeObject(){const s=currentSlide(),obj=at();if(!obj)return;s.objects=objects(s).filter(o=>o!==obj);selected=null;saveSlidesState();renderSlidesTab();},
    editor(){monofyFlushPending();switchTab('slides');},
    assistant(){window.monofyOpenUiChat?.(false,{fromHome:byId('app-screen').classList.contains('pointer-events-none')});window.monofyStartPresentation?.();},
  };
})();
