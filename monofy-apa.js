(async()=>{
  'use strict';
  const {materialSections,explicitCover,escapeHtml,documentFormats}=await import('./monofy-apa-format.mjs?v=2');
  const $=(root,selector)=>root.querySelector(selector);
  const limits={chars:60000,bytes:130000,file:8*1024*1024,pages:80};
  const keys={title:140,student:500,professor:160,university:160,subject:140};
  let dialog;
  const element=(tag,value,cls)=>{const n=document.createElement(tag);if(value)n.textContent=value;if(cls)n.className=cls;return n;};
  function updateShortcuts(){
    const areas=[document.querySelector('#hub-screen .mu-hero'),document.querySelector('#monofy-ui-chat .muc-top')];
    for(const area of areas){
      if(!area||area.querySelector('.apa-open'))continue;
      const b=element('button','Formatar trabalho','apa-open');b.type='button';b.addEventListener('click',()=>open());
      const actions=area.querySelector('.mu-hero-actions');
      (actions||area).append(b);
    }
  }
  const hub=document.getElementById('hub-screen');
  let fromLink=new URL(location.href).searchParams.get('modelo');
  if(!['apa','formatar'].includes(fromLink))fromLink=null;
  function showLink(){
    if(!fromLink||!hub?.querySelector('.mu-hero .apa-open')||!hub.getClientRects().length)return;
    const preset=fromLink==='apa'?'apa-institucional':null;
    fromLink=null;
    const url=new URL(location.href);url.searchParams.delete('modelo');
    history.replaceState(history.state,'',url);
    void open(preset);
  }
  if(hub)new MutationObserver(()=>{updateShortcuts();showLink();}).observe(hub,{childList:true,subtree:true,attributes:true,attributeFilter:['class','hidden','style']});
  updateShortcuts();showLink();
  const syncEditor=()=>document.documentElement.classList.toggle('apa-admin',window.monofySharedAccount?.()?.admin===true);
  syncEditor();window.addEventListener('monofy:account',syncEditor);
  async function textFromFile(file){
    const ext=file.name.split('.').pop()?.toLowerCase();
    if(!['docx','pdf','txt','md'].includes(ext))throw Error('Use um arquivo Word (.docx), PDF, TXT ou Markdown.');
    if(file.size>limits.file)throw Error('O arquivo passa de 8 MB. Envie uma versão menor ou cole o texto.');
    if(ext==='docx'){
      if(!window.mammoth)throw Error('Não consegui abrir o Word agora. Cole o texto ou envie um PDF com texto selecionável.');
      return (await window.mammoth.extractRawText({arrayBuffer:await file.arrayBuffer()})).value;
    }
    if(ext==='pdf'){
      if(!window.pdfjsLib)throw Error('Não consegui abrir o PDF agora. Cole o texto ou envie em Word.');
      const task=window.pdfjsLib.getDocument({data:await file.arrayBuffer(),isEvalSupported:false});
      try{
        const pdf=await task.promise;if(pdf.numPages>limits.pages)throw Error('O PDF passa de 80 páginas. Divida em partes ou cole o texto.');
        const pages=[];let missing=0;
        for(let i=1;i<=pdf.numPages;i++){
          const page=await pdf.getPage(i), data=await page.getTextContent();
          const text=data.items.map(x=>x.str+(x.hasEOL?'\n':' ')).join('').trim();
          if(!/\p{L}/u.test(text))missing++;
          pages.push(text);
          if(pages.join('\n\n').length>limits.chars)throw Error('O texto passa de 60 mil caracteres. Não cortei nada: divida em partes.');
        }
        if(missing)throw Error(missing===pdf.numPages?'O PDF parece digitalizado. Envie o Word ou cole o texto.':'Algumas páginas do PDF não têm texto selecionável. Envie o Word ou cole o texto para não perder conteúdo.');
        return pages.join('\n\n');
      } finally {await task.destroy().catch(()=>{});}
    }
    return file.text();
  }
  async function open(preset){
    if(dialog?.open)return;
    const origin=document.activeElement;
    const d=element('dialog',null,'apa-flow');dialog=d;
    d.setAttribute('aria-labelledby','apa-flow-title');
    d.innerHTML=`<header><div><small data-step>Etapa 1 de 3</small><h2 id="apa-flow-title">Formatar trabalho</h2></div><button type="button" data-close aria-label="Fechar">×</button></header>
      <div class="apa-bubble"><img src="icon/uy-apa-avatar.webp" alt="" width="56" height="56"><p><strong>UY</strong><span data-bubble>Primeiro, escolha como sua faculdade quer o trabalho formatado.</span></p></div>
      <form novalidate>
      <section data-model>
        <fieldset class="apa-models"><legend>Escolher o modelo</legend>
          ${documentFormats.map((format,i)=>'<label><input type="radio" name="format" value="'+format.id+'" '+((preset?format.id===preset:i===0)?'checked':'')+'><span><strong>'+format.label+'</strong><small>'+format.detail+'</small></span></label>').join('')}
        </fieldset>
        <div class="apa-actions"><button class="apa-primary" type="button" data-next>Continuar</button></div>
        <button type="button" class="apa-link" data-guide>Não comecei · Desenvolver junto com a UY</button>
      </section>
      <section data-import hidden>
        <details class="apa-panel" open>
          <summary>Anexar arquivos</summary>
          <div class="apa-material-grid">
            <div data-bucket="main"><strong>Trabalho pronto</strong><button type="button" data-pick="main" class="apa-plus" aria-label="Adicionar trabalho pronto">+</button><ul></ul></div>
            <div data-bucket="support"><strong>Material de apoio</strong><button type="button" data-pick="support" class="apa-plus" aria-label="Adicionar material de apoio">+</button><ul></ul></div>
            <div data-bucket="refs"><strong>Referências bibliográficas</strong><button type="button" data-pick="refs" class="apa-plus" aria-label="Adicionar referências bibliográficas">+</button><ul></ul></div>
            <div class="apa-link-box"><strong>Links de referência</strong><button type="button" data-add-link class="apa-plus" aria-label="Adicionar link de referência">+</button><input id="apa-url" type="url" placeholder="https://…" aria-label="URL da referência"><ul data-links></ul></div>
          </div>
          <input type="file" id="apa-upload" multiple hidden accept=".docx,.pdf,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/markdown">
          <p class="apa-note">Word, PDF com texto, TXT ou Markdown. Use o + ou arraste para a categoria no computador. Até 6 arquivos de 8 MB. O importador traz texto, não reproduz imagens, tabelas nem o layout original.</p>
        </details>
        <label for="apa-material">Ou cole o texto do trabalho</label><textarea id="apa-material" rows="4" maxlength="60001" placeholder="Pode usar só o texto, só o arquivo ou os dois."></textarea>
        <details class="apa-panel"><summary>Pesquisar fontes</summary><p class="apa-note">A busca envia à Crossref só as palavras-chave que você digitar. Nenhum arquivo é enviado.</p><div class="apa-actions"><input type="search" maxlength="120" aria-label="Palavras-chave para pesquisar fontes" placeholder="Ex.: sono e aprendizagem" data-query><button type="button" data-search>Buscar</button></div><ul class="apa-sources" data-results></ul></details>
        <p class="apa-note">Ao analisar com a UY, o texto do trabalho pronto vai ao Gemini só para sugerir dados da capa e identificar partes. A UY não escreve o trabalho nesse fluxo.</p>
        <div class="apa-actions"><button class="apa-primary" type="submit">Analisar e continuar</button><button type="button" data-local>Continuar sem IA</button><button type="button" data-model-back>Voltar</button></div>
      </section><section data-review hidden>
        <p class="apa-note">Revise os dados da capa. Campos não identificados ficam em branco.</p>
        <div class="apa-fields"><label>Título<input name="title" maxlength="140" required></label><label>Participantes (nomes separados por ponto e vírgula)<input name="student" maxlength="500"></label><label>Professor(a)<input name="professor" maxlength="160"></label><label>Instituição<input name="university" maxlength="160"></label><label>Disciplina<input name="subject" maxlength="140"></label></div>
        <label class="apa-inline" data-support-option hidden><input name="includeSupport" type="checkbox">Incluir o material de apoio como apêndice</label>
        <p class="apa-note">Citações, referências e regras da instituição ainda precisam de revisão. Ao salvar, o trabalho abre no editor para ajustes e exportação.</p>
        <div class="apa-actions"><button class="apa-primary" type="submit">Salvar e continuar</button><button type="button" data-back>Voltar aos arquivos</button></div>
      </section><p data-status role="status" aria-live="polite"></p></form>`;
    document.body.append(d);
    const form=$(d,'form'),fileInput=$(d,'#apa-upload'),ta=$(d,'#apa-material'),status=$(d,'[data-status]'),model=$(d,'[data-model]'),intro=$(d,'[data-import]'),review=$(d,'[data-review]');
    let source='',hints=[],support='',refs='',links=[],busy=false,controller=null,searchController=null,chosen='main';
    const buckets={main:[],support:[],refs:[]};
    const say=msg=>status.textContent=msg;
    const stage=(step)=>{
      model.hidden=step!==1;intro.hidden=step!==2;review.hidden=step!==3;
      $(d,'[data-step]').textContent='Etapa '+step+' de 3';
      $(d,'[data-bubble]').textContent=[
        'Primeiro, escolha como sua faculdade quer o trabalho formatado.',
        'Agora, envie o trabalho pronto ou cole seu texto. Se quiser, acrescente referências e materiais de apoio.',
        'Confira os nomes e os outros dados da capa. O texto que você trouxe continua seu.'
      ][step-1];
    };
    const toggleBusy=value=>{
      busy=value;form.setAttribute('aria-busy',String(value));
      form.querySelectorAll('button,input,textarea').forEach(el=>el.disabled=value);
    };
    const renderFiles=key=>{
      const list=$(d,'[data-bucket="'+key+'"] ul');
      list.replaceChildren(...buckets[key].map((file,i)=>{
        const row=element('li'), name=element('span',file.name);
        const x=element('button','×');x.type='button';x.setAttribute('aria-label','Remover '+file.name);
        x.onclick=()=>{if(!busy){buckets[key].splice(i,1);renderFiles(key);}};
        row.append(name,x);return row;
      }));
    };
    const addFiles=(key,items)=>{
      if(busy)return;
      for(const file of items){
        if(Object.values(buckets).flat().length>=6){say('O limite é de 6 arquivos. Remova um para adicionar outro.');break;}
        if(!/\.(docx|pdf|txt|md)$/i.test(file.name)||file.size>limits.file){say('Use Word, PDF com texto, TXT ou Markdown de até 8 MB.');continue;}
        if(!buckets[key].some(item=>item.name===file.name&&item.size===file.size&&item.lastModified===file.lastModified))buckets[key].push(file);
      }
      renderFiles(key);
    };
    for(const zone of d.querySelectorAll('[data-bucket]')){
      const key=zone.dataset.bucket;
      $(zone,'[data-pick]').onclick=()=>{chosen=key;fileInput.click();};
      zone.addEventListener('dragover',e=>{e.preventDefault();if(!busy)zone.classList.add('is-drag');});
      zone.addEventListener('dragleave',()=>zone.classList.remove('is-drag'));
      zone.addEventListener('drop',e=>{e.preventDefault();zone.classList.remove('is-drag');addFiles(key,e.dataTransfer.files);});
    }
    fileInput.onchange=()=>{addFiles(chosen,fileInput.files);fileInput.value='';};
    const urlInput=$(d,'#apa-url');
    const renderLinks=()=>{
      const list=$(d,'[data-links]');list.replaceChildren(...links.map((url,i)=>{
        const row=element('li'),name=element('span',url),x=element('button','×');x.type='button';x.setAttribute('aria-label','Remover link '+(i+1));
        x.onclick=()=>{if(!busy){links.splice(i,1);renderLinks();}};row.append(name,x);return row;
      }));
    };
    function addLink(value){
      try{
        if(busy)return false;
        const url=new URL(value);
        if(url.protocol!=='https:'||url.username||url.password||url.href.length>500||links.length>=12)throw Error();
        if(!links.includes(url.href))links.push(url.href);renderLinks();return true;
      }catch{say('Use um link HTTPS válido. O limite é de 12 links.');return false;}
    }
    $(d,'[data-add-link]').onclick=()=>{if(!urlInput.value.trim()){urlInput.focus();return;}if(addLink(urlInput.value.trim())){urlInput.value='';say('Link adicionado.');}};
    urlInput.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$(d,'[data-add-link]').click();}};
    const query=$(d,'[data-query]');
    const search=async()=>{
      if(busy||searchController)return;
      const value=query.value.trim();if(value.length<5){say('Digite palavras-chave para buscar.');return;}
      const ctrl=new AbortController();searchController=ctrl;say('Buscando fontes…');
      try{
        const r=await fetch('/api/monofy-pesquisa',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query:value}),signal:AbortSignal.any([ctrl.signal,AbortSignal.timeout(10000)])});
        if(!r.ok)throw Error();
        const {results}=await r.json();
        if(!d.open)return;
        $(d,'[data-results]').replaceChildren(...(results||[]).slice(0,6).map(result=>{
          const li=element('li'), name=element('span',result.title), b=element('button','Adicionar link');
          b.type='button';b.onclick=()=>{if(addLink(result.url)){say('Fonte adicionada aos links. Revise antes de citar.');b.textContent='Adicionado';}};
          li.append(name,b);return li;
        }));
        say(results?.length?'Confira as fontes antes de adicionar.':'Não encontrei fontes para esses termos.');
      }catch{if(d.open)say('A busca não respondeu. Você pode continuar sem pesquisar.');}
      finally{searchController=null;}
    };
    $(d,'[data-search]').onclick=()=>void search();
    query.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();void search();}};
    $(d,'[data-next]').onclick=()=>{say('');stage(2);$(d,'[data-pick="main"]').focus();};
    $(d,'[data-model-back]').onclick=()=>{say('');stage(1);$(d,'[data-next]').focus();};
    const goReview=(cover,note)=>{
      for(const key of Object.keys(keys))form.elements[key].value=String(cover[key]||'').slice(0,keys[key]);
      $(d,'[data-support-option]').hidden=!support;
      stage(3);say(note);form.elements.title.focus();
    };
    async function read(useAI){
      if(busy)return;
      const typed=ta.value.trim();
      if(!typed&&!buckets.main.length){say('Cole o texto ou adicione um arquivo na categoria Trabalho pronto.');ta.focus();return;}
      if(urlInput.value.trim()){
        if(!addLink(urlInput.value.trim()))return;
        urlInput.value='';
      }
      toggleBusy(true);
      try{
        const chunks={main:[],support:[],refs:[]};
        for(const [key,files] of Object.entries(buckets)){
          for(const file of files){
            say('Lendo '+file.name+'…');
            const extracted=(await textFromFile(file)).trim();
            if(!d.open)return;
            if(!extracted)throw Error('Um dos arquivos não trouxe texto legível. Remova esse arquivo e tente novamente.');
            chunks[key].push(extracted);
          }
        }
        const material=[...chunks.main,typed].filter(Boolean).join('\n\n');
        support=chunks.support.join('\n\n');refs=[...chunks.refs,...links].join('\n\n');
        if(material.length+support.length+refs.length>limits.chars||new TextEncoder().encode(JSON.stringify(material)).length>limits.bytes)throw Error('O material excede o limite de 60 mil caracteres. Divida em partes. Nada foi cortado.');
        source=material;hints=[];
        const local=explicitCover(source);
        if(!useAI){goReview(local,'Confira a capa e preencha o que faltar.');return;}
        if(window.monofySharedAccount?.()?.signedIn!==true)await window.monofyRefreshSharedAccount?.().catch(()=>{});
        if(!d.open)return;
        if(window.monofySharedAccount?.()?.signedIn!==true){
          goReview(local,'Entre com Linky para análise por IA. Você pode continuar agora e revisar a capa manualmente.');
          return;
        }
        say('A UY está procurando os dados da capa no material…');
        controller=new AbortController();
        try{
          const response=await fetch('/api/monofy-ui',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({apaSource:source,turns:[{role:'student',text:'Identificar os dados da capa.'}],language:window.monofyUiLanguage||'pt-BR',researchEnabled:false}),signal:controller.signal});
          if(!response.ok)throw Error('analysis');
          const {cover,sectionHints}=await response.json();
          if(Array.isArray(sectionHints))hints=sectionHints;
          if(d.open)goReview({...local,...Object.fromEntries(Object.entries(cover||{}).filter(([,v])=>typeof v==='string'&&v.trim()))},'');
        }catch{
          if(d.open)goReview(local,'A análise por IA não terminou. Seu texto continua aqui; confira a capa ou volte para tentar de novo.');
        }
      }catch(error){if(d.open)say(error.message?.length<190&&/[ãçéá]|PDF|Word/.test(error.message)?error.message:'Não consegui ler o arquivo. Verifique o formato ou cole o texto.');}
      finally{controller=null;toggleBusy(false);}
    }
    $(d,'[data-local]').onclick=()=>void read(false);
    $(d,'[data-close]').onclick=()=>d.close();
    $(d,'[data-back]').onclick=()=>{say('');stage(2);ta.focus();};
    $(d,'[data-guide]').onclick=async()=>{
      d.close();
      if(document.querySelector('#monofy-ui-chat[open]'))window.monofyCloseUiGuide?.();
      await window.monofyOpenUiChat?.(false,{fromHome:true});
      const chat=document.querySelector('#monofy-ui-chat[open]'), input=chat?.querySelector('#muc-input');
      if(input){
        if(!input.value.trim())input.value='Quero desenvolver um trabalho acadêmico do zero com você. Me ajude a definir o tema e a primeira etapa.';
        input.dispatchEvent(new Event('input',{bubbles:true}));input.focus();
      }
    };
    form.onsubmit=async event=>{
      event.preventDefault();
      if(!intro.hidden){void read(true);return;}
      if(busy||review.hidden||!source)return;
      const cover=Object.fromEntries(Object.keys(keys).map(key=>[key,form.elements[key].value.trim()]));
      const title=cover.title.replace(/[<>"'&]/g,' ').replace(/\s+/g,' ').trim();
      if(!title){say('Coloque o título do trabalho para continuar.');form.elements.title.focus();return;}
      const format=documentFormats.find(option=>option.id===form.elements.format.value);
      if(!format){stage(1);say('Escolha um modelo para continuar.');return;}
      const normId=format.id;
      try{
        say('Organizando o material e preparando a capa…');toggleBusy(true);
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        if(!d.open)return;
        const justify=format.justify;
        const sections=materialSections(source,{justify,hints});
        const paragraphs=text=>text.split(/\r?\n/).filter(line=>line.trim()).map(line=>'<p style="text-align:left">'+escapeHtml(line.trim())+'</p>').join('');
        if(refs)sections.push({id:'sec-apa-'+crypto.randomUUID(),title:'Referências fornecidas · revisar',content:paragraphs(refs)});
        if(form.elements.includeSupport.checked&&support)sections.push({id:'sec-apa-'+crypto.randomUUID(),title:'Apêndice · Material de apoio',content:paragraphs(support)});
        cover.student=cover.student.replace(/;\s*/g,'\n');
        if(!sections.length)throw Error('empty');
        if(typeof window.monofyOpenFormattedMaterial!=='function')throw Error('starting');
        if(document.querySelector('#monofy-ui-chat[open]'))window.monofyCloseUiGuide?.();
        window.monofyOpenFormattedMaterial({title,sections,cover,normId});
        d.close();
      }catch{say('Não consegui abrir o novo trabalho. Seu material ainda está aqui. Tente novamente.');}finally{toggleBusy(false);}
    };
    d.addEventListener('close',()=>{controller?.abort();searchController?.abort();d.remove();if(dialog===d)dialog=null;if(origin?.isConnected&&(!intro.hidden||source===''))origin.focus({preventScroll:true});},{once:true});
    d.showModal();
  }
  window.monofyOpenApaFlow=open;
})();
