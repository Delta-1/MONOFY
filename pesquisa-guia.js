(() => {
  const app=document.getElementById('app-screen');
  const controls=document.getElementById('floating-controls');
  const title=document.getElementById('in-title');
  if(!app||!controls||document.getElementById('monofy-research'))return;
  const create=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;};
  const trigger=create('button','', 'mrg-trigger hide-on-print');
  trigger.type='button';
  trigger.setAttribute('aria-controls','monofy-research');
  trigger.setAttribute('aria-expanded','false');
  trigger.setAttribute('aria-label','Pesquisar fontes');
  trigger.title='Pesquisar fontes';
  trigger.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/></svg><span>Pesquisar fontes</span>';
  controls.append(trigger);

  const panel=create('aside','', 'mrg hide-on-print');
  panel.id='monofy-research';panel.hidden=true;
  panel.setAttribute('aria-labelledby','mrg-title');
  panel.innerHTML='<header><div><p class="mrg-eyebrow">GUIA DE PESQUISA</p><h2 id="mrg-title">Sugestões de fontes</h2><p class="mrg-credit">Resultados da Crossref</p></div><button type="button" name="close" aria-label="Fechar pesquisa">×</button></header><form><label for="mrg-query">Tema ou palavras-chave</label><div class="mrg-query-row"><input id="mrg-query" type="search" maxlength="120" placeholder="Ex.: memória e sono" autocomplete="off"><button type="submit">Buscar</button></div><label class="mrg-check"><input type="checkbox" name="live"> Buscar enquanto digito</label><p class="mrg-note">Só os termos mostrados acima são enviados à Crossref. O texto do trabalho e os anexos não são enviados.</p><p class="mrg-note">Sem palavras-chave próprias, o campo acompanha o título do trabalho. Desative a busca automática a qualquer momento.</p></form><div class="mrg-results"><p role="status" aria-live="polite"></p><ul></ul></div>';
  app.append(panel);
  const query=panel.querySelector('#mrg-query'), live=panel.querySelector('[name=live]'), status=panel.querySelector('[role=status]'), list=panel.querySelector('ul');
  let timer,controller,epoch=0,followingTitle=true;
  const compact=s=>String(s||'').replace(/\s+/g,' ').trim().slice(0,120);
  const documentTitle=()=>{
    const text=compact(title?.value||window.monofyUiContext?.()?.title);
    return /^t[íi]tulo da monografia$/i.test(text)?'':text;
  };
  const termOkay=s=>(s.match(/[\p{L}\p{N}]/gu)||[]).length>=5;
  function cancel(){clearTimeout(timer);controller?.abort();controller=null;epoch++;}
  function escapeUrl(value){
    try{const u=new URL(value);return u.protocol==='https:'&&u.hostname==='doi.org'&&!u.port&&!u.username&&!u.password&&u.pathname.length>3?u.href:'';}catch {return '';}
  }
  function render(items){
    const cards=[];
    for(const item of Array.isArray(items)?items.slice(0,8):[]){
      const url=escapeUrl(item?.url);
      if(!url||typeof item?.title!=='string'||!item.title.trim())continue;
      const li=create('li'), a=create('a',item.title.trim().slice(0,280));
      a.href=url;a.target='_blank';a.rel='noopener noreferrer';
      li.append(a);
      const line=[item.authors,item.source,item.year].filter(x=>typeof x==='string'||typeof x==='number').map(x=>String(x).trim().slice(0,130)).filter(Boolean).join(' · ');
      if(line)li.append(create('p',line));
      cards.push(li);
    }
    list.replaceChildren(...cards);
    if(!cards.length)status.textContent='Não encontrei fontes para esses termos. Tente reformular a busca.';
    else status.textContent=cards.length===1?'Uma fonte sugerida. Confira se ela serve para o trabalho.':cards.length+' fontes sugeridas. Confira se elas servem para o trabalho.';
  }
  async function search(){
    cancel();const own=epoch,term=compact(query.value);
    list.replaceChildren();
    if(!termOkay(term)){status.textContent='Digite pelo menos cinco letras ou números para buscar.';return;}
    controller=new AbortController();
    const active=controller;
    const timeout=setTimeout(()=>active.abort(),10000);
    status.textContent='Buscando fontes…';
    try {
      const res=await fetch('/api/monofy-pesquisa',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query:term}),signal:active.signal});
      if(own!==epoch)return;
      if(res.status===400){status.textContent='Use palavras-chave sem e-mails ou links.';return;}
      if(res.status===429){status.textContent='Muitas buscas seguidas. Aguarde um pouco ou desligue a busca automática.';return;}
      if(!res.ok)throw Error('search');
      const data=await res.json();
      if(own===epoch)render(data.results);
    }catch {
      if(own===epoch)status.textContent='A busca não respondeu. Você pode tentar de novo e continuar editando.';
    }finally{clearTimeout(timeout);if(controller===active)controller=null;}
  }
  function changed(){
    cancel();
    list.replaceChildren();
    if(live.checked&&!panel.hidden&&termOkay(compact(query.value))){
      status.textContent='Termos alterados. Preparando a busca…';
      timer=setTimeout(search,1250);
    } else status.textContent='';
  }
  function close(restore=false){
    cancel();live.checked=false;panel.hidden=true;app.classList.remove('mrg-open');
    trigger.setAttribute('aria-expanded','false');
    if(restore)trigger.focus({preventScroll:true});
  }
  window.monofyCloseResearch=()=>{if(!panel.hidden)close(false);};
  window.monofyOpenResearch=(seed='')=>{
    window.monofyCloseUiGuide?.();
    const prefill=compact(seed);
    followingTitle=!prefill;live.checked=false;query.value=prefill||documentTitle();panel.hidden=false;
    app.classList.add('mrg-open');trigger.setAttribute('aria-expanded','true');
    list.replaceChildren();status.textContent='';
    query.focus({preventScroll:true});
  };
  trigger.onclick=()=>{if(panel.hidden)window.monofyOpenResearch();else close(true);};
  panel.querySelector('[name=close]').onclick=()=>close(true);
  panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();close(true);}});
  panel.querySelector('form').onsubmit=e=>{e.preventDefault();void search();};
  query.addEventListener('input',()=>{followingTitle=!query.value.trim();changed();});
  live.addEventListener('change',changed);
  title?.addEventListener('input',()=>{
    if(panel.hidden||!followingTitle)return;
    query.value=documentTitle();changed();
  });
  new MutationObserver(()=>{
    if(!panel.hidden&&(app.classList.contains('pointer-events-none')||app.classList.contains('hidden-state')))close();
  }).observe(app,{attributes:true,attributeFilter:['class']});
})();
