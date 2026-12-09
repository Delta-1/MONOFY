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
  function open(deck,projectId){
    monofyFlushPending();
    const current=monofyCurrentHistoryEntry();
    if(projectId&&current?.id!==projectId)throw Error('Abra o projeto original para usar estes slides.');
    if(projectId&&current.slides?.length&&!confirm('Substituir os slides deste projeto pela apresentação da Uí?'))return false;
    const slides=deck.slides.map(slide=>({...newSlideObj(slide.type),heading:slide.heading,body:slide.body,image:window.monofyFigures?.image(slide.figure,{slide:true})||'',students:'',professor:''}));
    const fields={slides,presentationScript:deck.script||'',presentationSummary:deck.summary||''};
    if(projectId){
      const entry=monofyUpdateCurrentEntry(fields);
      if(!entry)throw Error('Não consegui salvar os slides.');
      restoreSlideBundle(entry);
      void Promise.resolve(window.driveSaveProject?.(entry)).catch(()=>{});
    }else{
      const title=strip(deck.title)||'Apresentação';
      const entry={...fields,id:'deck-'+crypto.randomUUID(),title,projectType:'Apresentação',
        cover:{},logo:'',sections:[],references:[],date:new Date().toLocaleString(),slideTheme:'azul'};
      const history=[entry,...state.history];
      localStorage.setItem('monografia_history',JSON.stringify(history));state.history=history;
      setCustomLogo('');
      applyDocumentState(entry);
      void Promise.resolve(window.driveSaveProject?.(entry)).catch(()=>{});
    }
    window.hubOpenEditor?.();switchTab('slides');
    return true;
  }
  function render(turn,article,hooks){
    const deck=turn.presentation;
    const card=document.createElement('section');card.className='muc-draft';
    const title=document.createElement('h3');title.textContent=deck.title||'Apresentação';card.append(title);
    if(deck.slides.length){
      const label=document.createElement('p');label.textContent=deck.slides.length+' slides editáveis';card.append(label);
      card.append(button('Abrir editor de slides',()=>{
        try{if(open(deck,turn.presentationProject))hooks.close();}
        catch(error){hooks.status(error.message);}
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
    ['Fluxo de três etapas',(c)=>{for(let i=0;i<3;i++){c.beginPath();c.roundRect(62+i*190,130,142,93,24);c.fill();if(i<2){c.beginPath();c.moveTo(204+i*190,175);c.lineTo(252+i*190,175);c.stroke();c.beginPath();c.moveTo(238+i*190,162);c.lineTo(252+i*190,175);c.lineTo(238+i*190,188);c.stroke();}}}],
    ['Diagrama de conexões',(c)=>{for(const [x,y] of [[150,96],[490,96],[150,252],[490,252]]){c.beginPath();c.moveTo(320,174);c.lineTo(x,y);c.stroke();c.beginPath();c.arc(x,y,33,0,Math.PI*2);c.fill();}c.beginPath();c.arc(320,174,58,0,Math.PI*2);c.fill();}],
    ['Linha do tempo',(c)=>{c.beginPath();c.moveTo(75,174);c.lineTo(565,174);c.stroke();for(let i=0;i<4;i++){const x=95+i*150;c.beginPath();c.arc(x,174,19,0,Math.PI*2);c.fill();c.beginPath();c.roundRect(x-35,i%2?222:90,70,26,8);c.fill();}}],
    ['Ciclo de quatro fases',(c)=>{c.beginPath();c.arc(320,175,110,0,Math.PI*2);c.stroke();for(const [x,y] of [[320,65],[430,175],[320,285],[210,175]]){c.beginPath();c.arc(x,y,30,0,Math.PI*2);c.fill();}}],
    ['Quadrantes',(c)=>{for(let i=0;i<4;i++){c.beginPath();c.roundRect(155+i%2*175,46+Math.floor(i/2)*132,155,112,19);c.fill();}}],
    ['Camadas de análise',(c)=>{for(let i=0;i<3;i++){const w=300-i*80;c.beginPath();c.roundRect(320-w/2,242-i*76,w,55,15);c.fill();c.stroke();}}],
  ];
  function art(draw,palette){
    const canvas=document.createElement('canvas');canvas.width=640;canvas.height=350;
    const c=canvas.getContext('2d');c.fillStyle=palette[1];c.strokeStyle=palette[0];c.lineWidth=7;c.lineJoin='round';c.lineCap='round';
    draw(c);return canvas.toDataURL('image/png');
  }
  function elements(){
    const active=state.slides.find(slide=>slide.id===state.activeSlideId);
    if(!active){alert('Crie ou selecione um slide primeiro.');return;}
    const dialog=byId('monofy-graphics'),grid=byId('monofy-graphics-grid');
    grid.replaceChildren();
    graphics.forEach(([label,draw],i)=>{
      const uri=art(draw,palettes[i%palettes.length]);
      const tile=button(label,()=>{
        if(state.slides.find(slide=>slide.id===state.activeSlideId)!==active)return;
        if(active.image&&!confirm('Trocar a imagem deste slide pelo elemento gráfico?'))return;
        active.image=uri;saveSlidesState();renderSlidesTab();dialog.close();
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
  window.monofyPresentation={projectSource,render,elements,notes,
    editor(){monofyFlushPending();switchTab('slides');},
    assistant(){window.monofyOpenUiChat?.(false,{fromHome:byId('app-screen').classList.contains('pointer-events-none')});window.monofyStartPresentation?.();},
  };
})();
