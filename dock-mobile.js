(() => {
  const byId=id=>document.getElementById(id);
  const zone=byId('main-dock-zone'), dock=byId('main-dock'), canvas=byId('main-canvas'), printArea=byId('print-area');
  const zoomPanel=byId('zoom-panel');
  if(!zone || !dock || !canvas || !printArea || byId('monofy-dock-toggle'))return;
  const compact=matchMedia('(max-width: 1023px)');
  const dockPreference='monofy-mobile-dock-folded';
  let folded=false;
  try { folded=localStorage.getItem(dockPreference)==='true'; } catch {}
  const toggle=document.createElement('button');
  toggle.type='button';
  toggle.id='monofy-dock-toggle';
  toggle.className='mdock-mobile-only';
  toggle.setAttribute('aria-controls','main-dock');
  toggle.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path class="mdock-menu-icon" d="M5 6h14M5 12h14M5 18h14"/><path class="mdock-fold-icon" d="M6 8l6 6 6-6M7 19h10"/></svg>';
  zone.append(toggle);
  zone.classList.add('mdock-enabled');
  function sync(){
    const hidden=compact.matches&&folded;
    if(hidden&&dock.contains(document.activeElement))toggle.focus({preventScroll:true});
    dock.inert=hidden;
    zone.classList.toggle('mdock-folded',hidden);
    toggle.setAttribute('aria-expanded',String(!hidden));
    toggle.setAttribute('aria-label',hidden?'Expandir barra de navegação':'Recolher barra de navegação');
    toggle.title=toggle.getAttribute('aria-label');
  }
  function choose(value){
    folded=value;
    try { localStorage.setItem(dockPreference,String(folded)); } catch {}
    sync();
  }
  toggle.addEventListener('click',()=>choose(!folded));
  dock.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&compact.matches&&!folded){
      e.stopPropagation();
      choose(true);
      toggle.focus({preventScroll:true});
    }
  });
  if(typeof compact.addEventListener==='function')compact.addEventListener('change',sync);
  else compact.addListener(sync);
  sync();

  if(zoomPanel){
    const fit=document.createElement('button');
    fit.id='monofy-zoom-fit';
    fit.type='button';
    fit.className='mdock-mobile-only';
    fit.setAttribute('aria-label','Ajustar página à largura');
    fit.title='Ajustar página à largura';
    fit.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4H3v16h3M18 4h3v16h-3M9 9l-3 3 3 3m6-6 3 3-3 3M6 12h12"/></svg>';
    zoomPanel.append(fit);
    Array.from(zoomPanel.querySelectorAll('button:not(.mdock-mobile-only)')).forEach((button,i)=>{
      button.setAttribute('aria-label',i===0?'Aumentar zoom':'Diminuir zoom');
    });
    fit.addEventListener('click',()=>{
      const page=printArea.querySelector('.a4-page');
      const scale=parseFloat(getComputedStyle(printArea).zoom);
      if(!page||!Number.isFinite(scale)||scale<=0||typeof setZoom!=='function')return;
      const base=page.getBoundingClientRect().width/scale;
      if(base>0){
        // setZoom keeps the editor's real document scale; no CSS transform or export change.
        setZoom(Math.min(1,(canvas.clientWidth-12)/base));
        canvas.scrollLeft=0;
      }
    });
  }
})();
