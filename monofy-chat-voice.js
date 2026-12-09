(() => {
  'use strict';
  const AC=window.AudioContext||window.webkitAudioContext;
  const available=()=>!!(AC&&window.AudioWorkletNode&&navigator.mediaDevices?.getUserMedia);
  const endpoint='/api/monofy-voice';
  const el=(tag,cls,label)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(label)n.textContent=label;return n;};
  const btn=(label,fn)=>{const n=el('button','',label);n.type='button';n.onclick=fn;return n;};
  function wav(samples,count,rate){
    const length=Math.floor(Math.min(15,count/rate)*16000);
    if(length<2400)return null;
    const all=new Float32Array(count);let offset=0;
    for(const s of samples){all.set(s,offset);offset+=s.length;}
    const out=new Uint8Array(44+length*2),v=new DataView(out.buffer);
    const tag=(at,s)=>{for(let i=0;i<s.length;i++)out[at+i]=s.charCodeAt(i);};
    tag(0,'RIFF');v.setUint32(4,out.length-8,true);tag(8,'WAVE');tag(12,'fmt ');v.setUint32(16,16,true);
    v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,16000,true);v.setUint32(28,32000,true);
    v.setUint16(32,2,true);v.setUint16(34,16,true);tag(36,'data');v.setUint32(40,length*2,true);
    for(let i=0;i<length;i++){
      const start=Math.floor(i*rate/16000),end=Math.min(count,Math.max(start+1,Math.floor((i+1)*rate/16000)));
      let sum=0;for(let n=start;n<end;n++)sum+=all[n]||0;
      const s=Math.max(-1,Math.min(1,sum/Math.max(1,end-start)));
      v.setInt16(44+i*2,Math.round(s*(s<0?32768:32767)),true);
    }
    return out;
  }
  const b64=bytes=>{let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s);};
  const handleStatus=(n,code)=>n===401?'Entre com Linky para usar mensagens de voz.':n===429?(code==='quota'?'O Monofy atingiu o limite de voz. Continue por texto; sua gravação está aqui.':code==='provider_quota'?'O Gemini limitou o áudio nesta tentativa. Continue por texto ou tente mais tarde.':'A voz está em uso agora. Aguarde um pouco; sua gravação está aqui.'):n===503?'O serviço de voz não está disponível. Você pode continuar por texto.':'Não consegui enviar seu áudio. Tente novamente.';
  const clock=n=>{const s=Math.floor(Number.isFinite(n)&&n>=0?n:0);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
  function player(audio,label,onPlay){
    audio.hidden=true;audio.controls=false;
    const wrap=el('div','muc-audio-bubble');
    const play=btn('▶',()=>{if(audio.paused){audio.play().catch(()=>sync());}else audio.pause();});
    const track=el('div','muc-audio-track'),seek=el('input','muc-audio-seek'),time=el('span','muc-audio-time','0:00');
    seek.type='range';seek.min='0';seek.max='1000';seek.value='0';seek.disabled=true;
    seek.setAttribute('aria-label','Posição: '+label);
    const sync=()=>{
      play.textContent=audio.paused?'▶':'❚❚';
      play.setAttribute('aria-label',(audio.paused?'Reproduzir: ':'Pausar: ')+label);
      const d=audio.duration,t=audio.currentTime;
      seek.disabled=!(Number.isFinite(d)&&d>0);
      seek.value=seek.disabled?'0':String(Math.round(Math.min(1,t/d)*1000));
      seek.style.setProperty('--played',Number(seek.value)/10+'%');
      time.textContent=clock(t>0?t:d);
    };
    seek.oninput=()=>{if(!seek.disabled)audio.currentTime=Number(seek.value)/1000*audio.duration;};
    for(const event of ['loadedmetadata','timeupdate','pause','ended','emptied'])audio.addEventListener(event,sync);
    audio.addEventListener('play',()=>{onPlay?.();sync();});
    track.append(seek,time);wrap.append(play,track,audio);sync();return wrap;
  }
  async function read(r,current,emit){
    if(!/application\/x-ndjson/i.test(r.headers.get('Content-Type')||'')||!r.body){
      const data=await r.json();if(current()){emit(data);return data;}return null;
    }
    const reader=r.body.getReader(),d=new TextDecoder();let rest='',answer=false,audio=null;
    try{
      while(current()){
        const {value,done}=await reader.read();
        rest+=d.decode(value,{stream:!done});
        if(rest.length>2400000)throw Error('size');
        const lines=rest.split('\n');rest=lines.pop();
        if(done&&rest)lines.push(rest);
        for(const line of lines){
          if(!current()||!line.trim())continue;
          const item=JSON.parse(line);
          if(item.type==='answer'&&!answer){answer=true;emit(item);}
          if(item.type==='audio')audio=item;
        }
        if(done)break;
      }
      if(current()&&!answer)throw Error('missing');
      return audio;
    }finally{try{await reader.cancel();}catch{}reader.releaseLock();}
  }
  window.monofyMountChatVoice=(dialog,form,hook)=>{
    let phase='idle', capture=null, bytes=null, previewUrl='', current=null, owner=null, giveReply=true, ttsReady=false;
    const replies=[], audioPlayers=new Set();
    const bar=el('section','muc-voice-tray');bar.hidden=true;
    bar.setAttribute('aria-label','Mensagem de voz');form.before(bar);
    const live=el('span','muc-voice-status');live.setAttribute('role','status');bar.append(live);
    const record=btn('',()=>phase==='recording'?finish():begin());
    record.setAttribute('aria-label','Gravar mensagem de voz');record.title='Gravar mensagem de voz';
    record.className='muc-voice-mic';
    record.innerHTML='<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2m-7 9v3"/></svg>';
    form.querySelector('[type=submit]').before(record);
    const stop=btn('Parar gravação',finish),cancel=btn('Descartar',()=>clear('Gravação descartada.')),
      send=btn('Enviar áudio',transmit);
    send.className='muc-voice-send';
    const preview=el('audio','muc-voice-player');preview.preload='metadata';preview.setAttribute('aria-label','Ouvir gravação antes de enviar');
    const previewBubble=player(preview,'Sua gravação',()=>{for(const audio of audioPlayers)audio.pause();});
    const voiceLabel=el('label','muc-voice-label'), voiceInput=el('input');
    voiceInput.type='checkbox';voiceInput.checked=true;voiceInput.onchange=()=>giveReply=voiceInput.checked;
    voiceLabel.append(voiceInput,document.createTextNode('Pedir resposta em áudio'));
    const actions=el('div','muc-voice-actions');actions.append(stop,cancel,send);bar.append(previewBubble,voiceLabel,actions);
    function paint(){
      record.hidden=!available();record.disabled=(hook.busy()&&phase!=='recording')||phase==='arming'||phase==='sending';
      bar.dataset.state=phase;
      stop.hidden=phase!=='recording';cancel.hidden=phase==='idle';cancel.textContent=phase==='sending'?'Cancelar envio':'Descartar';
      send.hidden=phase!=='ready';send.disabled=hook.busy();
      previewBubble.hidden=phase!=='ready';voiceLabel.hidden=phase!=='ready'||!ttsReady;
      record.setAttribute('aria-label',phase==='recording'?'Parar gravação':'Gravar mensagem de voz');
      record.title=record.getAttribute('aria-label');
      record.setAttribute('aria-pressed',String(phase==='recording'));
    }
    const announce=s=>{live.textContent=s;bar.hidden=!s&&phase==='idle';paint();};
    function stopCapture(c){
      if(!c)return;
      clearTimeout(c.timer);
      if(c.pcm){c.pcm.port.onmessage=null;try{c.pcm.port.close();}catch{}}
      for(const node of [c.src,c.pcm,c.mute])try{node?.disconnect();}catch{}
      c.stream?.getTracks().forEach(t=>t.stop());
      if(c.ac?.state!=='closed')void c.ac?.close().catch(()=>{});
    }
    function discardBytes(){
      if(previewUrl){preview.pause();preview.removeAttribute('src');preview.load();URL.revokeObjectURL(previewUrl);previewUrl='';}
      bytes=null;
    }
    const scoped=o=>!!(o&&dialog.open&&hook.owner()===o);
    function clear(msg=''){
      current?.abort();current=null;const c=capture;capture=null;stopCapture(c);
      discardBytes();phase='idle';owner=null;announce(msg);
    }
    function tidyReply(){
      for(const audio of audioPlayers)audio.pause();
      audioPlayers.clear();
    }
    function forgetReplies(){
      tidyReply();for(const item of replies){URL.revokeObjectURL(item.url);for(const p of item.players)p.remove();}replies.length=0;
    }
    async function begin(){
      if(phase==='ready'){announce('Revise ou descarte a gravação antes de começar outra.');return;}
      if(phase!=='idle'||hook.busy()||!available())return;
      const identity=hook.owner();if(!identity){announce('Entre com Linky para usar mensagens de voz.');return;}
      if(hook.attachments()){announce('Envie seus anexos em uma mensagem de texto antes de gravar.');return;}
      owner=identity;phase='arming';const token=new AbortController();current=token;
      const c={ac:null,chunks:[],count:0};
      const valid=()=>current===token&&scoped(identity)&&!document.hidden;
      capture=c;announce('Consultando o serviço e preparando o microfone…');
      const timeout=setTimeout(()=>{if(valid())clear('O microfone demorou para responder. Tente novamente.');},16000);
      try{
        // Create while the initial click grants activation, without requesting microphone until server authorization.
        c.ac=new AC();
        if(c.ac.state!=='running')await c.ac.resume();
        if(!valid())return;
        const r=await fetch(endpoint,{credentials:'same-origin',cache:'no-store',signal:token.signal});
        if(!valid())return;
        if(!r.ok){clear(handleStatus(r.status));return;}
        const cfg=await r.json();if(!valid())return;
        if(cfg.audioTurnConfigured!==true){clear('O serviço de transcrição ainda não está disponível. Continue por texto.');return;}
        ttsReady=cfg.audioConfigured===true;
        await c.ac.audioWorklet.addModule('monofy-voice-pcm.js?v=1');
        if(!valid())return;
        const stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,noiseSuppression:true,echoCancellation:true},video:false});
        if(!valid()){stream.getTracks().forEach(t=>t.stop());return;}
        c.stream=stream;c.src=c.ac.createMediaStreamSource(stream);
        c.pcm=new AudioWorkletNode(c.ac,'monofy-pcm-recorder',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1],channelCount:1});
        c.mute=c.ac.createGain();c.mute.gain.value=0;
        c.src.connect(c.pcm);c.pcm.connect(c.mute);c.mute.connect(c.ac.destination);
        c.pcm.port.onmessage=e=>{
          if(!valid()||phase!=='recording'||!(e.data instanceof Float32Array))return;
          const limit=Math.floor(c.ac.sampleRate*15), samples=e.data.subarray(0,Math.min(e.data.length,limit-c.count));
          c.chunks.push(samples);c.count+=samples.length;if(c.count>=limit)finish();
        };
        c.pcm.onprocessorerror=()=>{if(valid())clear('O microfone foi interrompido. Tente gravar de novo.');};
        phase='recording';announce('Gravando… até 15 segundos. Nada é enviado ainda.');
        c.timer=setTimeout(finish,15000);
      }catch(e){if(valid())clear(e?.name==='NotAllowedError'?'O navegador bloqueou o microfone. Confira a permissão e tente novamente.':'Não consegui abrir o microfone. Confira o dispositivo ou escreva.');}
      finally{clearTimeout(timeout);if(!valid()&&capture===c)clear();}
    }
    function finish(){
      if(phase!=='recording'||!capture)return;
      if(!scoped(owner)){clear();return;}
      const c=capture;capture=null;stopCapture(c);current=null;
      bytes=wav(c.chunks,c.count,c.ac.sampleRate);
      if(!bytes){clear('A gravação foi curta demais. Tente novamente.');return;}
      phase='ready';previewUrl=URL.createObjectURL(new Blob([bytes],{type:'audio/wav'}));preview.src=previewUrl;
      announce('Ouça ou descarte antes de enviar. A transcrição fica nesta conversa.');
      send.focus({preventScroll:true});
    }
    function render(turn,article){
      const item=replies.find(x=>x.turn===turn);
      if(!item||!article||article.querySelector('[data-voice-playback]'))return;
      const wrapper=el('div','muc-voice-reply');wrapper.dataset.voicePlayback='true';
      const audio=el('audio','muc-voice-player');audio.preload='metadata';
      audio.src=item.url;
      const ui=player(audio,turn.role==='student'?'Sua mensagem de voz':'Resposta da Uí',()=>{
        preview.pause();for(const previous of audioPlayers)if(previous!==audio)previous.pause();
      });
      audioPlayers.add(audio);wrapper.append(ui);item.players.add(wrapper);article.querySelector('.muc-who')?.after(wrapper);
      if(wrapper.parentNode!==article)article.append(wrapper);
    }
    function queueAudio(turn,a,url){
      replies.push({turn,url,players:new Set()});
      while(replies.length>8){
        const old=replies.shift();URL.revokeObjectURL(old.url);
        for(const p of old.players){const v=p.querySelector('audio');v?.pause();audioPlayers.delete(v);p.remove();}
      }
      render(turn,a);
    }
    function saveAudio(turn,a,payload){
      if(!turn||payload?.audioStatus!=='ready'||typeof payload.audio!=='string'||payload.audio.length>1500000)return false;
      try{
        const content=Uint8Array.from(atob(payload.audio),x=>x.charCodeAt(0));
        if(!content.length)return false;
        const type=payload.mimeType==='audio/wav'?'audio/wav':'audio/mpeg';
        const url=URL.createObjectURL(new Blob([content],{type}));
        queueAudio(turn,a,url);return true;
      }catch{return false;}
    }
    async function transmit(){
      if(phase!=='ready'||!bytes||hook.busy()||!scoped(owner))return;
      if(hook.attachments()){announce('Envie ou remova os anexos antes de enviar o áudio.');return;}
      const scope=owner, token=new AbortController();current=token;
      const snapshot=hook.snapshot();if(!snapshot)return;
      const wantsAudio=ttsReady&&giveReply;
      phase='sending';preview.pause();hook.setBusy(true);announce('Uí está entendendo sua fala…');
      const valid=()=>current===token&&scoped(scope);
      // Abort whenever the chat closes or the signed-in account/project changes.
      const timeout=setTimeout(()=>token.abort(),49000);
      let answer=null,answered=false,retaining=true;
      try{
        const r=await fetch(endpoint,{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},signal:token.signal,
          body:JSON.stringify({...snapshot,action:'audio-turn',audioBase64:b64(bytes),mimeType:'audio/wav',audio:wantsAudio,stream:true})});
        if(!valid())return;
        if(!r.ok){let code;try{code=(await r.json())?.error;}catch{}if(valid())announce(handleStatus(r.status,code));return;}
        const final=await read(r,valid,item=>{
          const transcript=typeof item.transcript==='string'?item.transcript.trim().slice(0,1500):'';
          const response=typeof item.answer==='string'?item.answer.trim().slice(0,6500):'';
          if(item.noSpeech===true||!transcript){announce('Não consegui entender a gravação. Ouça ou tente gravar de novo.');return;}
          if(!response)throw Error('answer');
          retaining=false;answered=true;answer=hook.accept(transcript,response,item.draft);
          if(answer?.student&&previewUrl){queueAudio(answer.student,answer.studentArticle,previewUrl);previewUrl='';preview.removeAttribute('src');preview.load();}
          announce(wantsAudio?'Preparando o áudio da resposta…':'Resposta disponível em texto.');
        });
        if(!valid())return;
        if(answered)announce(wantsAudio?(saveAudio(answer?.turn,answer?.article,final)?'':'A resposta está no chat, mas a voz não ficou disponível.'):'');
      }catch{if(valid())announce(answered?'A resposta está no chat, mas o áudio não chegou.':'Não consegui enviar seu áudio. Você pode tentar de novo.');}
      finally{
        clearTimeout(timeout);
        if(current===token&&!scoped(scope)){clear();hook.setBusy(false);}
        else if(valid()){
          current=null;phase=retaining?'ready':'idle';if(!retaining)discardBytes();
          hook.setBusy(false);announce(live.textContent);
        }
      }
    }
    function resetScope(){
      const wasSending=phase==='sending';clear();forgetReplies();if(wasSending)hook.setBusy(false);
    }
    cancel.onclick=()=>{const sending=phase==='sending';clear(sending?'Envio cancelado.':'Gravação descartada.');if(sending)hook.setBusy(false);};
    window.addEventListener('pagehide',resetScope);
    let account=hook.account();
    window.addEventListener('monofy:account',()=>{const next=hook.account();if(account!==next){account=next;resetScope();}});
    document.addEventListener('visibilitychange',()=>{if(document.hidden&&(phase==='arming'||phase==='recording'))clear('Gravação interrompida quando você saiu da tela.');});
    dialog.addEventListener('close',()=>{clear();tidyReply();});
    paint();return {sync(){if(owner&&!scoped(owner))resetScope();else paint();},reset:resetScope,clear,render,stop:tidyReply};
  };
})();
