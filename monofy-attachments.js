(() => {
  'use strict';
  const MiB=1024*1024, maxFile=2*MiB, maxTotal=3*MiB, limit=3;
  const extensions={pdf:'application/pdf',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',txt:'text/plain',md:'text/markdown',markdown:'text/markdown',pptx:'application/vnd.openxmlformats-officedocument.presentationml.presentation',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',mp3:'audio/mpeg',m4a:'audio/mp4',wav:'audio/wav',ogg:'audio/ogg',oga:'audio/ogg',opus:'audio/ogg',flac:'audio/flac',aac:'audio/aac',csv:'text/plain'};
  const accepted=new Set(Object.values(extensions));
  const allow=Object.keys(extensions).map(ext=>'.'+ext).join(',');
  const ui=(tag,cls,txt)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(txt)node.textContent=txt;return node;};
  const make=(label,cls)=>{const button=ui('button',cls,label);button.type='button';return button;};
  const mimeOf=file=>{
    const ext=String(file.name||'').split('.').at(-1)?.toLowerCase();
    const declared=String(file.type||'').toLowerCase().split(';')[0];
    if(ext==='md'||ext==='markdown'){if(!declared||['text/plain','text/markdown','application/octet-stream'].includes(declared))return 'text/markdown';return '';}
    if(extensions[ext]&&(extensions[ext].startsWith('audio/')||['csv','pptx','docx'].includes(ext)))return extensions[ext];
    if(declared&&declared!=='application/octet-stream'){
      const canon=declared==='image/jpg'?'image/jpeg':declared;
      return accepted.has(canon)&&(!extensions[ext]||extensions[ext]===canon)?canon:'';
    }
    return extensions[ext]||'';
  };
  const sizeLabel=n=>n>=MiB?(n/MiB).toFixed(1).replace('.',',')+' MB':Math.max(1,Math.ceil(n/1024))+' KB';
  const safeName=file=>String(file.name||'Anexo').replace(/[\u0000-\u001f\u007f/\\]/g,' ').trim().slice(0,120)||'Anexo';
  const encode=file=>new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>{const data=String(reader.result||'').split(',')[1];data?resolve(data):reject(Error('attachment_encoding'));};
    reader.onerror=()=>reject(Error('attachment_read'));reader.onabort=()=>reject(Error('attachment_read'));
    reader.readAsDataURL(file);
  });
  window.monofyMountAttachments=(chat,form,config)=>{
    const wrap=ui('div','mua-wrap'),plus=make('+','mua-plus');plus.setAttribute('aria-label','Adicionar ou escolher um modo');plus.setAttribute('aria-expanded','false');
    const controls=ui('div','mua-menu');controls.hidden=true;controls.setAttribute('aria-label','Anexos e modos do chat');
    const photos=make('Galeria de fotos'), files=make('Arquivos'), signin=make('Entrar com Linky');
    const nerd=make('NERD · Pesquisa aprofundada','mua-nerd-choice');
    const note=ui('p','mua-info');controls.append(nerd,photos,files,signin,note);
    const gallery=ui('input'),chooser=ui('input');
    gallery.type=chooser.type='file';gallery.multiple=chooser.multiple=true;gallery.hidden=chooser.hidden=true;
    gallery.accept='image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp';chooser.accept=allow;
    wrap.append(plus,controls,gallery,chooser);form.prepend(wrap);form.classList.add('mua-composer-enabled');
    const tray=ui('div','mua-tray');tray.hidden=true;tray.setAttribute('aria-label','Arquivos selecionados');
    const list=ui('div','mua-list'),hint=ui('p','mua-info','Ao enviar a mensagem, os anexos selecionados são processados pelo Gemini. Os arquivos não ficam salvos no histórico.');
    tray.append(list,hint);form.before(tray);
    const announce=ui('p','mua-announce');announce.setAttribute('role','status');announce.hidden=true;form.after(announce);
    const overlay=ui('div','mua-drop','Solte aqui para anexar');overlay.hidden=true;overlay.setAttribute('aria-hidden','true');chat.append(overlay);
    const sent=new WeakMap();let queue=[],drags=0;
    const say=text=>{announce.textContent=text;announce.hidden=!text;};
    function collapse(){controls.hidden=true;plus.setAttribute('aria-expanded','false');}
    function show(){sync();controls.hidden=false;plus.setAttribute('aria-expanded','true');(config.enabled()?photos:signin).focus();}
    plus.onclick=()=>controls.hidden?show():collapse();
    controls.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();collapse();plus.focus();}});
    chat.addEventListener('pointerdown',e=>{if(!wrap.contains(e.target))collapse();});
    photos.onclick=()=>{if(config.enabled()&&!config.busy())gallery.click();collapse();};
    files.onclick=()=>{if(config.enabled()&&!config.busy())chooser.click();collapse();};
    nerd.onclick=()=>{collapse();if(config.enabled()&&!config.busy())config.nerd?.();};
    signin.onclick=()=>{collapse();config.login();};
    function revoke(entry){if(entry?.preview)URL.revokeObjectURL(entry.preview);}
    function clear(){queue.forEach(revoke);queue=[];drags=0;overlay.hidden=true;draw();collapse();say('');}
    function draw(){
      tray.hidden=!queue.length;list.replaceChildren();
      for(const entry of queue){
        const chip=ui('span','mua-chip');
        if(entry.mime.startsWith('image/')){const img=ui('img','mua-image');img.alt='';img.src=entry.preview;chip.append(img);}
        else{const sym=ui('span','mua-file-mark',entry.name.split('.').at(-1).slice(0,5).toUpperCase());sym.setAttribute('aria-hidden','true');chip.append(sym);}
        const info=ui('span','mua-file-info');info.append(ui('strong','',entry.name),ui('small','',sizeLabel(entry.file.size)));
        const remove=make('×','mua-remove');remove.setAttribute('aria-label','Remover '+entry.name);remove.disabled=config.busy();
        remove.onclick=()=>{if(config.busy())return;queue=queue.filter(x=>x!==entry);revoke(entry);draw();say('Anexo removido.');plus.focus();};
        const preview=ui('a','mua-view','Visualizar');preview.href=entry.preview;preview.target='_blank';preview.rel='noopener noreferrer';preview.setAttribute('aria-label','Visualizar '+entry.name);
        chip.append(info,preview);
        if(entry.mime.startsWith('image/')&&config.canLogo?.()){
          const logo=make('Usar na capa','mua-logo');logo.disabled=config.busy();
          logo.onclick=async()=>{logo.disabled=true;try{if(await config.useLogo(entry.file,entry.mime,entry.name))say('Logotipo aplicado à capa deste projeto.');}catch{say('Não consegui aplicar esse logotipo. Confira o arquivo e o projeto aberto.');}finally{logo.disabled=config.busy();}};
          chip.append(logo);
        }
        chip.append(remove);list.append(chip);
      }
    }
    function sync(){
      nerd.hidden=!config.enabled()||!config.nerd;nerd.disabled=config.busy();
      plus.disabled=config.busy();photos.hidden=files.hidden=!config.enabled();signin.hidden=config.enabled();
      note.textContent=config.enabled()?'PDF, PPTX, DOCX, imagens, áudio e texto. Até 3 arquivos, 2 MB cada e 3 MB somados.':'Use a conta Linky com a IA compartilhada configurada para enviar anexos.';
      for(const b of list.querySelectorAll('button'))b.disabled=config.busy();
    }
    function select(items){
      if(config.busy())return;
      if(!config.enabled()){say('Entre com Linky e use a IA compartilhada configurada para anexar arquivos.');return;}
      const issues=new Set();let added=0,total=queue.reduce((n,f)=>n+f.file.size,0);
      for(const file of items){
        if(queue.length>=limit){issues.add('O limite é de 3 arquivos por mensagem.');break;}
        const mime=mimeOf(file),name=safeName(file);
        if(!mime){issues.add('Use PDF, PPTX, DOCX, imagens, áudio ou texto. Para PowerPoint antigo, salve como PPTX.');continue;}
        if(!file.size||file.size>maxFile){issues.add('Cada arquivo precisa ter até 2 MB e não pode estar vazio.');continue;}
        if(total+file.size>maxTotal){issues.add('Os arquivos juntos não podem passar de 3 MB.');continue;}
        if(queue.some(x=>x.name===name&&x.file.size===file.size&&x.file.lastModified===file.lastModified))continue;
        const preview=URL.createObjectURL(new Blob([file],{type:mime==='text/markdown'?'text/plain':mime}));
        queue.push({file,name,mime,preview});total+=file.size;added++;
      }
      draw();say([...issues,added?added+' '+(added===1?'anexo selecionado.':'anexos selecionados.'):''].filter(Boolean).join(' '));
    }
    function handle(e){select(Array.from(e.currentTarget.files||[]));e.currentTarget.value='';collapse();}
    gallery.onchange=chooser.onchange=handle;
    const hasFiles=e=>Array.from(e.dataTransfer?.types||[]).includes('Files')||Boolean(e.dataTransfer?.files?.length);
    chat.addEventListener('dragenter',e=>{if(!hasFiles(e))return;e.preventDefault();if(!config.busy()&&config.enabled()){drags++;overlay.hidden=false;}});
    chat.addEventListener('dragover',e=>{if(!hasFiles(e))return;e.preventDefault();e.dataTransfer.dropEffect=config.enabled()&&!config.busy()?'copy':'none';});
    chat.addEventListener('dragleave',e=>{if(!hasFiles(e))return;if(--drags<=0){drags=0;overlay.hidden=true;}});
    chat.addEventListener('drop',e=>{if(!hasFiles(e))return;e.preventDefault();drags=0;overlay.hidden=true;select(Array.from(e.dataTransfer.files||[]));});
    const onAccount=()=>{if(!config.enabled()&&queue.length){clear();say('Os anexos foram removidos porque a sessão foi encerrada.');}sync();};
    window.addEventListener('monofy:account',onAccount);
    chat.addEventListener('close',()=>{if(!chat.open)clear();});
    sync();
    const err=(code,status)=>{
      const messages={attachment_office:'Não consegui extrair texto desse Word ou PowerPoint. Tente exportar para PDF e anexar novamente.',attachment_type:'Um arquivo não corresponde ao formato aceito. Remova ou converta o arquivo e tente de novo.',attachment_size:'Um arquivo ultrapassou o limite. Cada arquivo pode ter até 2 MB e o total pode ter até 3 MB.',attachment_total:'Os anexos juntos ultrapassaram 3 MB.',attachment_count:'Anexe no máximo 3 arquivos por mensagem.',attachment_text:'Não consegui ler esse arquivo de texto. Experimente salvá-lo como UTF-8.',attachment_read:'Não consegui abrir um arquivo deste dispositivo. Remova e adicione-o novamente.'};
      return messages[code]||(status===413?messages.attachment_size:status===415?messages.attachment_type:'Não foi possível usar os anexos nesta mensagem. Eles continuam selecionados para você tentar de novo.');
    };
    return {
      sync,clear,error:err,say,has:()=>queue.length>0,
      record(turn){if(queue.length)sent.set(turn,queue.map(x=>x.name));},
      render(turn,article){const names=sent.get(turn);if(!names?.length)return;const group=ui('div','mua-sent');group.setAttribute('aria-label','Arquivos associados à mensagem');for(const name of names)group.append(ui('span','',name));article.append(group);},
      async pack(){if(!queue.length)return undefined;if(!config.enabled())throw Error('attachment_auth');return Promise.all(queue.map(async entry=>({name:entry.name,mime:entry.mime,data:await encode(entry.file)})));},
    };
  };
  window.monofyMountCompleteFields=(chat,config)=>{
    const panel=ui('section','mua-complete');
    panel.hidden=true;panel.setAttribute('aria-label','Preparar monografia completa');
    panel.append(ui('strong','','Preparar monografia completa'));
    const topic=ui('input'),research=ui('textarea');
    topic.maxLength=140;topic.placeholder='Ex.: Metabolismo dos lipídios';topic.required=true;
    research.maxLength=350;research.rows=2;research.placeholder='Ex.: Qual é o papel do fígado nesse processo?';
    const tl=ui('label','','Tema da monografia'),rl=ui('label','','Pergunta de pesquisa (opcional)');tl.append(topic);rl.append(research);
    const actions=ui('div','mua-complete-actions'),start=make('Confirmar e gerar'),cancel=make('Cancelar');
    actions.append(start,cancel);
    const note=ui('p','mua-info','Disponível no modo administrador. A geração pode levar alguns minutos.');
    panel.append(tl,rl,note,actions);chat.querySelector('.muc-options')?.append(panel);
    const close=()=>{panel.hidden=true;topic.value='';research.value='';};
    const sync=()=>{if(!config.enabled())close();start.disabled=config.busy();};
    function submit(){
      if(config.busy()||!config.enabled())return;
      const key=topic.value.trim();if(!key){topic.reportValidity();topic.focus();return;}
      const question=research.value.trim();close();config.start({topic:key,question});
    }
    start.onclick=submit;cancel.onclick=close;
    topic.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();submit();}});
    chat.addEventListener('close',()=>{if(!chat.open)close();});
    return {open(title){if(!config.enabled())return;panel.hidden=false;topic.value=String(title||'').slice(0,140);topic.focus();topic.select();sync();},close,sync};
  };
})();
