(() => {
  'use strict';
  const screenshots=[
    ['Estúdio de escrita','studio.webp'],
    ['Editor de slides','slides.webp'],
    ['Monografia de exemplo','monografia.webp'],
    ['Chat da Uí','ui.webp']
  ];
  const ui=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n;};
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let active=null;
  function mount(hero){
    let timer=null,index=0,manualPause=false,visible=true,hovered=false,focused=false;
    const gallery=ui('div','mu-fan');
    gallery.setAttribute('aria-hidden','true');
    const controls=ui('div','mu-fan-controls');
    controls.setAttribute('role','group');controls.setAttribute('aria-label','Prévias do Monofy');
    const status=ui('span','mu-fan-sr');status.setAttribute('aria-live','polite');
    const make=(label,text)=>{const b=ui('button','',text);b.type='button';b.setAttribute('aria-label',label);return b;};
    const prev=make('Prévia anterior','‹'),next=make('Próxima prévia','›'),toggle=make('Pausar rotação','Ⅱ');
    controls.append(prev,toggle,next,status);
    hero.prepend(gallery);hero.append(controls);
    const cards=screenshots.map(([label,src])=>{
      const card=ui('figure','mu-fan-card'),img=ui('img','');
      img.alt='';img.decoding='async';img.width=960;img.height=600;
      card.append(img);gallery.append(card);
      return {card,img,label,src};
    });
    let available=[];
    function render(announce){
      const len=available.length;
      if(!len){controls.hidden=true;return;}
      index=((index%len)+len)%len;
      const order=[index,(index+1)%len,(index+len-1)%len,(index+2)%len];
      for(const item of cards)item.card.dataset.position='';
      if(len>3)available[order[3]].card.dataset.position='rear';
      if(len>2)available[order[2]].card.dataset.position='left';
      if(len>1)available[order[1]].card.dataset.position='right';
      available[index].card.dataset.position='front';
      controls.hidden=len<2;
      gallery.classList.toggle('mu-fan-ready',len>0);
      if(announce)status.textContent=available[index].label+' ('+(index+1)+' de '+len+')';
    }
    function schedule(){
      clearInterval(timer);timer=null;
      toggle.hidden=motion.matches;
      if(toggle.dataset.paused!==String(manualPause)){
        toggle.dataset.paused=String(manualPause);
        toggle.innerHTML=manualPause?'<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 6v12m6-12v12"/></svg>';
      }
      toggle.setAttribute('aria-label',manualPause?'Reproduzir rotação':'Pausar rotação');
      if(!manualPause&&!motion.matches&&!document.hidden&&visible&&!hovered&&!focused&&available.length>1){
        timer=setInterval(()=>{index++;render(false);},6500);
      }
    }
    controls.hidden=true;
    for(const item of cards){
      item.img.addEventListener('load',()=>{const current=available[index];available=cards.filter(c=>c.img.complete&&c.img.naturalWidth>0);index=current?available.indexOf(current):0;render(false);schedule();},{once:true});
      item.img.addEventListener('error',()=>item.card.remove(),{once:true});
      item.img.src='monofy-previews/'+item.src;
    }
    prev.onclick=()=>{index--;render(true);schedule();};
    next.onclick=()=>{index++;render(true);schedule();};
    toggle.onclick=()=>{manualPause=!manualPause;schedule();};
    hero.addEventListener('pointerenter',()=>{hovered=true;schedule();});
    hero.addEventListener('pointerleave',()=>{hovered=false;schedule();});
    controls.addEventListener('focusin',()=>{focused=true;schedule();});
    controls.addEventListener('focusout',e=>{if(!controls.contains(e.relatedTarget)){focused=false;schedule();}});
    const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{visible=entries[0]?.isIntersecting===true;schedule();},{threshold:0.2}):null;
    observer?.observe(hero);
    document.addEventListener('visibilitychange',schedule);motion.addEventListener('change',schedule);
    return {hero,dispose(){clearInterval(timer);observer?.disconnect();document.removeEventListener('visibilitychange',schedule);motion.removeEventListener('change',schedule);}};
  }
  const root=document.getElementById('hub-screen');
  if(!root)return;
  function update(){
    const hero=root.querySelector('.mu-hero');
    if(active?.hero===hero)return;
    active?.dispose();active=hero?mount(hero):null;
  }
  new MutationObserver(update).observe(root,{childList:true,subtree:true});
  update();
})();
