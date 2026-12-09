(() => {
  const related=document.getElementById('monofy-ui-chat');
  const header=related?.querySelector('.muc-top'), reset=header?.querySelector('[data-muc-reset]');
  if(!header||!reset||document.getElementById('monofy-voice'))return;
  const endpoint='/api/monofy-voice';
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
    '<div class="muv-tools"><button type="button" data-muv-play hidden>Reproduzir resposta</button><button type="button" data-muv-suggest aria-pressed="false">Fontes: desligadas</button></div>'+
    '<p class="muv-privacy">O microfone envia cada trecho gravado ao Gemini quando você pausa, para reconhecer a fala e responder no mesmo pedido. O Monofy não usa reconhecimento de voz do navegador. A voz da Uí usa Nandinha pela ElevenLabs; a alternativa é a voz local do dispositivo.</p>'+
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
  let prior=[],project=null,projectKey='',pending=null,settings=null,enabled=false,rearm=null,player=null,source=null,ready=false,busy=false,handsFree=false,waitingMic=false,emptyTurns=0,audioPreference=true,stamp=0,minimizing=false,suggestions=false,sourceCount=0,suggested='',sourceLookup=null;
  const miniMic=mini.querySelector('[data-muv-minimic]'), miniSkip=mini.querySelector('[data-muv-miniskip]');
  const playback=new Audio();playback.preload='auto';playback.setAttribute('playsinline','');
  const AC=window.AudioContext||window.webkitAudioContext;
  let audioContext=null, audioGraph=null, audioFrame=0, mediaUrl=null, nativeFallback=null, lastReply='', transcriptionConfigured=false, localVoice=false, sessionAllowed=null;
  let callTimer=null,callStarted=0,connection=null,ringTimer=null,ringBus=null,lastDraft=null,progressive=null;
  const mediaSource=window.MediaSource;
  const acceptsStream=()=>typeof mediaSource?.isTypeSupported==='function'&&mediaSource.isTypeSupported('audio/mpeg');
  const details=q('#muv-details'),detailsButton=q('[data-muv-details]');
  const label=(button,value)=>{const target=button.querySelector('span');(target||button).textContent=value;};
  let recording=null,captureToken=0;
  const pcmModules=new WeakMap();
  const canRecord=()=>transcriptionConfigured&&!!navigator.mediaDevices?.getUserMedia&&!!window.AudioWorkletNode&&!!AC;
  const canSpeak=()=>!!window.speechSynthesis&&!!window.SpeechSynthesisUtterance;
  const orb=q('.muv-orb');
  const seenSources=new Set(),searchedQueries=new Set();
  const setState=(phase,message)=>{if(phase!=='connecting')stopConnectTone();if(phase==='listening'&&!callStarted){callStarted=performance.now();tickTimer();}dialog.dataset.phase=phase;status.textContent=message;mini.querySelector('[data-muv-ministatus]').textContent=message+(sourceCount?' · '+sourceCount+' fontes':'');};
  const language=()=>window.monofyUiLanguage||'pt-BR';
  const speechLang=()=>({'pt-BR':'pt-BR',en:'en-US',es:'es-BO',ja:'ja-JP'}[language()]||'pt-BR');
  function viewport(){const v=window.visualViewport;dialog.style.setProperty('--muv-vh',(v?.height||window.innerHeight)+'px');dialog.style.setProperty('--muv-top',(v?.offsetTop||0)+'px');}
  function unlockAudio(){
    try{
      audioContext ||= AC?new AC():null;
      if(audioContext?.state!=='running')void audioContext?.resume().catch(()=>{});
    }catch{}
  }
  function stopConnectTone(){clearInterval(ringTimer);ringTimer=null;if(ringBus){try{ringBus.disconnect();}catch{}ringBus=null;}}
  function startConnectTone(){
    stopConnectTone();
    const ring=()=>{
      const context=audioContext;
      if(!audioPreference||dialog.dataset.phase!=='connecting'||!isActive()||document.hidden||context?.state!=='running')return;
      try{
        if(!ringBus){ringBus=context.createGain();ringBus.gain.value=audioPreference?1:0;ringBus.connect(context.destination);}
        for(const offset of [.015,.205]){
          const osc=context.createOscillator(),gain=context.createGain(),t=context.currentTime+offset;
          osc.type='sine';osc.frequency.value=455;gain.gain.setValueAtTime(0.001,t);
          gain.gain.linearRampToValueAtTime(.075,t+.018);gain.gain.exponentialRampToValueAtTime(.001,t+.135);
          osc.connect(gain);gain.connect(ringBus);osc.start(t);osc.stop(t+.15);
          osc.onended=()=>{osc.disconnect();gain.disconnect();};
        }
      }catch{}
    };
    if(audioContext?.state==='running')ring();else void audioContext?.resume().then(ring).catch(()=>{});
    ringTimer=setInterval(ring,1490);
  }
  function setAudio(on){
    if(ringBus)ringBus.gain.value=audioPreference?1:0;
    enabled=on&&(ready||canSpeak());
    audioButton.disabled=dialog.dataset.phase!=='connecting'&&!ready&&!canSpeak();
    audioButton.setAttribute('aria-pressed',String(enabled));
    label(audioButton,dialog.dataset.phase==='connecting'?(audioPreference?'Silenciar toque':'Ligar toque'):enabled?'Alto-falante ligado':'Alto-falante desligado');
    audioButton.setAttribute('aria-label',dialog.dataset.phase==='connecting'?(audioPreference?'Silenciar o toque de chamada':'Ligar o toque de chamada'):enabled?(ready?'Silenciar som da Uí':'Silenciar voz do dispositivo'):'Ligar som');
    mini.querySelector('[data-muv-minimute]').textContent=enabled?'Silenciar áudio':'Ligar áudio';mini.querySelector('[data-muv-minimute]').disabled=!ready&&!canSpeak();
    if(!enabled)stopAudio();
  }
  function refresh(){
    const supported=canRecord();
    for(const button of [mic,miniMic]){
      button.disabled=!supported||sessionAllowed!==true;
      const wording=handsFree?'Pausar microfone':supported?'Iniciar microfone':'Microfone indisponível';
      label(button,button===mic?(handsFree?'Mic ligado':'Mic desligado'):wording);button.setAttribute('aria-label',wording);
      button.setAttribute('aria-pressed',String(handsFree));
    }
    audioButton.disabled=dialog.dataset.phase!=='connecting'&&!ready&&!canSpeak();
    stop.hidden=miniSkip.hidden=!busy&&!player;
    send.disabled=sessionAllowed!==true||busy||!input.value.trim();
    play.hidden=(!source&&(!lastReply||!localVoice))||!!player||!enabled;
  }
  function stopRecognition(){
    clearTimeout(rearm);rearm=null;
    cancelCapture();
    waitingMic=false;
  }
  function cancelCapture(){
    captureToken++;
    const a=recording;recording=null;if(a)a.cancel();
  }
  function resetMotion(){
    if(audioFrame)cancelAnimationFrame(audioFrame);audioFrame=0;
    orb.style.removeProperty('--muv-energy');
  }
  function stopAudio(release=true){
    progressive?.cancel();progressive=null;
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
  function cutPlaybackForSpeech(){
    // Keep the active capture and existing turns, including the answer being interrupted.
    stamp++;pending?.abort();pending=null;busy=false;
    stopAudio();setState('listening','Interrompeu a Uí · ouvindo o complemento…');refresh();
  }
  function watchForInterruption(){
    if(handsFree&&player)startRecognition(true);
  }
  function nextTurn(delay=220){
    clearTimeout(rearm);
    if(!handsFree||!isActive()||document.hidden||busy||player||recording||waitingMic)return;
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
    speech.onstart=()=>{clean();if(player===speech){setState('speaking','Falando · voz do dispositivo');refresh();watchForInterruption();}};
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
        p.connect(audioGraph);p.onended=()=>finishAudio(p);p.start();setState('speaking','Uí está falando');refresh();motion();watchForInterruption();return;
      }catch{if(job!==stamp||source!==clip||!enabled||!isActive())return;stopAudio(false);}
    }
    const p=playback;player=p;mediaUrl=URL.createObjectURL(new Blob([clip],{type:'audio/mpeg'}));p.src=mediaUrl;
    const gotPlayback=()=>{if(player!==p)return;setState('speaking','A Uí está falando');refresh();watchForInterruption();};
    p.onplaying=gotPlayback;
    p.onended=()=>finishAudio(p);
    p.onerror=()=>{if(player!==p)return;stopAudio();setState('idle','O áudio não pôde ser reproduzido. A resposta está na transcrição.');refresh();nextTurn();};
    try{await p.play();}
    catch{if(player!==p)return;stopAudio(false);setState('idle','O navegador bloqueou o som. Toque em Reproduzir resposta ou continue falando.');refresh();nextTurn();}
  }
  function beginProgressive(job) {
    if(!acceptsStream()||!enabled)return null;
    const ms=new mediaSource(), p=playback, queue=[];
    let buffer=null,done=false,failed=false,closed=false,url=null;
    const valid=()=>!closed&&job===stamp&&isActive()&&enabled;
    function pump(){
      if(!valid()||!buffer||buffer.updating||ms.readyState!=='open')return;
      try{
        if(queue.length){buffer.appendBuffer(queue.shift());return;}
        if(done)ms.endOfStream();
      }catch{fail();}
    }
    function fail(){
      if(failed||closed)return;
      failed=true;close();
      if(player===p)stopAudio(false);
      if(job===stamp&&source&&enabled&&isActive())void showAudio();
    }
    function close(){
      if(closed)return;closed=true;queue.length=0;
      if(buffer){buffer.onupdateend=null;buffer.onerror=null;}
      ms.removeEventListener('sourceopen',connected);
      if(url){URL.revokeObjectURL(url);url=null;}
    }
    function connected(){
      if(!valid())return;
      try{
        buffer=ms.addSourceBuffer('audio/mpeg');buffer.onupdateend=pump;buffer.onerror=fail;pump();
      }catch{fail();}
    }
    try{
      ms.addEventListener('sourceopen',connected,{once:true});
      url=URL.createObjectURL(ms);p.src=url;player=p;
      p.onplaying=()=>{if(valid()){setState('speaking','A Uí está falando');refresh();watchForInterruption();}};
      p.onended=()=>{if(player===p)finishAudio(p);};
      p.onerror=fail;
      void p.play().catch(fail);
    }catch{fail();}
    return {push(value){
      if(!valid()||typeof value!=='string'||!value.length||value.length>26000)return;
      try{queue.push(Uint8Array.from(atob(value),x=>x.charCodeAt(0)));pump();}catch{fail();}
    },finish(){done=true;pump();return !failed&&!closed;},cancel:close};
  }
  const plainDraft=d=>{
    if(!d||typeof d.title!=='string'||!Array.isArray(d.sections))return null;
    const cut=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
    const title=cut(d.title,135);
    const sections=d.sections.slice(0,14).map(s=>({heading:cut(s?.heading,120),text:cut(s?.text,12000)})).filter(s=>s.heading&&s.text);
    return title&&sections.length?{title,sections,mode:d.mode==='complete'?'complete':'guide'}:null;
  };
  const htmlSafe=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[ch]);
  function openVoiceDraft(draft,button){
    if(typeof state==='undefined'||typeof applyDocumentState!=='function'||!draft||button.disabled)return;
    button.disabled=true;
    try{
      if(typeof monofyFlushPending==='function')monofyFlushPending();
      const base=projectKey?state.history.find(x=>x.id===projectKey):null;
      const sections=draft.sections.map(p=>({id:'sec-voz-'+crypto.randomUUID(),title:htmlSafe(p.heading),content:p.text.split(/\n+/).filter(Boolean).map(line=>'<p>'+htmlSafe(line)+'</p>').join('')}));
      const doc={id:'doc-voz-'+crypto.randomUUID(),title:draft.title.replace(/[<>"'&]/g,' ').trim()||'Rascunho da ligação',sections,references:Array.isArray(base?.references)?structuredClone(base.references):[],cover:base?.cover?structuredClone(base.cover):{},logo:base?.logo||'',date:new Date().toLocaleString(),type:base?.type||'Monografia',slides:[]};
      const history=[doc,...state.history];
      localStorage.setItem('monografia_history',JSON.stringify(history));state.history=history;
      if(dialog.open)minimize();
      window.hubOpenEditor?.();
      if(!doc.logo&&typeof setCustomLogo==='function')setCustomLogo('');
      applyDocumentState(doc);
      if(typeof switchTab==='function')switchTab('generator');
      // Follow the explicit copy while keeping the same call and its transcript.
      projectKey=doc.id;project=projectContext();
      q('.muv-project').textContent=doc.title;
      button.textContent='Cópia aberta no editor';
      setState('idle','Cópia criada. A ligação continua aberta.');
    }catch{button.disabled=false;setState('idle','Não consegui abrir a cópia. A prévia continua na ligação.');}
  }
  function showVoiceDraft(raw){
    const draft=plainDraft(raw);if(!draft)return;
    lastDraft=draft;
    const panel=node('details',null,'muv-draft');
    const label=draft.mode==='complete'?'Prévia do trabalho completo':'Prévia do rascunho';
    panel.append(node('summary',label+': '+draft.title));
    const copy=node('button','Abrir cópia editável');
    copy.type='button';copy.onclick=()=>openVoiceDraft(draft,copy);
    panel.append(node('p','Revise o texto e as fontes antes de usar. A ligação não verifica novas referências automaticamente. Abrir uma cópia não substitui o trabalho atual.'),copy);
    for(const section of draft.sections)panel.append(node('h4',section.heading),node('p',section.text));
    log.lastElementChild?.append(panel);
    if(details.hidden){detailsButton.textContent='Ver rascunho';detailsButton.dataset.notified='true';}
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
    if(!canRecord()){setState('idle','A gravação para a IA não está disponível neste navegador. Você pode escrever.');return;}
    if(!window.isSecureContext){setState('idle','Abra o Monofy pela versão HTTPS para usar o microfone.');return;}
    unlockAudio();emptyTurns=0;handsFree=true;refresh();
    if(busy||player)interrupt();
    startRecognition();
  }
  function startRecognition(duringPlayback=false){
    if(!handsFree||!isActive()||document.hidden||recording||waitingMic||(duringPlayback?!player:busy||player))return;
    if(input.value.trim()&&document.activeElement===input){pauseMic('Microfone pausado enquanto você digita.');return;}
    if(canRecord())void startRecorder(duringPlayback);else pauseMic('A gravação para a IA está indisponível. Você pode escrever.');
  }
  function prepareWav(chunks,sampleCount,sampleRate){
    const samples=new Float32Array(sampleCount);
    let offset=0;
    for(const chunk of chunks){samples.set(chunk,offset);offset+=chunk.length;}
    const duration=Math.min(15,sampleCount/sampleRate),length=Math.floor(duration*16000);
    if(length<1200)return '';
    const bytes=new Uint8Array(44+length*2),d=new DataView(bytes.buffer);
    const tag=(start,s)=>{for(let i=0;i<s.length;i++)bytes[start+i]=s.charCodeAt(i);};
    tag(0,'RIFF');d.setUint32(4,bytes.length-8,true);tag(8,'WAVE');tag(12,'fmt ');d.setUint32(16,16,true);
    d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,16000,true);d.setUint32(28,32000,true);
    d.setUint16(32,2,true);d.setUint16(34,16,true);tag(36,'data');d.setUint32(40,length*2,true);
    const step=sampleRate/16000;
    for(let i=0;i<length;i++){
      const left=Math.floor(i*step),right=Math.min(samples.length,Math.max(left+1,Math.floor((i+1)*step)));
      let total=0;
      for(let j=left;j<right;j++)total+=samples[j]||0;
      const sample=Math.min(1,Math.max(-1,total/Math.max(1,right-left)));
      d.setInt16(44+i*2,Math.round(sample*(sample<0?32768:32767)),true);
    }
    let encoded='';
    for(let i=0;i<bytes.length;i+=8192)encoded+=String.fromCharCode(...bytes.subarray(i,i+8192));
    return btoa(encoded);
  }
  async function startRecorder(duringPlayback=false){
    waitingMic=true;refresh();
    const token=++captureToken;
    const permissionTimeout=setTimeout(()=>{if(token===captureToken&&waitingMic)pauseMic('O microfone não respondeu. Confira se o navegador pediu permissão.');},15000);
    const allowed=()=>token===captureToken&&handsFree&&isActive()&&!document.hidden;
    if(!duringPlayback&&dialog.dataset.phase!=='connecting')setState('idle','Aguardando o microfone…');
    let stream,sourceNode,meter,pcm,mute,frame=0,active=false,chunks=[],sampleCount=0,finished=false;
    let voiceStart=0,lastVoice=0,started=0,threshold=.021,interrupted=false;
    const cleanup=()=>{
      clearTimeout(permissionTimeout);if(frame)cancelAnimationFrame(frame);frame=0;
      if(pcm){pcm.port.onmessage=null;try{pcm.port.close();}catch{}}
      for(const part of [sourceNode,meter,pcm,mute])try{part?.disconnect();}catch{}
      stream?.getTracks().forEach(track=>track.stop());
    };
    try{
      const context=audioContext;
      if(!context?.audioWorklet)throw Error('worklet');
      if(context.state!=='running')await context.resume();
      if(!allowed()){cleanup();return;}
      if(context.state!=='running')throw Error('audio');
      let module=pcmModules.get(context);
      if(!module){
        module=context.audioWorklet.addModule('monofy-voice-pcm.js?v=1').catch(e=>{pcmModules.delete(context);throw e;});
        pcmModules.set(context,module);
      }
      await module;
      if(!allowed()){cleanup();return;}
      stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false});
      if(!allowed()){cleanup();return;}
      // Never try to detect a voice over speaker playback without echo cancellation.
      if(duringPlayback&&stream.getAudioTracks()[0]?.getSettings?.().echoCancellation!==true){
        cleanup();waitingMic=false;refresh();nextTurn();return;
      }
      if(context.sampleRate<8000||context.sampleRate>192000)throw Error('sample rate');
      meter=context.createAnalyser();meter.fftSize=512;sourceNode=context.createMediaStreamSource(stream);
      pcm=new AudioWorkletNode(context,'monofy-pcm-recorder',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1],channelCount:1});
      mute=context.createGain();mute.gain.value=0;
      sourceNode.connect(meter);sourceNode.connect(pcm);pcm.connect(mute);mute.connect(context.destination);
      const cap=Math.ceil(context.sampleRate*15);
      pcm.port.onmessage=e=>{
        if(!allowed()||finished||!(e.data instanceof Float32Array)||sampleCount>=cap)return;
        const samples=e.data.length>cap-sampleCount?e.data.subarray(0,cap-sampleCount):e.data;
        chunks.push(samples);sampleCount+=samples.length;
        if(!active)while(chunks.length>1&&sampleCount-chunks[0].length>context.sampleRate*.42)sampleCount-=chunks.shift().length;
      };
      const stop=()=>{
        if(finished)return;finished=true;recording=null;cleanup();
        if(!allowed())return;
        if(active&&sampleCount){
          const audioBase64=prepareWav(chunks,sampleCount,context.sampleRate);
          if(audioBase64){void ask({audioBase64,mimeType:'audio/wav',...(interrupted?{interrupted:true}:{})});return;}
        }
        if(++emptyTurns>=3){pauseMic('Microfone pausado por silêncio. Toque em Iniciar microfone para retomar.');return;}
        setState('idle','Não captei sua fala. Pode continuar.');refresh();nextTurn(260);
      };
      recording={cancel:()=>{finished=true;cleanup();chunks=[];}};
      pcm.onprocessorerror=()=>{if(allowed())pauseMic('A gravação foi interrompida. Você pode reativar o microfone ou escrever.');};
      clearTimeout(permissionTimeout);waitingMic=false;started=performance.now();
      if(!player)setState('listening','Em chamada · ouvindo você…');refresh();
      const samples=new Uint8Array(meter.fftSize);
      const tick=now=>{
        if(!allowed()||finished)return;
        meter.getByteTimeDomainData(samples);
        const rms=Math.sqrt(samples.reduce((acc,x)=>acc+((x-128)/128)**2,0)/samples.length);
        if(!active&&busy&&!player){voiceStart=0;started=now;frame=requestAnimationFrame(tick);return;}
        const overlapping=!!player;
        const gate=overlapping?Math.max(.052,threshold*2.3):threshold;
        if(rms>=gate){
          if(!voiceStart)voiceStart=now;lastVoice=now;
          if(!active&&now-voiceStart>=(overlapping?210:120)){
            active=true;started=voiceStart;
            if(overlapping){interrupted=true;cutPlaybackForSpeech();}
          }
        }else if(!active){
          voiceStart=0;threshold=Math.max(.016,Math.min(.048,threshold*.99+rms*.025));
        }
        if(!active&&overlapping)started=now;
        if((active&&(now-lastVoice>=750||sampleCount>=cap))||(!overlapping&&now-started>=15000)){stop();return;}
        frame=requestAnimationFrame(tick);
      };
      frame=requestAnimationFrame(tick);
    }catch(e){
      cleanup();if(!allowed())return;
      pauseMic(e?.name==='NotAllowedError'?'Microfone bloqueado. Permita o microfone nas configurações do site e tente de novo.':e?.name==='NotFoundError'?'Nenhum microfone encontrado. Confira o dispositivo selecionado ou escreva.':'Não consegui ligar a gravação para a IA. Confira o microfone ou use o teclado.');
    }
  }
  async function readVoiceResponse(r,valid,onAnswer,onChunk){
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
          else if(heard&&data.type==='audio_chunk')onChunk?.(data.chunk);
          else if(data.type==='audio')voice=data;
        }
        if(done)break;
      }
      if(!heard&&valid())throw Error('incomplete');
      return voice;
    }finally{try{await reader.cancel();}catch{};reader.releaseLock();}
  }
  async function ask(capture=null){
    const question=input.value.trim();if((!capture&&!question)||busy||sessionAllowed!==true)return;
    if(capture&&question){pauseMic('Sua pergunta digitada foi preservada. Envie-a para continuar.');return;}
    stopRecognition();stopAudio();
    const job=++stamp;
    const ctl=new AbortController();pending=ctl;
    const timeout=setTimeout(()=>ctl.abort(),49000);
    project=projectContext();
    let addedStudent=false;
    if(!capture){append('student',question);input.value='';addedStudent=true;}
    busy=true;setState('thinking',capture?'Uí está entendendo sua fala…':'Uí está pensando…');refresh();
    let answered=false;
    const rollback=()=>{if(!answered&&addedStudent&&prior.at(-1)?.role==='student'){prior.pop();log.lastElementChild?.remove();}if(!capture)input.value=question;};
    try{
      if(connection)await connection;
      if(job!==stamp||!isActive())return;
      if(!sessionAllowed){rollback();pauseMic();return;}
      const audio=enabled&&ready;
      const preferChunks=audio&&acceptsStream();
      let remaining=21000;
      const voiceContext=lastDraft?{...lastDraft,sections:lastDraft.sections.map(section=>{const text=section.text.slice(0,Math.max(0,remaining));remaining-=text.length;return {...section,text};}).filter(section=>section.text)}:null;
      const r=await fetch(endpoint,{method:'POST',cache:'no-store',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({project,turns:prior.slice(-10),audio,stream:true,progressiveAudio:preferChunks,language:language(),previousDraft:voiceContext,suggestSources:suggestions&&!!project?.title,...(capture?{action:'audio-turn',...capture}:{})}),signal:ctl.signal});
      if(job!==stamp||!isActive())return;
      if(!r.ok){let code;try{code=(await r.clone().json())?.error;}catch{}if(job!==stamp)return;setState('idle',r.status===401?'Entre com Linky para continuar nesta conversa.':r.status===429?(code==='quota'?'O Monofy atingiu o limite de voz. Você pode continuar pelo chat de texto.':code==='provider_quota'?'O Gemini limitou esta tentativa de voz. Tente mais tarde ou continue por texto.':'A voz está em uso. Aguarde um pouco e tente de novo.'):r.status===503?'A IA compartilhada não está disponível nesta conta.':'A Uí não respondeu. Você pode tentar novamente.');rollback();pauseMic();return;}
      const valid=()=>job===stamp&&isActive();
      const v=await readVoiceResponse(r,valid,res=>{
        if(capture&&res.noSpeech===true)return;
        if(typeof res.answer!=='string'||!res.answer.trim())throw Error('incomplete');
        if(capture){
          const transcript=String(res.transcript||'').trim().slice(0,1500);
          if(!transcript)throw Error('transcript');
          append('student',transcript);addedStudent=true;
        }
        answered=true;append('assistant',res.answer);showVoiceDraft(res.draft);showProposal(res.suggestedQuery);lastReply=res.answer;
        dialog.dataset.reaction=['neutral','encouraging','thoughtful','celebrating'].includes(res.reaction)?res.reaction:'neutral';
      },chunk=>{
        if(!preferChunks||!enabled||!valid())return;
        progressive||=beginProgressive(job);
        progressive?.push(chunk);
      });
      if(!valid())return;
      if(capture&&v.noSpeech===true){
        if(++emptyTurns>=3){pauseMic('A IA não reconheceu fala nestes trechos. Toque no microfone para retomar ou escreva.');return;}
        setState('idle','Não entendi esse trecho. Pode repetir.');return;
      }
      if(capture)emptyTurns=0;
      if(enabled&&v.audioStatus==='ready'&&typeof v.audio==='string'&&v.audio.length<1500000){
        const bytes=Uint8Array.from(atob(v.audio),x=>x.charCodeAt(0));
        source=bytes.buffer;
        if(!progressive?.finish())await showAudio();
      }else if(enabled&&canSpeak()){
        if(progressive)stopAudio(false);
        localVoice=true;useDeviceVoice();
      }else setState('idle',enabled&&v.audioStatus==='unavailable'?'A ElevenLabs não retornou áudio. A resposta está na transcrição.':'Sua vez de falar ou escrever.');
    }catch{if(job===stamp&&isActive()){if(answered){setState('idle','A resposta está na transcrição, mas o áudio não chegou.');if(enabled&&canSpeak()){localVoice=true;useDeviceVoice();}}else{rollback();pauseMic(capture?'A IA não conseguiu responder a esse áudio. Reative o microfone para tentar de novo ou escreva.':'A resposta não chegou. A pergunta continua no campo para tentar novamente.');}}}
    finally{clearTimeout(timeout);if(job===stamp){pending=null;busy=false;refresh();nextTurn();}}
  }
  function toggleDetails(open){
    details.hidden=!open;detailsButton.setAttribute('aria-expanded',String(open));
    if(open){detailsButton.textContent='Mais opções';delete detailsButton.dataset.notified;view.scrollTop=view.scrollHeight;q('[data-muv-hide-details]').focus({preventScroll:true});}
    else if(dialog.open)detailsButton.focus({preventScroll:true});
  }
  function tickTimer(){
    if(!callStarted){q('.muv-timer').textContent='--:--';return;}
    const elapsed=Math.max(0,Math.floor((performance.now()-callStarted)/1000));
    q('.muv-timer').textContent=String(Math.floor(elapsed/60)).padStart(2,'0')+':'+String(elapsed%60).padStart(2,'0');
  }
  function applySession(r,startMic){
    sessionAllowed=r.ok;transcriptionConfigured=r.data?.audioTurnConfigured===true;
    ready=r.data?.audioConfigured===true;setAudio(audioPreference);refresh();
    if(!r.ok){pauseMic(r.status===401?'Entre com Linky para ligar.':'A chamada está indisponível.');return;}
    if(handsFree||busy||player)return;
    if(startMic&&canRecord()){toggleMic();return;}
    if(!canRecord())setState('idle','Chamada por texto. Este navegador não conseguiu ligar a gravação para a IA.');
  }
  function open(){
    if(dialog.open)return;
    if(!mini.hidden){expand();return;}
    unlockAudio();prior=[];log.replaceChildren();input.value='';handsFree=false;waitingMic=false;emptyTurns=0;ready=false;lastDraft=null;transcriptionConfigured=false;sessionAllowed=null;suggestions=false;q('[data-muv-suggest]').textContent='Fontes: desligadas';q('[data-muv-suggest]').setAttribute('aria-pressed','false');clearSources();seenSources.clear();searchedQueries.clear();setAudio(false);
    details.hidden=true;detailsButton.setAttribute('aria-expanded','false');
    const option=related.querySelector('[data-muc-include]');
    projectKey=option?.disabled===false?String(window.monofyUiContextKey?.()||''):'';
    project=null;project=projectContext();
    q('.muv-project').textContent=project?.title?project.title:'Conversa de estudo';
    setState('connecting','Chamando a Uí…');viewport();dialog.showModal();closeButton.focus({preventScroll:true});setAudio(false);refresh();startConnectTone();
    clearInterval(callTimer);callStarted=0;tickTimer();callTimer=setInterval(tickTimer,1000);
    settings=new AbortController();
    const session=settings;
    const timeout=setTimeout(()=>session.abort(),6500);
    connection=fetch(endpoint,{cache:'no-store',credentials:'same-origin',signal:session.signal}).then(async r=>({ok:r.ok,status:r.status,data:r.ok?await r.json():null})).then(r=>{
      if(!isActive()||settings!==session||document.hidden)return;
      applySession(r,true);
    }).catch(()=>{if(isActive()&&settings===session){sessionAllowed=false;pauseMic('Não conectou. Encerre e tente ligar novamente.');}}).finally(()=>{clearTimeout(timeout);if(settings===session){settings=null;connection=null;}});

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
    stopConnectTone();settings?.abort();settings=null;connection=null;pauseMic();interrupt();project=null;prior=[];lastDraft=null;
    clearSources();mini.hidden=true;projectKey='';clearInterval(callTimer);callTimer=null;
    if(dialog.open)dialog.close();if(audioContext){void audioContext.close().catch(()=>{});audioContext=audioGraph=null;}
  }
  detailsButton.onclick=()=>toggleDetails(details.hidden);q('[data-muv-hide-details]').onclick=()=>toggleDetails(false);
  action.onclick=open;closeButton.onclick=close;stop.onclick=interrupt;mic.onclick=toggleMic;play.onclick=()=>{unlockAudio();void showAudio();};miniMic.onclick=toggleMic;miniSkip.onclick=interrupt;
  q('[data-muv-mini]').onclick=minimize;mini.querySelector('[data-muv-expand]').onclick=expand;mini.querySelector('[data-muv-miniend]').onclick=close;
  mini.querySelector('[data-muv-minimute]').onclick=()=>{unlockAudio();audioPreference=!audioPreference;setAudio(audioPreference);if(!busy&&!recording&&dialog.dataset.phase!=='connecting')setState('idle',enabled?'Som ligado para a próxima resposta.':'Som desligado.');refresh();nextTurn();};
  q('[data-muv-suggest]').onclick=()=>{if(!suggestions){if(!project?.title){setState('idle','Abra um projeto para receber sugestões relacionadas ao tema.');return;}if(!window.confirm('Sugerir pesquisas com base no projeto? A Uí vai propor palavras-chave. Só os termos que você revisar e enviar serão consultados no Crossref.'))return;}suggestions=!suggestions;const button=q('[data-muv-suggest]');button.setAttribute('aria-pressed',String(suggestions));button.textContent=suggestions?'Fontes: ligadas':'Fontes: desligadas';if(!suggestions)clearSources();};
  q('[data-muv-search]').onclick=()=>void researchProposal();
  q('#muv-query').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();void researchProposal();}});
  audioButton.onclick=()=>{unlockAudio();audioPreference=!audioPreference;setAudio(audioPreference);if(!busy&&!recording&&dialog.dataset.phase!=='connecting')setState('idle',enabled?'Som ligado para a próxima resposta.':'Som desligado.');refresh();nextTurn();};
  input.addEventListener('input',()=>{if(input.value.trim()&&handsFree)pauseMic('Microfone pausado enquanto você digita.');else refresh();});
  input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();void ask();}});
  form.onsubmit=e=>{e.preventDefault();void ask();};
  dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
  dialog.addEventListener('close',()=>{if(minimizing){minimizing=false;return;}close();if(related.open)action.focus({preventScroll:true});});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&isActive()){pauseMic();interrupt();setState('idle','Microfone e áudio pausados enquanto a página está em segundo plano.');}});
  window.addEventListener('pagehide',close);
  window.addEventListener('resize',viewport);window.visualViewport?.addEventListener('resize',viewport);window.visualViewport?.addEventListener('scroll',viewport);
})();
