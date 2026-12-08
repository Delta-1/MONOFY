(() => {
  const related=document.getElementById('monofy-ui-chat');
  const header=related?.querySelector('.muc-top'), reset=header?.querySelector('[data-muc-reset]');
  if(!header||!reset||document.getElementById('monofy-voice'))return;
  const endpoint='/api/monofy-voice', browserMic=window.SpeechRecognition||window.webkitSpeechRecognition;
  const node=(tag,text,cls)=>{const el=document.createElement(tag);if(text)el.textContent=text;if(cls)el.className=cls;return el;};
  const glyph='<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M4 10v4m4-7v10m4-13v16m4-13v10m4-7v4"/></svg>';
  const action=node('button',null,'muv-entry');action.type='button';action.innerHTML=glyph;
  action.innerHTML='<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3H4.8A1.8 1.8 0 0 0 3 4.9 17 17 0 0 0 19.1 21a1.8 1.8 0 0 0 1.9-1.8V17l-5-2-1.6 1.6a12 12 0 0 1-7-7L9 8z"/></svg>';
  action.setAttribute('aria-label','Ligar para a Uí e iniciar microfone');action.setAttribute('title','Ligar para a Uí · ativa o microfone');
  const group=node('div',null,'muv-entry-group');header.insertBefore(group,reset);group.append(action,reset);
  const dialog=node('dialog',null,'muv hide-on-print');
  dialog.id='monofy-voice';dialog.setAttribute('aria-labelledby','muv-title');action.setAttribute('aria-controls',dialog.id);
  const icon={
    mic:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0m-7 7v3m-3 0h6"/></svg>',
    mute:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4zm4 4a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/></svg>',
    hang:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 14v-2a2 2 0 0 1 1-1.7 16 16 0 0 1 16 0 2 2 0 0 1 1 1.7v2a1 1 0 0 1-1.3.9L16 14a1 1 0 0 1-.7-.9V11a12 12 0 0 0-6.6 0v2.1a1 1 0 0 1-.7.9l-3.7.9A1 1 0 0 1 3 14Z"/></svg>'
  };
  const control=(attribute,svg,label,attrs='')=>'<button type="button" '+attribute+' '+attrs+'>'+svg+'<span>'+label+'</span></button>';
  dialog.innerHTML='<header class="muv-head"><div class="muv-call-brand"><p>MONOFY</p><span>Chamada de estudo</span></div><div class="muv-head-actions"><button type="button" data-muv-details aria-controls="muv-details" aria-expanded="false">Mais opções</button><button type="button" data-muv-mini aria-label="Minimizar chamada">—</button></div></header>'+
    '<div class="muv-main"><section class="muv-scene" aria-label="Estado da conversa"><div class="muv-orb" aria-hidden="true"><span>'+glyph+'</span><img src="icon/ui-avatar.webp" alt="" width="172" height="172"><i class="muv-reaction" hidden></i></div><h2 id="muv-title">Uí</h2><p class="muv-project"></p><p class="muv-timer" aria-label="Duração da chamada">00:00</p><p class="muv-state" role="status"></p></section></div>'+
    '<section class="muv-details" id="muv-details" hidden aria-label="Opções e transcrição da chamada"><div class="muv-details-head"><strong>Transcrição da chamada</strong><button type="button" data-muv-hide-details>Fechar opções</button></div><div class="muv-view"><section class="muv-log" role="log" aria-label="Transcrição da sessão"></section><aside class="muv-sources" hidden aria-label="Sugestões de fontes" aria-live="polite"><strong>Fontes relacionadas ao tema</strong><div class="muv-search-confirm" hidden><label for="muv-query">Revise os termos antes de buscar no Crossref</label><input id="muv-query" type="search" maxlength="85" autocomplete="off"><button type="button" data-muv-search>Buscar fontes</button></div><p data-muv-sourcehint>Confira o artigo e a pertinência antes de usar.</p><ul></ul></aside></div>'+
    '<div class="muv-tools"><button type="button" data-muv-recorder hidden>Alternar reconhecimento</button><button type="button" data-muv-play hidden>Reproduzir resposta</button><button type="button" data-muv-suggest aria-pressed="false">Fontes: desligadas</button></div>'+
    '<p class="muv-privacy">O microfone envia as frases nas pausas. O navegador pode processar a voz on-line. No Gemini, apenas o trecho falado é enviado para transcrever. A voz da Uí usa ElevenLabs quando disponível; a alternativa é a voz do dispositivo.</p>'+
    '<form class="muv-compose"><label class="muv-sr" for="muv-text">Pergunta por escrito</label><textarea id="muv-text" maxlength="1500" rows="1" placeholder="Escreva se preferir…"></textarea><button type="submit">Enviar</button></form></section>'+
    '<footer class="muv-foot"><div class="muv-call-secondary"><button type="button" data-muv-stop hidden>Interromper a Uí</button></div><div class="muv-actions">'+control('data-muv-mic',icon.mic,'Microfone','aria-pressed="false"')+control('data-muv-audio',icon.mute,'Som','aria-pressed="false" disabled')+control('data-muv-close',icon.hang,'Encerrar','aria-label="Encerrar chamada"')+'</div></footer>';
  document.body.append(dialog);
  const mini=node('aside',null,'muv-mini');mini.hidden=true;mini.setAttribute('aria-label','Ligação de estudo da Uí minimizada');
  mini.innerHTML='<div><strong>Ligação com a Uí</strong><p data-muv-ministatus role="status"></p></div><button type="button" data-muv-expand>Abrir</button><button type="button" data-muv-minimic aria-pressed="false">Iniciar microfone</button><button type="button" data-muv-minimute>Silenciar áudio</button><button type="button" data-muv-miniskip hidden>Interromper a Uí</button><button type="button" data-muv-miniend>Encerrar</button>';
  document.body.append(mini);
  const reaction=dialog.querySelector('.muv-reaction');
  const reactionAsset=new Image();reactionAsset.onload=()=>{reaction.hidden=false;};reactionAsset.src='icon/ui-voice-reactions.webp';
  const isActive=()=>dialog.open||!mini.hidden;
  const avatar=dialog.querySelector('.muv-orb img');avatar.addEventListener('error',()=>avatar.remove());if(avatar.complete&&!avatar.naturalWidth)avatar.remove();
  const q=s=>dialog.querySelector(s), closeButton=q('[data-muv-close]'), mic=q('[data-muv-mic]'), audioButton=q('[data-muv-audio]'), stop=q('[data-muv-stop]'), play=q('[data-muv-play]'), input=q('#muv-text'), status=q('.muv-state'), log=q('.muv-log'), view=q('.muv-view'), form=q('form'), send=form.querySelector('button');
  let prior=[],project=null,projectKey='',pending=null,settings=null,enabled=false,recognition=null,recognitionTimer=null,recognitionPause=null,rearm=null,player=null,source=null,ready=false,busy=false,handsFree=false,waitingMic=false,emptyTurns=0,audioPreference=true,stamp=0,minimizing=false,suggestions=false,sourceCount=0,suggested='',sourceLookup=null;
  const miniMic=mini.querySelector('[data-muv-minimic]'), miniSkip=mini.querySelector('[data-muv-miniskip]');
  const playback=new Audio();playback.preload='auto';playback.setAttribute('playsinline','');
  const AC=window.AudioContext||window.webkitAudioContext;
  let audioContext=null, audioGraph=null, audioFrame=0, mediaUrl=null, nativeFallback=null, lastReply='', transcriptionConfigured=false, captureMode='browser', localVoice=false, sessionAllowed=null;
  let callTimer=null,callStarted=0,connection=null;
  const details=q('#muv-details'),detailsButton=q('[data-muv-details]');
  const label=(button,value)=>{const target=button.querySelector('span');(target||button).textContent=value;};
  let recording=null, captureToken=0, transcribeRequest=null;
  const canRecord=()=>transcriptionConfigured&&!!navigator.mediaDevices?.getUserMedia&&!!window.MediaRecorder&&!!AC;
  const canSpeak=()=>!!window.speechSynthesis&&!!window.SpeechSynthesisUtterance;
  const orb=q('.muv-orb');
  const seenSources=new Set(),searchedQueries=new Set();
  const setState=(phase,message)=>{dialog.dataset.phase=phase;status.textContent=message;mini.querySelector('[data-muv-ministatus]').textContent=message+(sourceCount?' · '+sourceCount+' fontes':'');};
  const language=()=>window.monofyUiLanguage||'pt-BR';
  const speechLang=()=>({'pt-BR':'pt-BR',en:'en-US',es:'es-BO',ja:'ja-JP'}[language()]||'pt-BR');
  function viewport(){const v=window.visualViewport;dialog.style.setProperty('--muv-vh',(v?.height||window.innerHeight)+'px');dialog.style.setProperty('--muv-top',(v?.offsetTop||0)+'px');}
  function unlockAudio(){
    try{
      audioContext ||= AC?new AC():null;
      if(audioContext?.state!=='running')void audioContext?.resume().catch(()=>{});
    }catch{}
  }
  function setAudio(on){
    enabled=on&&(ready||canSpeak());
    audioButton.disabled=!ready&&!canSpeak();
    audioButton.setAttribute('aria-pressed',String(enabled));
    label(audioButton,enabled?'Som ligado':'Sem som');
    audioButton.setAttribute('aria-label',enabled?(ready?'Silenciar som da Uí':'Silenciar voz do dispositivo'):'Ligar som');
    mini.querySelector('[data-muv-minimute]').textContent=enabled?'Silenciar áudio':'Ligar áudio';mini.querySelector('[data-muv-minimute]').disabled=!ready&&!canSpeak();
    if(!enabled)stopAudio();
  }
  function refresh(){
    const supported=!!browserMic||canRecord();
    const engine=q('[data-muv-recorder]');engine.hidden=!browserMic||!canRecord();
    engine.textContent=captureMode==='browser'?'Usar reconhecimento Gemini':'Usar reconhecimento do navegador';
    engine.disabled=handsFree||busy||!!player;
    for(const button of [mic,miniMic]){
      button.disabled=!supported||sessionAllowed!==true;
      const wording=handsFree?'Pausar microfone':supported?'Iniciar microfone':'Microfone indisponível';
      label(button,button===mic?(handsFree?'Mic ligado':'Mic desligado'):wording);button.setAttribute('aria-label',wording);
      button.setAttribute('aria-pressed',String(handsFree));
    }
    stop.hidden=miniSkip.hidden=!busy&&!player&&!transcribeRequest;
    send.disabled=sessionAllowed!==true||busy||!input.value.trim();
    play.hidden=(!source&&(!lastReply||!localVoice))||!!player||!enabled;
  }
  function stopRecognition(){
    clearTimeout(recognitionTimer);clearTimeout(recognitionPause);clearTimeout(rearm);recognitionTimer=recognitionPause=rearm=null;
    cancelCapture();
    waitingMic=false;
    const old=recognition;recognition=null;
    if(old){old.onstart=old.onaudiostart=old.onspeechstart=old.onspeechend=old.onresult=old.onerror=old.onend=null;try{old.abort();}catch{}}
  }
  function cancelCapture(){
    captureToken++;transcribeRequest?.abort();transcribeRequest=null;
    const a=recording;recording=null;if(a)a.cancel();
  }
  function resetMotion(){
    if(audioFrame)cancelAnimationFrame(audioFrame);audioFrame=0;
    orb.style.removeProperty('--muv-energy');
  }
  function stopAudio(release=true){
    if(player){
      const old=player;player=null;
      if(old===nativeFallback){nativeFallback=null;old.onstart=old.onend=old.onerror=null;window.speechSynthesis.cancel();}
      else if(old===playback){old.onended=old.onerror=old.onplaying=old.onpause=null;old.pause();old.removeAttribute('src');old.load();}
      else{old.onended=null;try{old.stop();}catch{};try{old.disconnect();}catch{}}
    }
    if(mediaUrl){URL.revokeObjectURL(mediaUrl);mediaUrl=null;}
    resetMotion();
    if(release){source=null;lastReply='';localVoice=false;}
  }
  function pauseMic(message){
    handsFree=false;waitingMic=false;emptyTurns=0;stopRecognition();
    if(message)setState(busy?'thinking':player?'speaking':'idle',message);
    refresh();
  }
  function interrupt(){
    stamp++;pending?.abort();pending=null;busy=false;waitingMic=false;stopRecognition();stopAudio();
    if(prior.at(-1)?.role==='student'){prior.pop();log.lastElementChild?.remove();}
    if(isActive()){setState('idle','Interrompido. Sua vez de falar ou escrever.');refresh();nextTurn(100);}
  }
  function nextTurn(delay=220){
    clearTimeout(rearm);
    if(!handsFree||!isActive()||document.hidden||busy||player||recognition||recording||waitingMic||transcribeRequest)return;
    rearm=setTimeout(()=>{rearm=null;startRecognition();},delay);
  }
  function motion(){
    if(!audioGraph||!player||!dialog.open||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
    const samples=new Uint8Array(audioGraph.fftSize);
    const tick=()=>{
      if(!player||!dialog.open||dialog.dataset.phase!=='speaking'){resetMotion();return;}
      audioGraph.getByteTimeDomainData(samples);
      const rms=Math.sqrt(samples.reduce((acc,x)=>acc+((x-128)/128)**2,0)/samples.length);
      const energy=Math.min(1,Math.max(0,(rms-.018)*7));
      orb.style.setProperty('--muv-energy',energy.toFixed(3));audioFrame=requestAnimationFrame(tick);
    };
    tick();
  }
  function finishAudio(p){
    if(player!==p)return;
    stopAudio(false);setState('idle','Sua vez de falar ou escrever.');refresh();nextTurn();
  }
  function useDeviceVoice(){
    if(!lastReply||!enabled||!localVoice||!canSpeak()||!isActive())return;
    stopRecognition();stopAudio(false);
    const speech=new SpeechSynthesisUtterance(lastReply.slice(0,1800));speech.lang=speechLang();speech.rate=.98;
    const voices=window.speechSynthesis.getVoices();
    const matching=voices.filter(v=>v.localService&&v.lang?.slice(0,2).toLowerCase()===speech.lang.slice(0,2).toLowerCase());
    if(matching.length)speech.voice=matching.find(v=>v.lang.toLowerCase()===speech.lang.toLowerCase())||matching[0];
    else{setState('idle','Não encontrei uma voz local neste idioma. A resposta está na transcrição.');refresh();nextTurn();return;}
    player=nativeFallback=speech;let ended=false;
    const clean=()=>{ended=true;clearTimeout(watch);};
    const watch=setTimeout(()=>{if(player===speech&&!ended){clean();stopAudio(false);setState('idle','Toque em Reproduzir resposta para ouvir a voz do dispositivo.');refresh();nextTurn();}},1600);
    speech.onstart=()=>{clean();if(player===speech){setState('speaking','Falando · voz do dispositivo');refresh();}};
    speech.onend=()=>{clean();finishAudio(speech);};speech.onerror=()=>{clean();if(player===speech){stopAudio(false);setState('idle','A voz do dispositivo não foi reproduzida. A resposta está na transcrição.');refresh();nextTurn();}};
    try{window.speechSynthesis.speak(speech);}catch{speech.onerror();}
  }
  async function showAudio(){
    if(!enabled||!isActive())return;
    if(!source){useDeviceVoice();return;}
    stopRecognition();stopAudio(false);
    const clip=source;const job=stamp;
    if(audioContext?.state==='running'){
      try{
        const buffer=await audioContext.decodeAudioData(clip.slice(0));
        if(job!==stamp||source!==clip||!enabled||!isActive())return;
        const p=audioContext.createBufferSource();p.buffer=buffer;player=p;
        if(!audioGraph){audioGraph=audioContext.createAnalyser();audioGraph.fftSize=256;audioGraph.connect(audioContext.destination);}
        p.connect(audioGraph);p.onended=()=>finishAudio(p);p.start();setState('speaking','Uí está falando');refresh();motion();return;
      }catch{if(job!==stamp||source!==clip||!enabled||!isActive())return;stopAudio(false);}
    }
    const p=playback;player=p;mediaUrl=URL.createObjectURL(new Blob([clip],{type:'audio/mpeg'}));p.src=mediaUrl;
    const gotPlayback=()=>{if(player!==p)return;setState('speaking','A Uí está falando');refresh();};
    p.onplaying=gotPlayback;
    p.onended=()=>finishAudio(p);
    p.onerror=()=>{if(player!==p)return;stopAudio();setState('idle','O áudio não pôde ser reproduzido. A resposta está na transcrição.');refresh();nextTurn();};
    try{await p.play();}
    catch{if(player!==p)return;stopAudio(false);setState('idle','O navegador bloqueou o som. Toque em Reproduzir resposta ou continue falando.');refresh();nextTurn();}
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
    detailsButton.textContent='Mais opções';delete detailsButton.dataset.notified;
  }
  function showProposal(value){
    if(!suggestions||typeof value!=='string'||value.length>85||topicTerms(value).length===0||searchedQueries.has(normal(value)))return;
    const candidate=normal(value);if(!candidate||candidate===normal(suggested)||sourceLookup)return;
    suggested=value;
    q('#muv-query').value=value;q('.muv-search-confirm').hidden=false;q('.muv-sources').hidden=false;
    q('[data-muv-sourcehint]').textContent='Só os termos exibidos serão enviados ao Crossref.';
    if(dialog.open&&!details.hidden)view.scrollTop=view.scrollHeight;
    else{detailsButton.textContent='Sugestão de fonte';detailsButton.dataset.notified='true';}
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
    if(sessionAllowed!==true)return;
    if(handsFree){pauseMic('Microfone pausado. Você pode retomar ou escrever.');return;}
    if(!browserMic&&!canRecord()){setState('idle','Este navegador não oferece reconhecimento de voz. Use um navegador compatível ou escreva.');return;}
    if(!browserMic)captureMode='gemini';
    if(!window.isSecureContext){setState('idle','Abra o Monofy pela versão HTTPS para usar o microfone.');return;}
    unlockAudio();emptyTurns=0;handsFree=true;refresh();
    if(busy||player)interrupt();
    startRecognition();
  }
  function startRecognition(){
    if(!handsFree||!isActive()||document.hidden||busy||player||recognition||recording||waitingMic||transcribeRequest)return;
    if(captureMode==='gemini'){if(canRecord())void startRecorder();else pauseMic('O reconhecimento por áudio não está disponível. Tente o navegador ou escreva.');return;}
    if(!browserMic)return;
    if(input.value.trim()&&document.activeElement===input){pauseMic('Microfone pausado enquanto você digita.');return;}
    let r;try{r=new browserMic();}catch{pauseMic('O microfone não está disponível. Você pode escrever.');return;}
    recognition=r;waitingMic=true;r.lang=speechLang();r.continuous=true;r.interimResults=true;r.maxAlternatives=1;
    let latest='',confirmed='',hadSpeech=false,settled=false,failed='';
    function finish(force=false){
      if(recognition!==r||settled)return;
      settled=true;stopRecognition();waitingMic=false;
      if(!handsFree||!isActive()||document.hidden)return;
      const words=(latest||confirmed).trim().slice(0,1500);
      if(failed&&failed!=='no-speech'){
        const details={
          'not-allowed':'Microfone bloqueado. No cadeado ao lado do endereço, permita o microfone para o Monofy e tente de novo.',
          'service-not-allowed':'O serviço de voz do navegador está bloqueado. Confira as permissões do site e do sistema.',
          'audio-capture':'Não encontrei um microfone ativo. Conecte ou selecione o microfone nas configurações do sistema.',
          network:'O serviço de voz não respondeu. Confira sua conexão, tente de novo ou escreva.'
        };
        pauseMic((details[failed]||'A transcrição não ficou disponível. Tente novamente ou escreva.')+((failed==='network'||failed==='service-not-allowed')&&canRecord()?' Se preferir, alterne para o reconhecimento Gemini.':''));
        return;
      }
      if(words&&!failed&&(confirmed||hadSpeech)&&(force||confirmed||words.length>2)){
        emptyTurns=0;
        if(input.value.trim()){pauseMic('Você já tem uma pergunta digitada. Envie-a antes de continuar por voz.');return;}
        input.value=words;void ask();return;
      }
      if(++emptyTurns>=3){pauseMic('Microfone pausado por silêncio. Toque em Iniciar microfone para retomar.');return;}
      setState('idle','Sem fala detectada. O microfone volta a ouvir em instantes.');refresh();nextTurn(420);
    }
    function finishSoon(delay){
      clearTimeout(recognitionPause);
      recognitionPause=setTimeout(()=>{
        if(recognition!==r||settled)return;
        try{r.stop();recognitionPause=setTimeout(()=>finish(!!confirmed),750);}
        catch{finish(!!confirmed);}
      },delay);
    }
    r.onstart=()=>{if(recognition!==r)return;waitingMic=false;setState('listening','Ouvindo você…');refresh();};
    r.onaudiostart=r.onstart;
    r.onspeechstart=()=>{if(recognition!==r)return;hadSpeech=true;clearTimeout(recognitionPause);};
    r.onspeechend=()=>{if(recognition===r)finishSoon(700);};
    r.onresult=e=>{
      if(recognition!==r||settled)return;
      const results=Array.from(e.results);hadSpeech=true;
      latest=results.map(x=>x[0]?.transcript||'').join(' ').trim();
      confirmed=results.filter(x=>x.isFinal).map(x=>x[0]?.transcript||'').join(' ').trim();
      if(latest){finishSoon(confirmed===latest?950:1600);}
    };
    r.onerror=e=>{if(recognition!==r||settled)return;failed=e.error||'unknown';finish();};
    r.onend=()=>finish();
    try{
      setState('idle','Aguardando o microfone…');r.start();
      if(recognition===r)recognitionTimer=setTimeout(()=>{
        if(recognition!==r||settled)return;
        if(waitingMic){pauseMic('O microfone não respondeu. Confira a permissão no navegador e tente novamente.');return;}
        finishSoon(0);
      },22000);
    }catch{pauseMic('O microfone não iniciou. Confira a permissão e se outro aplicativo está usando o microfone.');}
    refresh();
  }
  async function startRecorder(){
    waitingMic=true;refresh();
    const token=++captureToken;
    const permissionTimeout=setTimeout(()=>{if(token===captureToken&&waitingMic)pauseMic('O microfone não respondeu. Confira se o navegador pediu permissão.');},15000);
    const allowed=()=>token===captureToken&&handsFree&&isActive()&&!document.hidden;
    setState('idle','Aguardando o microfone · reconhecimento Gemini');
    let stream, sourceNode, meter, recorder, frame=0, active=false, chunks=[], total=0, finished=false;
    let voiceStart=0,lastVoice=0,started=0,threshold=.021;
    const cleanup=()=>{clearTimeout(permissionTimeout);if(frame)cancelAnimationFrame(frame);frame=0;try{sourceNode?.disconnect();}catch{};stream?.getTracks().forEach(t=>t.stop());};
    try{
      stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false});
      if(!allowed()){cleanup();return;}
      const context=audioContext;if(context?.state!=='running')await context?.resume();
      if(!allowed()){cleanup();return;}
      if(context?.state!=='running')throw Error('audio');
      meter=context.createAnalyser();meter.fftSize=512;sourceNode=context.createMediaStreamSource(stream);sourceNode.connect(meter);
      const supported=['audio/webm;codecs=opus','audio/ogg;codecs=opus','audio/mp4'].find(t=>MediaRecorder.isTypeSupported(t));
      recorder=new MediaRecorder(stream,{audioBitsPerSecond:48000,...(supported?{mimeType:supported}:{})});
      const mime=(recorder.mimeType||supported||'').split(';')[0];
      if(!['audio/webm','audio/ogg','audio/mp4','audio/wav'].includes(mime))throw Error('format');
      const stop=()=>{if(finished)return;finished=true;if(frame)cancelAnimationFrame(frame);frame=0;try{recorder.stop();}catch{cleanup();pauseMic('Não consegui gravar o áudio. Você pode escrever.');}};
      recording={cancel:()=>{finished=true;recorder.ondataavailable=recorder.onstop=recorder.onerror=null;try{if(recorder.state!=='inactive')recorder.stop();}catch{};cleanup();}};
      recorder.ondataavailable=e=>{if(!e.data.size||!allowed())return;total+=e.data.size;if(total<=750000)chunks.push(e.data);else stop();};
      recorder.onerror=()=>{if(allowed())pauseMic('Não consegui gravar o áudio. Confira seu microfone ou escreva.');};
      recorder.onstop=()=>{
        recording=null;cleanup();
        if(!allowed())return;
        if(total>750000){pauseMic('O trecho gravado ficou muito longo. Tente falar em partes mais curtas.');return;}
        if(active&&chunks.length){void transcribeBlob(new Blob(chunks,{type:mime}),mime,token);return;}
        if(++emptyTurns>=3){pauseMic('Microfone pausado por silêncio. Toque em Iniciar microfone para retomar.');return;}
        setState('idle','Sem fala detectada. O microfone volta a ouvir em instantes.');nextTurn(420);
      };
      clearTimeout(permissionTimeout);waitingMic=false;started=performance.now();recorder.start(250);
      setState('listening','Ouvindo você…');refresh();
      const samples=new Uint8Array(meter.fftSize);
      const tick=now=>{
        if(!allowed()||finished)return;
        meter.getByteTimeDomainData(samples);
        const rms=Math.sqrt(samples.reduce((acc,x)=>acc+((x-128)/128)**2,0)/samples.length);
        if(rms>=threshold){if(!voiceStart)voiceStart=now;lastVoice=now;if(now-voiceStart>=125)active=true;}
        else if(!active){voiceStart=0;threshold=Math.max(.016,Math.min(.048,threshold*.99+rms*.025));}
        if((active&&now-lastVoice>=900)||now-started>=15000){stop();return;}
        frame=requestAnimationFrame(tick);
      };
      frame=requestAnimationFrame(tick);
    }catch(e){
      cleanup();if(!allowed())return;
      pauseMic(e?.name==='NotAllowedError'?'Microfone bloqueado. Permita o microfone nas configurações do site e tente de novo.':e?.name==='NotFoundError'?'Nenhum microfone encontrado. Confira o dispositivo selecionado ou escreva.':'O microfone não iniciou. Confira as permissões ou use a conversa por texto.');
    }
  }
  async function transcribeBlob(blob,mimeType,token){
    const ctl=new AbortController();transcribeRequest=ctl;
    const valid=()=>token===captureToken&&transcribeRequest===ctl&&handsFree&&isActive()&&!document.hidden;
    setState('thinking','Transformando sua fala em texto…');refresh();
    const timeout=setTimeout(()=>ctl.abort(),13000);
    try{
      const bytes=new Uint8Array(await blob.arrayBuffer());
      let raw='';for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192));
      if(!valid())return;
      const r=await fetch(endpoint,{method:'POST',cache:'no-store',credentials:'same-origin',headers:{'Content-Type':'application/json'},signal:ctl.signal,body:JSON.stringify({action:'transcribe',audioBase64:btoa(raw),mimeType,language:language()})});
      if(!valid())return;
      if(!r.ok)throw Error(r.status===429?'quota':'transcribe');
      const data=await r.json();if(!valid())return;
      transcribeRequest=null;
      const words=String(data?.transcript||'').trim().slice(0,1500);
      if(!words){setState('idle','Não captei uma frase. Pode falar novamente.');nextTurn();return;}
      if(input.value.trim()){pauseMic('Você já tem uma pergunta digitada. Envie-a antes de continuar por voz.');return;}
      emptyTurns=0;input.value=words;void ask();
    }catch(e){if(valid())pauseMic(e.message==='quota'?'O limite de transcrição foi atingido. Você pode escrever ou usar o reconhecimento do navegador.':'Não consegui transcrever este trecho. Tente novamente ou escreva.');}
    finally{clearTimeout(timeout);if(transcribeRequest===ctl)transcribeRequest=null;}
  }
  async function readVoiceResponse(r,valid,onAnswer){
    if(!/application\/x-ndjson/i.test(r.headers.get('Content-Type')||'')||!r.body){
      const data=await r.json();if(valid())onAnswer(data);return data;
    }
    const reader=r.body.getReader();const decoder=new TextDecoder();let carry='',heard=false,voice={};
    try{
      while(valid()){
        const {done,value}=await reader.read();carry+=decoder.decode(value||new Uint8Array(),{stream:!done});
        if(carry.length>1800000)throw Error('size');
        const lines=carry.split('\n');carry=lines.pop()||'';
        if(done&&carry){lines.push(carry);carry='';}
        for(const line of lines){
          if(!valid()||!line.trim())continue;
          const data=JSON.parse(line);
          if(data.type==='answer'&&!heard){heard=true;onAnswer(data);}
          else if(data.type==='audio')voice=data;
        }
        if(done)break;
      }
      if(!heard&&valid())throw Error('incomplete');
      return voice;
    }finally{try{await reader.cancel();}catch{};reader.releaseLock();}
  }
  async function ask(){
    const question=input.value.trim();if(!question||busy||sessionAllowed!==true)return;
    stopRecognition();stopAudio();
    const job=++stamp;
    const ctl=new AbortController();pending=ctl;
    const timeout=setTimeout(()=>ctl.abort(),49000);
    project=projectContext();
    append('student',question);input.value='';busy=true;setState('thinking','Uí está pensando…');refresh();
    let answered=false;
    const rollback=()=>{if(!answered&&prior.at(-1)?.role==='student'){prior.pop();log.lastElementChild?.remove();}input.value=question;};
    try{
      if(connection)await connection;
      if(job!==stamp||!isActive())return;
      if(!sessionAllowed){rollback();pauseMic();return;}
      const audio=enabled&&ready;
      const r=await fetch(endpoint,{method:'POST',cache:'no-store',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({project,turns:prior.slice(-10),audio,stream:true,language:language(),suggestSources:suggestions&&!!project?.title}),signal:ctl.signal});
      if(job!==stamp||!isActive())return;
      if(!r.ok){setState('idle',r.status===401?'Entre com Linky para continuar nesta conversa.':r.status===429?'A Uí está ocupada. Aguarde alguns instantes e tente de novo.':r.status===503?'A IA compartilhada não está disponível nesta conta.':'A Uí não respondeu. Você pode tentar novamente.');rollback();pauseMic();return;}
      const valid=()=>job===stamp&&isActive();
      const v=await readVoiceResponse(r,valid,res=>{
        if(typeof res.answer!=='string'||!res.answer.trim())throw Error('incomplete');
        answered=true;append('assistant',res.answer);showProposal(res.suggestedQuery);lastReply=res.answer;
        dialog.dataset.reaction=['neutral','encouraging','thoughtful','celebrating'].includes(res.reaction)?res.reaction:'neutral';
      });
      if(!valid())return;
      if(enabled&&v.audioStatus==='ready'&&typeof v.audio==='string'&&v.audio.length<1500000){
        const bytes=Uint8Array.from(atob(v.audio),x=>x.charCodeAt(0));
        source=bytes.buffer;await showAudio();
      }else if(enabled&&canSpeak()){
        localVoice=true;useDeviceVoice();
      }else setState('idle',enabled&&v.audioStatus==='unavailable'?'A ElevenLabs não retornou áudio. A resposta está na transcrição.':'Sua vez de falar ou escrever.');
    }catch{if(job===stamp&&isActive()){if(answered){setState('idle','A resposta está na transcrição, mas o áudio não chegou.');if(enabled&&canSpeak()){localVoice=true;useDeviceVoice();}}else{rollback();pauseMic('A resposta não chegou. A pergunta continua no campo para tentar novamente.');}}}
    finally{clearTimeout(timeout);if(job===stamp){pending=null;busy=false;refresh();nextTurn();}}
  }
  function toggleDetails(open){
    details.hidden=!open;detailsButton.setAttribute('aria-expanded',String(open));
    if(open){detailsButton.textContent='Mais opções';delete detailsButton.dataset.notified;view.scrollTop=view.scrollHeight;q('[data-muv-hide-details]').focus({preventScroll:true});}
    else if(dialog.open)detailsButton.focus({preventScroll:true});
  }
  function tickTimer(){
    const elapsed=Math.max(0,Math.floor((performance.now()-callStarted)/1000));
    q('.muv-timer').textContent=String(Math.floor(elapsed/60)).padStart(2,'0')+':'+String(elapsed%60).padStart(2,'0');
  }
  function applySession(r,startMic){
    sessionAllowed=r.ok;transcriptionConfigured=r.data?.transcriptionConfigured===true;
    ready=r.data?.audioConfigured===true;setAudio(audioPreference);refresh();
    if(!r.ok){pauseMic(r.status===401?'Entre com Linky para ligar.':'A chamada está indisponível.');return;}
    if(handsFree||busy||player)return;
    if(startMic&&(browserMic||canRecord())){toggleMic();return;}
    if(!browserMic&&!canRecord())setState('idle','Sem microfone neste navegador. Abra Mais opções para escrever.');
  }
  function open(){
    if(dialog.open)return;
    if(!mini.hidden){expand();return;}
    unlockAudio();prior=[];log.replaceChildren();input.value='';handsFree=false;waitingMic=false;emptyTurns=0;ready=false;audioPreference=true;transcriptionConfigured=false;sessionAllowed=null;captureMode=browserMic?'browser':'gemini';suggestions=false;q('[data-muv-suggest]').textContent='Fontes: desligadas';q('[data-muv-suggest]').setAttribute('aria-pressed','false');clearSources();seenSources.clear();searchedQueries.clear();setAudio(false);
    details.hidden=true;detailsButton.setAttribute('aria-expanded','false');
    const option=related.querySelector('[data-muc-include]');
    projectKey=option?.disabled===false?String(window.monofyUiContextKey?.()||''):'';
    project=null;project=projectContext();
    q('.muv-project').textContent=project?.title?project.title:'Conversa de estudo';
    setState('idle','Conectando…');viewport();dialog.showModal();closeButton.focus({preventScroll:true});refresh();
    clearInterval(callTimer);callStarted=performance.now();tickTimer();callTimer=setInterval(tickTimer,1000);
    settings=new AbortController();
    const session=settings;
    const timeout=setTimeout(()=>session.abort(),6500);
    let startedFromClick=false;
    connection=fetch(endpoint,{cache:'no-store',credentials:'same-origin',signal:session.signal}).then(async r=>({ok:r.ok,status:r.status,data:r.ok?await r.json():null})).then(r=>{
      if(!isActive()||settings!==session||document.hidden)return;
      applySession(r,!startedFromClick);
    }).catch(()=>{if(isActive()&&settings===session){sessionAllowed=false;pauseMic('Não conectou. Encerre e tente ligar novamente.');}}).finally(()=>{clearTimeout(timeout);if(settings===session){settings=null;connection=null;}});
    const account=window.monofySharedAccount?.();
    if(browserMic&&account?.signedIn&&account.sharedAi){startedFromClick=true;sessionAllowed=true;toggleMic();}
  }
  function minimize(){
    if(!dialog.open)return;
    resetMotion();
    minimizing=true;
    mini.hidden=false;
    if(!handsFree&&!busy&&!player)setState('idle','Ligação aberta · microfone pausado.');
    dialog.close();
    window.monofyCloseUiGuide?.();
    window.hubOpenEditor?.();
    mini.querySelector('[data-muv-expand]').focus({preventScroll:true});
  }
  function expand(){
    if(dialog.open||mini.hidden)return;
    mini.hidden=true;viewport();dialog.showModal();refresh();if(player&&dialog.dataset.phase==='speaking')motion();closeButton.focus({preventScroll:true});
  }
  function close(){
    settings?.abort();settings=null;connection=null;pauseMic();interrupt();project=null;prior=[];
    clearSources();mini.hidden=true;projectKey='';clearInterval(callTimer);callTimer=null;
    if(dialog.open)dialog.close();if(audioContext){void audioContext.close().catch(()=>{});audioContext=audioGraph=null;}
  }
  detailsButton.onclick=()=>toggleDetails(details.hidden);q('[data-muv-hide-details]').onclick=()=>toggleDetails(false);
  action.onclick=open;closeButton.onclick=close;stop.onclick=interrupt;mic.onclick=toggleMic;play.onclick=()=>{unlockAudio();void showAudio();};miniMic.onclick=toggleMic;miniSkip.onclick=interrupt;
  q('[data-muv-recorder]').onclick=()=>{captureMode=captureMode==='browser'?'gemini':'browser';setState('idle',captureMode==='gemini'?'Reconhecimento Gemini selecionado. Só o trecho com fala será enviado ao iniciar a conversa.':'Reconhecimento do navegador selecionado.');refresh();};
  q('[data-muv-mini]').onclick=minimize;mini.querySelector('[data-muv-expand]').onclick=expand;mini.querySelector('[data-muv-miniend]').onclick=close;
  mini.querySelector('[data-muv-minimute]').onclick=()=>{unlockAudio();audioPreference=!enabled;setAudio(audioPreference);if(!busy&&!recognition)setState('idle',enabled?'Som ligado para a próxima resposta.':'Som desligado.');refresh();nextTurn();};
  q('[data-muv-suggest]').onclick=()=>{if(!suggestions){if(!project?.title){setState('idle','Abra um projeto para receber sugestões relacionadas ao tema.');return;}if(!window.confirm('Sugerir pesquisas com base no projeto? A Uí vai propor palavras-chave. Só os termos que você revisar e enviar serão consultados no Crossref.'))return;}suggestions=!suggestions;const button=q('[data-muv-suggest]');button.setAttribute('aria-pressed',String(suggestions));button.textContent=suggestions?'Fontes: ligadas':'Fontes: desligadas';if(!suggestions)clearSources();};
  q('[data-muv-search]').onclick=()=>void researchProposal();
  q('#muv-query').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();void researchProposal();}});
  audioButton.onclick=()=>{unlockAudio();audioPreference=!enabled;setAudio(audioPreference);if(!busy&&!recognition)setState('idle',enabled?'Som ligado para a próxima resposta.':'Som desligado.');refresh();nextTurn();};
  input.addEventListener('input',()=>{if(input.value.trim()&&handsFree)pauseMic('Microfone pausado enquanto você digita.');else refresh();});
  input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();void ask();}});
  form.onsubmit=e=>{e.preventDefault();void ask();};
  dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
  dialog.addEventListener('close',()=>{if(minimizing){minimizing=false;return;}close();if(related.open)action.focus({preventScroll:true});});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&isActive()){pauseMic();interrupt();setState('idle','Microfone e áudio pausados enquanto a página está em segundo plano.');}});
  window.addEventListener('pagehide',close);
  window.addEventListener('resize',viewport);window.visualViewport?.addEventListener('resize',viewport);window.visualViewport?.addEventListener('scroll',viewport);
})();
