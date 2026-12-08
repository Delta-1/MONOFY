(() => {
  const related=document.getElementById('monofy-ui-chat');
  const header=related?.querySelector('.muc-top'), reset=header?.querySelector('[data-muc-reset]');
  if(!header||!reset||document.getElementById('monofy-voice'))return;
  const endpoint='/api/monofy-voice', browserMic=window.SpeechRecognition||window.webkitSpeechRecognition;
  const node=(tag,text,cls)=>{const el=document.createElement(tag);if(text)el.textContent=text;if(cls)el.className=cls;return el;};
  const glyph='<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M4 10v4m4-7v10m4-13v16m4-13v10m4-7v4"/></svg>';
  const action=node('button',null,'muv-entry');action.type='button';action.innerHTML=glyph;
  action.innerHTML='<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3H4.8A1.8 1.8 0 0 0 3 4.9 17 17 0 0 0 19.1 21a1.8 1.8 0 0 0 1.9-1.8V17l-5-2-1.6 1.6a12 12 0 0 1-7-7L9 8z"/></svg>';
  action.setAttribute('aria-label','Abrir ligação de estudo');action.setAttribute('title','Estudar por voz');
  const group=node('div',null,'muv-entry-group');header.insertBefore(group,reset);group.append(action,reset);
  const dialog=node('dialog',null,'muv hide-on-print');
  dialog.id='monofy-voice';dialog.setAttribute('aria-labelledby','muv-title');action.setAttribute('aria-controls',dialog.id);
  dialog.innerHTML='<header class="muv-head"><button type="button" data-muv-close aria-label="Voltar para o chat">←</button><div><p>MONOFY · MODO GUIA</p><h2 id="muv-title">Estude por voz com a Uí</h2></div><div class="muv-head-actions"><button type="button" data-muv-mini>Minimizar</button><button type="button" data-muv-audio aria-pressed="false" disabled>Áudio: desligado</button></div></header>'+
    '<div class="muv-view"><section class="muv-scene" aria-label="Estado da conversa"><div class="muv-orb" aria-hidden="true"><span>'+glyph+'</span><img src="icon/ui-avatar.webp" alt="" width="172" height="172"><i class="muv-reaction" hidden></i></div><p class="muv-project"></p><p class="muv-state" role="status"></p></section><section class="muv-log" role="log" aria-label="Transcrição da sessão"></section><aside class="muv-sources" hidden aria-label="Sugestões de fontes" aria-live="polite"><strong>Fontes relacionadas ao tema</strong><div class="muv-search-confirm" hidden><label for="muv-query">Revise os termos antes de buscar no Crossref</label><input id="muv-query" type="search" maxlength="85" autocomplete="off"><button type="button" data-muv-search>Buscar fontes</button></div><p data-muv-sourcehint>Confira o artigo e a pertinência antes de usar.</p><ul></ul></aside></div>'+
    '<footer class="muv-foot"><div class="muv-actions"><button type="button" data-muv-mic>Usar microfone</button><button type="button" data-muv-stop hidden>Interromper</button><button type="button" data-muv-play hidden>Reproduzir resposta</button><button type="button" data-muv-suggest aria-pressed="false">Fontes: desligadas</button></div>'+
    '<p class="muv-privacy">Você controla o microfone. O navegador pode usar um serviço de reconhecimento de voz. A Uí recebe apenas a transcrição após o envio. Com o áudio ligado, o texto da resposta é enviado à ElevenLabs. Esta sessão não altera o editor.</p>'+
    '<form class="muv-compose"><label class="muv-sr" for="muv-text">Pergunta ou transcrição editável</label><textarea id="muv-text" maxlength="1500" rows="1" placeholder="Escreva ou revise a transcrição…"></textarea><button type="submit">Enviar</button></form></footer>';
  document.body.append(dialog);
  const mini=node('aside',null,'muv-mini');mini.hidden=true;mini.setAttribute('aria-label','Ligação de estudo da Uí minimizada');
  mini.innerHTML='<div><strong>Ligação com a Uí</strong><p data-muv-ministatus role="status"></p></div><button type="button" data-muv-expand>Abrir</button><button type="button" data-muv-minimute>Silenciar</button><button type="button" data-muv-miniend>Encerrar</button>';
  document.body.append(mini);
  const reaction=dialog.querySelector('.muv-reaction');
  const reactionAsset=new Image();reactionAsset.onload=()=>{reaction.hidden=false;};reactionAsset.src='icon/ui-voice-reactions.webp';
  const isActive=()=>dialog.open||!mini.hidden;
  const avatar=dialog.querySelector('.muv-orb img');avatar.addEventListener('error',()=>avatar.remove());if(avatar.complete&&!avatar.naturalWidth)avatar.remove();
  const q=s=>dialog.querySelector(s), closeButton=q('[data-muv-close]'), mic=q('[data-muv-mic]'), audioButton=q('[data-muv-audio]'), stop=q('[data-muv-stop]'), play=q('[data-muv-play]'), input=q('#muv-text'), status=q('.muv-state'), log=q('.muv-log'), view=q('.muv-view'), form=q('form'), send=form.querySelector('button');
  let prior=[],project=null,projectKey='',pending=null,settings=null,enabled=false,recognition=null,recognitionTimer=null,player=null,source=null,ready=false,busy=false,consented=false,stamp=0,minimizing=false,suggestions=false,sourceCount=0,suggested='',sourceLookup=null;
  const seenSources=new Set(),searchedQueries=new Set();
  const setState=(phase,message)=>{dialog.dataset.phase=phase;status.textContent=message;mini.querySelector('[data-muv-ministatus]').textContent=message+(sourceCount?' · '+sourceCount+' fontes':'');};
  const language=()=>window.monofyUiLanguage||'pt-BR';
  const speechLang=()=>({'pt-BR':'pt-BR',en:'en-US',es:'es-BO',ja:'ja-JP'}[language()]||'pt-BR');
  function viewport(){const v=window.visualViewport;dialog.style.setProperty('--muv-vh',(v?.height||window.innerHeight)+'px');dialog.style.setProperty('--muv-top',(v?.offsetTop||0)+'px');}
  function setAudio(on){
    enabled=on&&ready;
    audioButton.disabled=!ready;
    audioButton.setAttribute('aria-pressed',String(enabled));
    audioButton.textContent=enabled?'Áudio: ligado':'Áudio: desligado';
    mini.querySelector('[data-muv-minimute]').textContent=enabled?'Silenciar':'Ligar som';mini.querySelector('[data-muv-minimute]').disabled=!ready;
    if(!enabled)stopAudio();
  }
  function refresh(){
    mic.disabled=!browserMic;
    mic.textContent=recognition?'Concluir transcrição':browserMic?'Usar microfone':'Microfone indisponível';
    stop.hidden=!recognition&&!busy&&!player;
    send.disabled=busy||!!recognition||!input.value.trim();
    play.hidden=!source||!!player||!enabled;
  }
  function stopRecognition(){
    clearTimeout(recognitionTimer);recognitionTimer=null;
    const old=recognition;recognition=null;
    if(old){old.onresult=old.onerror=old.onend=null;try{old.abort();}catch{}}
  }
  function stopAudio(release=true){
    if(player){const old=player;player=null;old.onended=old.onerror=old.onplay=null;old.pause();old.removeAttribute('src');old.load();}
    if(release&&source){URL.revokeObjectURL(source);source=null;}
  }
  function interrupt(){
    stamp++;pending?.abort();pending=null;busy=false;stopRecognition();stopAudio();
    if(isActive()){setState('idle','Interrompido. Você pode continuar por voz ou texto.');refresh();}
  }
  function showAudio(){
    if(!source||!enabled||!isActive())return;
    stopAudio(false);
    const p=new Audio(source);player=p;
    p.onplay=()=>{if(player!==p)return;setState('speaking','A Uí está falando');refresh();};
    p.onended=()=>{if(player!==p)return;stopAudio(false);setState('idle','Sua vez de falar ou escrever.');refresh();};
    p.onerror=()=>{if(player!==p)return;stopAudio();setState('idle','O áudio não pôde ser reproduzido. A resposta está na transcrição.');refresh();};
    p.play().catch(()=>{if(player!==p)return;stopAudio(false);setState('idle','Toque em Reproduzir resposta para ouvir.');refresh();});
  }
  const normal=s=>String(s||'').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N} -]/gu,' ').trim().replace(/\s+/g,' ');
  const broad=new Set(['about','academic','analysis','aspects','based','effect','estudo','factors','impact','method','patient','paper','project','related','report','research','results','review','risk','risks','study','title','work','sobre','artigo','aspectos','estudio','fatores','pesquisa','revision','revisao','trabalho','tema','universidade']);
  const topicTerms=s=>normal(s).split(/[\s-]+/u).filter(w=>w.length>=4&&!broad.has(w));
  function projectContext(){
    const option=related.querySelector('[data-muc-include]');
    if(!projectKey||option?.disabled!==false||String(window.monofyUiContextKey?.()||'')!==projectKey)return project;
    const ctx=window.monofyUiContext?.();
    if(!ctx?.title)return project;
    const topics=option.checked?[...document.querySelectorAll('#generated-content [data-section-title]')].map(el=>String(el.value||el.textContent||'').trim().slice(0,120)).filter(Boolean).slice(0,12):[];
    return {title:ctx.title,tipo:ctx.tipo,disciplina:ctx.disciplina,...(option.checked?{rascunho:String(ctx.rascunho||'').slice(0,2500),topics}:{})};
  }
  function clearSources(){
    sourceLookup?.abort();sourceLookup=null;suggested='';sourceCount=0;q('[data-muv-search]').disabled=false;
    q('.muv-search-confirm').hidden=true;q('.muv-sources ul').replaceChildren();q('.muv-sources').hidden=true;
  }
  function showProposal(value){
    if(!suggestions||typeof value!=='string'||value.length>85||topicTerms(value).length===0||searchedQueries.has(normal(value)))return;
    const candidate=normal(value);if(!candidate||candidate===normal(suggested)||sourceLookup)return;
    suggested=value;
    q('#muv-query').value=value;q('.muv-search-confirm').hidden=false;q('.muv-sources').hidden=false;
    q('[data-muv-sourcehint]').textContent='Só os termos exibidos serão enviados ao Crossref.';
    if(dialog.open)view.scrollTop=view.scrollHeight;
  }
  async function researchProposal(){
    if(!suggestions||!suggested||sourceLookup)return;
    const inputQuery=q('#muv-query'), typed=inputQuery.value.trim();
    const words=topicTerms(typed), lookupKey=normal(typed);
    const hint=q('[data-muv-sourcehint]');
    if(!words.length||typed.length<8||typed.length>85||!/^\p{L}[\p{L}\p{M} -]+$/u.test(typed)){hint.textContent='Use termos acadêmicos curtos, sem nomes pessoais, números ou links.';return;}
    if(searchedQueries.has(lookupKey)){hint.textContent='Você já pesquisou esses termos nesta ligação.';return;}
    const button=q('[data-muv-search]'), ctrl=new AbortController();sourceLookup=ctrl;button.disabled=true;
    const timeout=setTimeout(()=>ctrl.abort(),8000);
    hint.textContent='Consultando registros acadêmicos…';
    try{
      const res=await fetch('/api/monofy-pesquisa',{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',credentials:'same-origin',signal:ctrl.signal,body:JSON.stringify({query:typed})});
      if(sourceLookup!==ctrl||!suggestions||!isActive())return;
      if(!res.ok)throw Error('research');
      const data=await res.json();if(sourceLookup!==ctrl||!suggestions||!isActive())return;
      const candidates=Array.isArray(data?.results)?data.results:[], accepted=[];
      for(const entry of candidates){
        let url;try{url=new URL(entry?.url);}catch{continue;}
        if(url.protocol!=='https:'||url.host!=='doi.org'||url.username||url.password||!/^\/10\.\d{4,9}\//.test(url.pathname)||typeof entry.title!=='string')continue;
        const key=url.pathname.toLowerCase();
        if(seenSources.has(key)||accepted.some(x=>x.key===key))continue;
        const titleWords=topicTerms(entry.title);
        const count=new Set(words.filter(w=>titleWords.some(t=>t===w||(w.length>=6&&t.length>=6&&t.slice(0,6)===w.slice(0,6))))).size;
        if(count<Math.max(1,Math.ceil(new Set(words).size/3)))continue;
        accepted.push({key,url,title:entry.title,score:count});
      }
      searchedQueries.add(lookupKey);searchedQueries.add(normal(suggested));
      const ul=q('.muv-sources ul');
      for(const match of accepted.sort((a,b)=>b.score-a.score).slice(0,3)){
        seenSources.add(match.key);
        const a=node('a',match.title.slice(0,250));a.href=match.url.href;a.target='_blank';a.rel='noopener noreferrer';
        const li=node('li');li.append(a);ul.prepend(li);
      }
      while(ul.children.length>9)ul.lastElementChild.remove();
      sourceCount=ul.children.length;suggested='';q('.muv-search-confirm').hidden=true;
      hint.textContent=accepted.length?'Confira os artigos e a pertinência antes de usar.':'Nenhum resultado novo suficientemente relacionado encontrado.';
      mini.querySelector('[data-muv-ministatus]').textContent=status.textContent+(sourceCount?' · '+sourceCount+' fontes':'');
      if(dialog.open)view.scrollTop=view.scrollHeight;
    }catch{if(sourceLookup===ctrl&&suggestions)hint.textContent='Não foi possível pesquisar agora. Você pode tentar novamente.';}
    finally{clearTimeout(timeout);if(sourceLookup===ctrl){sourceLookup=null;button.disabled=false;}}
  }
  function append(role,text){
    prior.push({role,text});
    const bubble=node('article',null,'muv-turn muv-'+role);
    bubble.append(node('strong',role==='student'?'Você':'Uí'),node('p',text));
    log.append(bubble);view.scrollTop=view.scrollHeight;
    if(prior.length>30){prior.shift();log.firstElementChild?.remove();}
  }
  function toggleMic(){
    if(recognition){try{recognition.stop();}catch{stopRecognition();refresh();}return;}
    if(!browserMic)return;
    if(!consented){
      if(!window.confirm('Ativar o microfone para esta pergunta? Seu navegador pode processar a voz on-line. O Monofy só recebe o texto depois que você enviar.'))return;
      consented=true;
    }
    if(busy||player)interrupt();
    let r;try{r=new browserMic();}catch{setState('idle','O microfone não está disponível. Você pode escrever.');return;}recognition=r;r.lang=speechLang();r.continuous=false;r.interimResults=true;r.maxAlternatives=1;
    const before=input.value.trim();
    let micError=false;
    r.onresult=e=>{if(recognition!==r)return;const words=Array.from(e.results,x=>x[0]?.transcript||'').join(' ').trim();input.value=[before,words].filter(Boolean).join(' ').slice(0,1500);};
    r.onerror=e=>{if(recognition!==r)return;micError=true;setState('idle',e.error==='not-allowed'||e.error==='service-not-allowed'?'O navegador não liberou o microfone. Você pode escrever a pergunta.':'Não consegui transcrever agora. Você pode escrever a pergunta.');};
    r.onend=()=>{if(recognition!==r)return;stopRecognition();if(!micError)setState('idle',input.value.trim()?'Revise a transcrição e envie quando estiver pronta.':'Nenhuma fala reconhecida. Tente novamente ou escreva.');refresh();};
    try{r.start();setState('listening','Microfone ligado');recognitionTimer=setTimeout(()=>{if(recognition===r){try{r.stop();}catch{stopRecognition();refresh();}}},16000);}
    catch{stopRecognition();setState('idle','O microfone não está disponível. Você pode escrever.');}
    refresh();
  }
  async function ask(){
    const question=input.value.trim();if(!question||busy||recognition)return;
    stopAudio();
    const job=++stamp;
    const ctl=new AbortController();pending=ctl;
    const timeout=setTimeout(()=>ctl.abort(),34000);
    const audio=enabled;project=projectContext();
    append('student',question);input.value='';busy=true;setState('thinking','A Uí está preparando uma resposta…');refresh();
    try{
      const r=await fetch(endpoint,{method:'POST',cache:'no-store',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({project,turns:prior.slice(-10),audio,language:language(),suggestSources:suggestions&&!!project?.title}),signal:ctl.signal});
      if(job!==stamp||!isActive())return;
      if(!r.ok){setState('idle',r.status===401?'Entre com Linky para continuar nesta conversa.':r.status===429?'A Uí está ocupada. Aguarde alguns instantes e tente de novo.':r.status===503?'A IA compartilhada não está disponível nesta conta.':'A Uí não respondeu. Você pode tentar novamente.');input.value=question;return;}
      const v=await r.json();if(job!==stamp||!isActive())return;
      if(typeof v.answer!=='string'||!v.answer.trim())throw Error('incomplete');
      append('assistant',v.answer);showProposal(v.suggestedQuery);
      if(enabled&&v.audioStatus==='ready'&&typeof v.audio==='string'&&v.audio.length<1500000){
        const bytes=Uint8Array.from(atob(v.audio),x=>x.charCodeAt(0));
        source=URL.createObjectURL(new Blob([bytes],{type:'audio/mpeg'}));showAudio();
      }else setState('idle',enabled&&v.audioStatus==='unavailable'?'A resposta está na transcrição. O áudio está indisponível.':'Sua vez de falar ou escrever.');
    }catch{if(job===stamp&&isActive()){input.value=question;setState('idle','A resposta não chegou. Você pode tentar novamente.');}}
    finally{clearTimeout(timeout);if(job===stamp){pending=null;busy=false;refresh();}}
  }
  function open(){
    if(dialog.open)return;
    if(!mini.hidden){expand();return;}
    prior=[];log.replaceChildren();input.value='';consented=false;ready=false;suggestions=false;q('[data-muv-suggest]').textContent='Fontes: desligadas';q('[data-muv-suggest]').setAttribute('aria-pressed','false');clearSources();seenSources.clear();searchedQueries.clear();setAudio(false);
    const option=related.querySelector('[data-muc-include]');
    projectKey=option?.disabled===false?String(window.monofyUiContextKey?.()||''):'';
    project=null;project=projectContext();
    q('.muv-project').textContent=project?.title?'Projeto: '+project.title:'Conversa de estudo';
    setState('idle','Preparando o modo de estudo…');viewport();dialog.showModal();closeButton.focus({preventScroll:true});refresh();
    settings=new AbortController();
    const session=settings;
    const timeout=setTimeout(()=>session.abort(),6500);
    void fetch(endpoint,{cache:'no-store',credentials:'same-origin',signal:session.signal}).then(async r=>({ok:r.ok,status:r.status,data:r.ok?await r.json():null})).then(r=>{
      if(!isActive()||settings!==session)return;
      ready=r.data?.audioConfigured===true;setAudio(false);
      setState('idle',r.status===401?'Entre com Linky para usar a Uí.':r.ok?(ready?'Comece por voz ou texto. Ligue o áudio se quiser ouvir a Uí.':'Voz da Uí ainda não configurada. A conversa por texto continua disponível.'):'A IA compartilhada ainda não está disponível.');
    }).catch(()=>{if(isActive()&&settings===session)setState('idle','Não consegui verificar o áudio. Você pode continuar por texto.');}).finally(()=>{clearTimeout(timeout);if(settings===session)settings=null;});
  }
  function minimize(){
    if(!dialog.open)return;
    const hadMic=!!recognition;stopRecognition();
    minimizing=true;
    mini.hidden=false;
    if(hadMic)setState('idle','Microfone desligado. Abra a ligação para voltar a falar.');
    else if(!busy&&!player)setState('idle','Ligação em espera. O microfone está desligado.');
    dialog.close();
    window.monofyCloseUiGuide?.();
    window.hubOpenEditor?.();
    mini.querySelector('[data-muv-expand]').focus({preventScroll:true});
  }
  function expand(){
    if(dialog.open||mini.hidden)return;
    mini.hidden=true;viewport();dialog.showModal();refresh();closeButton.focus({preventScroll:true});
  }
  function close(){
    settings?.abort();settings=null;interrupt();consented=false;project=null;prior=[];
    clearSources();mini.hidden=true;projectKey='';
    if(dialog.open)dialog.close();
  }
  action.onclick=open;closeButton.onclick=close;stop.onclick=interrupt;mic.onclick=toggleMic;play.onclick=showAudio;
  q('[data-muv-mini]').onclick=minimize;mini.querySelector('[data-muv-expand]').onclick=expand;mini.querySelector('[data-muv-miniend]').onclick=close;
  mini.querySelector('[data-muv-minimute]').onclick=()=>{setAudio(!enabled);if(!busy)setState('idle',enabled?'Som ligado para a próxima resposta.':'Som desligado.');};
  q('[data-muv-suggest]').onclick=()=>{if(!suggestions){if(!project?.title){setState('idle','Abra um projeto para receber sugestões relacionadas ao tema.');return;}if(!window.confirm('Sugerir pesquisas com base no projeto? A Uí vai propor palavras-chave. Só os termos que você revisar e enviar serão consultados no Crossref.'))return;}suggestions=!suggestions;const button=q('[data-muv-suggest]');button.setAttribute('aria-pressed',String(suggestions));button.textContent=suggestions?'Fontes: ligadas':'Fontes: desligadas';if(!suggestions)clearSources();};
  q('[data-muv-search]').onclick=()=>void researchProposal();
  q('#muv-query').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();void researchProposal();}});
  audioButton.onclick=()=>{setAudio(!enabled);if(!busy&&!recognition)setState('idle',enabled?'Áudio ligado para a próxima resposta.':'Áudio desligado.');refresh();};
  input.addEventListener('input',refresh);
  input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();void ask();}});
  form.onsubmit=e=>{e.preventDefault();void ask();};
  dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
  dialog.addEventListener('close',()=>{if(minimizing){minimizing=false;return;}close();if(related.open)action.focus({preventScroll:true});});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&isActive()&&(recognition||busy||player))interrupt();});
  window.addEventListener('pagehide',close);
  window.addEventListener('resize',viewport);window.visualViewport?.addEventListener('resize',viewport);window.visualViewport?.addEventListener('scroll',viewport);
})();
