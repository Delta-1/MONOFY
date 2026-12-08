(() => {
  'use strict';
  const files=['studio.webp','slides.webp','monografia.webp','ui.webp'];
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let active=null;
  function mount(hero){
    let timer=null,index=0,paused=false,visible=true,hover=false,focus=false;
    const gallery=document.createElement('div');gallery.className='mu-fan';gallery.setAttribute('aria-hidden','true');
    const pause=document.createElement('button');pause.type='button';pause.className='mu-fan-pause';pause.hidden=true;
    hero.prepend(gallery);hero.append(pause);
    const items=files.map(file=>{
      const card=document.createElement('figure'),img=document.createElement('img');
      card.className='mu-fan-card';img.alt='';img.decoding='async';img.width=960;img.height=600;
      card.append(img);gallery.append(card);return {file,card,img};
    });
    let available=[];
    function paint(){
      if(!available.length)return;
      index=(index+available.length)%available.length;
      items.forEach(item=>item.card.removeAttribute('data-position'));
      if(available.length>3)available[(index+2)%available.length].card.dataset.position='rear';
      if(available.length>2)available[(index+available.length-1)%available.length].card.dataset.position='left';
      if(available.length>1)available[(index+1)%available.length].card.dataset.position='right';
      available[index].card.dataset.position='front';gallery.classList.add('mu-fan-ready');
    }
    function schedule(){
      clearInterval(timer);timer=null;
      pause.hidden=motion.matches||available.length<2;
      const label=paused?'Retomar animação das prévias':'Pausar animação das prévias';
      if(pause.textContent!==label)pause.textContent=label;
      if(!paused&&!motion.matches&&!document.hidden&&visible&&!hover&&!focus&&available.length>1)
        timer=setInterval(()=>{index++;paint();},5500);
    }
    for(const item of items){
      item.img.addEventListener('load',()=>{const current=available[index];available=items.filter(x=>x.img.complete&&x.img.naturalWidth);index=current?Math.max(0,available.indexOf(current)):0;paint();schedule();},{once:true});
      item.img.addEventListener('error',()=>item.card.remove(),{once:true});
      item.img.src='monofy-previews/'+item.file;
    }
    pause.onclick=()=>{paused=!paused;schedule();};
    hero.addEventListener('pointerenter',()=>{hover=true;schedule();});
    hero.addEventListener('pointerleave',()=>{hover=false;schedule();});
    hero.addEventListener('focusin',()=>{focus=true;schedule();});
    hero.addEventListener('focusout',e=>{if(!hero.contains(e.relatedTarget)){focus=false;schedule();}});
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
  new MutationObserver(update).observe(root,{childList:true,subtree:true});update();
})();
