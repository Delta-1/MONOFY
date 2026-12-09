(() => {
  'use strict';
  const stageNames={
    attachments:'Analisando os arquivos',research:'Buscando referências acadêmicas',
    outline:'Organizando o tema e os materiais',outlineRepair:'Ajustando a estrutura da monografia',chapters:'Redigindo os capítulos',chapterRepair:'Desenvolvendo os trechos que faltam',
    figures:'Organizando as figuras de apoio',assemble:'Escrevendo o resumo e a conclusão',assembleRepair:'Revisando a introdução, o resumo e a conclusão',presentation:'Montando o material da apresentação',
    nerdPlan:'Delimitando a pergunta de pesquisa',nerdSearch:'Buscando artigos em bases acadêmicas',nerdCompare:'Comparando evidências e avaliando lacunas',
    answer:'Preparando a resposta',presentationFiles:'Analisando os arquivos e montando a apresentação',
  };
  async function readReply(response,update){
    if(!response.headers.get('content-type')?.includes('application/x-ndjson'))return response.json();
    const reader=response.body.getReader(),decoder=new TextDecoder();
    let buffer='';
    try{
      for(;;){
        const {value,done}=await reader.read();
        buffer+=decoder.decode(value,{stream:!done});
        const lines=buffer.split('\n');buffer=lines.pop();
        for(const line of done?[...lines,buffer]:lines){
          if(!line.trim())continue;
          const item=JSON.parse(line);
          if(item.type==='progress'&&stageNames[item.stage]){
            update(stageNames[item.stage]+(item.total?' · '+item.done+'/'+item.total:'')+'…');
          }
          if(item.type==='result'){
            if(item.status!==200)throw Object.assign(new Error('shared'),{status:item.status,code:item.payload?.error});
            return item.payload;
          }
        }
        if(done)throw Error('stream_incomplete');
      }
    }finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
  }
  const el=(name,cls)=>{const n=document.createElement(name);if(cls)n.className=cls;return n;};
  function control(label,icon,fn){
    const b=el('button','muc-voice-control');b.type='button';b.title=label;b.setAttribute('aria-label',label);
    b.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+icon+'</svg>';
    b.onclick=fn;return b;
  }
  const icons={mic:'<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2m-7 9v3"/>',
    stop:'<rect x="6" y="6" width="12" height="12" rx="2"/>',
    send:'<path d="M12 19V5m-6 6 6-6 6 6"/>',cancel:'<path d="m6 6 12 12M18 6 6 18"/>',
  };
  const request=async(payload,signal)=>{
    const response=await fetch('/api/monofy-voice',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({...payload,language:window.monofyUiLanguage||'pt-BR'}),
      signal:AbortSignal.any([signal,AbortSignal.timeout(25000)])});
    if(!response.ok)throw Error('voice');
    return response.json();
  };
  const base64=blob=>new Promise((resolve,reject)=>{
    const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=reject;reader.readAsDataURL(blob);
  });
  async function asWav(blob){
    const Context=window.AudioContext||window.webkitAudioContext;
    const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;
    if(!Context||!Offline)return blob;
    const context=new Context();
    try{
      const input=await context.decodeAudioData(await blob.arrayBuffer());
      const length=Math.min(320000,Math.ceil(input.duration*16000));
      const offline=new Offline(1,length,16000),source=offline.createBufferSource();
      source.buffer=input;source.connect(offline.destination);source.start();
      const samples=(await offline.startRendering()).getChannelData(0);
      const bytes=new Uint8Array(44+samples.length*2),view=new DataView(bytes.buffer);
      const tag=(at,text)=>{for(let i=0;i<text.length;i++)bytes[at+i]=text.charCodeAt(i);};
      tag(0,'RIFF');view.setUint32(4,bytes.length-8,true);tag(8,'WAVE');tag(12,'fmt ');
      view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);
      view.setUint32(24,16000,true);view.setUint32(28,32000,true);view.setUint16(32,2,true);view.setUint16(34,16,true);
      tag(36,'data');view.setUint32(40,samples.length*2,true);
      for(let i=0;i<samples.length;i++)view.setInt16(44+i*2,Math.round(Math.max(-1,Math.min(1,samples[i]))*32767),true);
      return new Blob([bytes],{type:'audio/wav'});
    }catch{return blob;}
    finally{await context.close().catch(()=>{});}
  }
  function recorder(chat,form,input,hooks){
    const tray=el('div','muc-new-voice');tray.hidden=true;
    const wave=el('canvas');wave.width=260;wave.height=40;wave.setAttribute('aria-hidden','true');
    const note=el('span');note.setAttribute('role','status');
    const mic=control('Gravar áudio',icons.mic,begin);
    const stop=control('Parar e transcrever',icons.stop,()=>finish(false));
    const send=control('Transcrever e enviar',icons.send,()=>finish(true));
    const cancel=control('Descartar gravação',icons.cancel,()=>{clear();input.focus();});
    tray.append(cancel,wave,note,stop,send);form.append(tray);form.querySelector('[type=submit]').before(mic);
    const supported=Boolean(window.MediaRecorder&&navigator.mediaDevices?.getUserMedia);
    let capture=null, controller=null, version=0;
    function sync(){
      mic.hidden=!supported||!hooks.enabled();
      mic.disabled=hooks.busy()||!tray.hidden;
      form.classList.toggle('muc-recording',!tray.hidden);
    }
    function clear(){
      version++;controller?.abort();controller=null;
      if(capture){if(capture.recorder.state!=='inactive')capture.recorder.stop();release(capture);capture=null;}
      tray.hidden=true;sync();
    }
    function release(item){
      clearTimeout(item.timer);cancelAnimationFrame(item.frame);
      item.stream.getTracks().forEach(track=>track.stop());
      void item.context?.close().catch(()=>{});
    }
    function draw(item){
      const samples=new Uint8Array(256),context=wave.getContext('2d');
      if(!context)return;
      function tick(){
        item.analyser?.getByteTimeDomainData(samples);
        context.clearRect(0,0,wave.width,wave.height);context.fillStyle='#c6a9ff';
        for(let i=0;i<33;i++){
          const amplitude=item.analyser?Math.abs(samples[i*7]-128):0;
          const h=2+Math.min(35,amplitude*.65);
          context.fillRect(i*8,(40-h)/2,4,h);
        }
        item.frame=requestAnimationFrame(tick);
      }
      tick();
    }
    async function begin(){
      if(hooks.busy()||!hooks.enabled()||!tray.hidden)return;
      const job=++version;tray.hidden=false;stop.hidden=send.hidden=true;note.textContent='Abrindo microfone…';sync();cancel.focus();
      let stream;
      try{
        stream=await navigator.mediaDevices.getUserMedia({audio:true});
        if(job!==version){stream.getTracks().forEach(track=>track.stop());return;}
        const mime=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'].find(type=>MediaRecorder.isTypeSupported(type));
        const recording=new MediaRecorder(stream,mime?{mimeType:mime,audioBitsPerSecond:32000}:undefined);
        const item={stream,recorder:recording,parts:[]};capture=item;
        recording.ondataavailable=e=>{if(e.data.size)item.parts.push(e.data);};
        recording.start();
        try{
          const AudioContext=window.AudioContext||window.webkitAudioContext;
          item.context=new AudioContext();item.analyser=item.context.createAnalyser();item.analyser.fftSize=256;
          item.context.createMediaStreamSource(stream).connect(item.analyser);
        }catch{}
        draw(item);item.timer=setTimeout(()=>finish(false),20000);
        stop.hidden=send.hidden=false;note.textContent='Gravando';stop.focus();
      }catch{stream?.getTracks().forEach(track=>track.stop());clear();hooks.status('Não consegui acessar o microfone.');}
    }
    async function finish(submit){
      const item=capture;
      if(!item)return;
      capture=null;const job=version;
      stop.hidden=send.hidden=true;note.textContent='Transcrevendo áudio…';
      clearTimeout(item.timer);cancelAnimationFrame(item.frame);
      controller=new AbortController();
      try{
        await new Promise(resolve=>{item.recorder.onstop=resolve;item.recorder.stop();});
        release(item);
        if(job!==version)return;
        const blob=await asWav(new Blob(item.parts,{type:item.recorder.mimeType.split(';')[0]}));
        const audioBase64=await base64(blob);
        if(job!==version)return;
        const data=await request({action:'transcribe',mimeType:blob.type,audioBase64},controller.signal);
        if(job!==version)return;
        const transcript=String(data.transcript||'').trim();
        clear();
        if(!transcript){hooks.status('Nenhuma fala foi identificada.');return;}
        input.value=[input.value.trim(),transcript].filter(Boolean).join(' ').slice(0,input.maxLength);
        input.focus();if(submit)form.requestSubmit();
      }catch{release(item);if(job===version){clear();hooks.status('Não consegui transcrever a gravação.');}}
    }
    chat.addEventListener('close',()=>{if(!chat.open)clear();});
    sync();return {sync,clear};
  }
  function renderSpeech(article,text,automatic=false){
    const spoken=text.slice(0,1300);
    const row=el('div','muc-reply-voice'),hear=el('button','muc-edit');hear.type='button';hear.textContent='Ouvir resposta';
    row.append(hear);article.append(row);
    hear.onclick=async()=>{
      hear.disabled=true;hear.textContent='Preparando áudio…';
      try{
        const data=await request({action:'speak',text:spoken},new AbortController().signal);
        if(!data.audio)throw Error('voice');
        const audio=el('audio');audio.controls=true;audio.preload='metadata';audio.src='data:audio/mpeg;base64,'+data.audio;
        const transcript=el('details'),summary=el('summary'),body=el('p');
        summary.textContent='Transcrever';body.textContent=spoken;transcript.append(summary,body);
        if(automatic&&spoken===text)for(const message of article.querySelectorAll('.muc-message'))message.hidden=true;
        row.replaceChildren(audio,transcript);
      }catch{hear.textContent='Áudio indisponível · tentar de novo';hear.disabled=false;}
    };
    if(automatic)hear.click();
  }
  window.monofyChatStudio={readReply,recorder,renderSpeech};
})();
