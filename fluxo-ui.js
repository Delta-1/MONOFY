(() => {
  const id = key => document.getElementById(key);
  if (id('mw-wizard')) return;
  const mk = (tag, label, cls) => { const el=document.createElement(tag); if(label)el.textContent=label;if(cls)el.className=cls;return el; };
  const sampleLimit = 3000, totalLimit = 15000;
  let step=0, generation=0, materials=[], opener, pending=false, project=null;
  let activeNoteId=null;
  const noteKey=docId=>'monofy-classic-notes-v1:'+docId;
  const readNote=docId=>{try{return docId?(localStorage.getItem(noteKey(docId))||''):'';}catch{return '';}};
  const saveNote=(docId,value)=>{if(value)localStorage.setItem(noteKey(docId),value);else localStorage.removeItem(noteKey(docId));};
  window.monofySelectResearchProject=docId=>{activeNoteId=docId||null;};
  window.monofyDeleteResearchNotes=docId=>{if(activeNoteId===docId)activeNoteId=null;try{saveNote(docId,'');}catch{}};
  const wizard=mk('dialog',null,'mw');
  wizard.id='mw-wizard';wizard.setAttribute('aria-labelledby','mw-title');
  wizard.innerHTML=`<form><header><div><p id="mw-count"></p><h2 id="mw-title" tabindex="-1"></h2></div><button type="button" class="mw-close" aria-label="Fechar preparação">×</button></header>
  <progress max="4" value="1" aria-label="Progresso"></progress>
  <div class="mw-content">
    <section data-step="0"><label>Tipo de trabalho<select id="mw-type"><option>Monografia</option><option>Investigação acadêmica</option><option>Revisão bibliográfica</option><option>Relatório acadêmico</option><option>Outro trabalho acadêmico</option></select></label><label>Tema ou título provisório<input id="mw-topic" maxlength="100" required placeholder="Ex.: Teratógenos e sistema tegumentar"></label><label>Número aproximado de páginas<input id="mw-pages" type="number" inputmode="numeric" min="1" max="250" placeholder="Opcional"></label><p class="mw-help">A quantidade é uma meta, não um limite na exportação.</p></section>
    <section data-step="1" hidden><label>Nome dos integrantes<textarea id="mw-authors" rows="3" maxlength="600" placeholder="Um nome por linha"></textarea></label><label>Instituição<input id="mw-school" maxlength="120" placeholder="Opcional"></label><label>Disciplina<input id="mw-subject" maxlength="100" placeholder="Opcional"></label><label>Professor(a) ou orientador(a)<input id="mw-teacher" maxlength="120" placeholder="Opcional"></label></section>
    <section data-step="2" hidden><label>O que você já escreveu<textarea id="mw-draft" rows="5" maxlength="100000" placeholder="Cole seu rascunho aqui para abrir no editor"></textarea></label><label>Notas e fontes da pesquisa<textarea id="mw-refs" rows="3" maxlength="6000" placeholder="Links, autores, títulos, páginas de livros ou trechos"></textarea></label><label>Arquivos de apoio<input id="mw-files" type="file" accept=".pdf,.docx,.txt,.md" multiple></label><ul id="mw-files-list"></ul><p class="mw-help">PDF com texto selecionável, DOCX ou texto. PDFs escaneados precisam de transcrição. Os anexos ficam nesta sessão; só trechos são enviados ao Gemini quando você usar a Uí.</p></section>
    <section data-step="3" hidden><dl id="mw-review"></dl><p class="mw-help">O editor abre com seus dados e o texto que você colou. Depois, você escolhe se quer continuar com a Uí ou editar por conta própria.</p></section>
  </div>
  <p id="mw-alert" role="status"></p><footer><button data-back type="button">Voltar</button><button class="mw-primary" type="submit">Continuar</button></footer></form>`;
  document.body.append(wizard);
  const notes=mk('dialog',null,'mw');
  notes.setAttribute('aria-labelledby','mw-notes-title');
  notes.innerHTML='<form><header><h2 id="mw-notes-title">Notas da pesquisa</h2></header><label>Fontes, páginas e trechos<textarea rows="7" maxlength="6000" id="mw-notes-text"></textarea></label><p class="mw-help">As notas ficam neste navegador. Não entram na bibliografia nem no arquivo exportado.</p><p role="status" id="mw-notes-status"></p><footer><button type="button" data-mw-close>Fechar</button><button type="submit" class="mw-primary">Salvar notas</button></footer></form>';
  document.body.append(notes);
  const openNotes=mk('button','Notas da pesquisa','mw-open-notes');
  openNotes.type='button';
  id('raw-text')?.before(openNotes);
  let openedFor=null;
  openNotes.onclick=()=>{
    if(!activeNoteId){if(typeof showError==='function')showError('Abra um projeto salvo ou escolha Novo trabalho para guardar suas notas.');return;}
    openedFor=activeNoteId;
    id('mw-notes-text').value=readNote(openedFor);
    id('mw-notes-status').textContent='';
    notes.showModal();
    id('mw-notes-text').focus();
  };
  notes.querySelector('[data-mw-close]').onclick=()=>notes.close();
  notes.querySelector('form').onsubmit=e=>{
    e.preventDefault();
    if(!openedFor||openedFor!==activeNoteId)return;
    try{saveNote(openedFor,id('mw-notes-text').value.trim());notes.close();}
    catch{id('mw-notes-status').textContent='Não foi possível guardar as notas neste navegador.';}
  };
  const form=wizard.querySelector('form'), back=wizard.querySelector('[data-back]'), next=wizard.querySelector('[type=submit]');
  const read=(name)=>id('mw-'+name).value.trim(), say=(val)=>id('mw-alert').textContent=val;
  const panel=(i)=>wizard.querySelector('[data-step="'+i+'"]');
  const titles=['Comece pelo trabalho','Quem está escrevendo?','Junte sua pesquisa','Revise antes de abrir'];
  function listFiles(){
    const list=id('mw-files-list');list.replaceChildren();
    for(const file of materials){
      const item=mk('li'),rm=mk('button','Remover');rm.type='button';rm.setAttribute('aria-label','Remover '+file.name);
      rm.onclick=()=>{materials=materials.filter(f=>f!==file);listFiles();};
      item.append(mk('span',file.name+(file.clipped?' (trecho)':'')),rm); list.append(item);
    }
  }
  function page(to){
    step=to; wizard.querySelectorAll('[data-step]').forEach((el,i)=>{el.hidden=i!==step;el.inert=i!==step;});
    id('mw-count').textContent='Etapa '+(step+1)+' de 4';
    id('mw-title').textContent=titles[step];wizard.querySelector('progress').value=step+1;
    back.hidden=step===0;next.textContent=step===3?'Abrir no editor':'Continuar';
    if(step===3){
      const items=[['Trabalho',read('type')],['Tema',read('topic')],['Meta',read('pages')?read('pages')+' páginas':'Sem meta'],['Integrantes',read('authors')||'Não informados'],['Materiais',[read('draft')&&'rascunho',read('refs')&&'referências',materials.length&&materials.length+' arquivo(s)'].filter(Boolean).join(', ')||'Nenhum']];
      id('mw-review').replaceChildren(...items.flatMap(([a,b])=>[mk('dt',a),mk('dd',b)]));
    }
    if(wizard.open){id('mw-title').focus();wizard.querySelector('.mw-content').scrollTop=0;}
  }
  window.monofyNovoTrabalho=()=>{
    if(wizard.open)return;
    opener=document.activeElement;say('');page(step);wizard.showModal();id('mw-title').focus();
  };
  wizard.querySelector('.mw-close').onclick=()=>wizard.close();
  wizard.addEventListener('close',()=>{generation++;pending=false;next.disabled=false;id('mw-files').value='';if(!offer.open)opener?.focus();});
  back.onclick=()=>{if(step>0){say('');page(step-1);}};
  id('mw-files').onchange=async()=>{
    const batch=Array.from(id('mw-files').files);
    id('mw-files').value='';if(!batch.length||pending)return;
    const current=++generation; pending=true;next.disabled=true;say('Lendo os arquivos no navegador…');
    const warnings=[];
    for(const f of batch.slice(0,5)){
      if(current!==generation) return;
      if(materials.length===5){warnings.push('Limite de 5 arquivos.');break;}
      if(!/\.(pdf|docx|txt|md)$/i.test(f.name)||f.size>8*1024*1024){warnings.push(f.name+': tipo inválido ou maior que 8 MB.');continue;}
      try {
        const type=f.name.split('.').pop().toLowerCase();
        let raw;
        if(type==='pdf'){
          const pdf=await pdfjsLib.getDocument({data:await f.arrayBuffer(),isEvalSupported:false}).promise;
          const parts=[];
          try{
            for(let i=1;i<=Math.min(pdf.numPages,20);i++){
              const content=await (await pdf.getPage(i)).getTextContent();
              const t=content.items.map(x=>x.str).join(' ').trim();
              if(t)parts.push('[Página '+i+'] '+t);
              if(parts.join('\n').length>=sampleLimit)break;
            }
            raw=parts.join('\n');
          } finally { await pdf.destroy(); }
        } else if(type==='docx') {
          raw=(await mammoth.extractRawText({arrayBuffer:await f.arrayBuffer()})).value;
        } else raw=await f.text();
        const output=String(raw||'').trim();
        if(current!==generation) return;
        if(!output){warnings.push(f.name+': sem texto legível.');continue;}
        materials.push({name:f.name,text:output.slice(0,sampleLimit),clipped:type==='pdf'||output.length>sampleLimit});
        listFiles();
      } catch {warnings.push(f.name+': não foi possível ler o arquivo.');}
    }
    if(current!==generation)return;
    pending=false;next.disabled=false;
    if(batch.length>5)warnings.push('Use até 5 arquivos.');
    say(warnings.join(' ')||'Material pronto.');
  };
  const offer=mk('dialog',null,'mw mw-offer');
  offer.setAttribute('aria-labelledby','mw-offer-title');
  offer.innerHTML='<div><header><div><p>Seu trabalho está aberto</p><h2 id="mw-offer-title">Desenvolver com a Uí?</h2></div></header><div class="mw-content"><p>A Uí usa trechos do trabalho e das referências para entender onde você parou, sugerir ajustes e fazer uma pergunta por vez. Você decide o que entra no documento.</p><p class="mw-help">Nada é enviado ao Gemini até você enviar uma mensagem no chat.</p></div><footer><button type="button" data-own>Editar por conta própria</button><button class="mw-primary" type="button" data-ui>Desenvolver com a Uí</button></footer></div>';
  document.body.append(offer);
  offer.querySelector('[data-own]').onclick=()=>offer.close();
  offer.querySelector('[data-ui]').onclick=()=>{offer.close();window.monofyOpenUiGuide?.(true);};
  const cleanTitle=s=>s.replace(/[<>&"']/g,' ').trim().replace(/\s+/g,' ').slice(0,100);
  const paragraph=text=>'<p>'+escapeHtmlForImport(text)+'</p>';
  form.addEventListener('submit',e=>{
    e.preventDefault();if(pending)return;
    if(step===0 && !cleanTitle(read('topic'))){say('Escreva um tema para continuar.');id('mw-topic').focus();return;}
    if(step<3){say('');page(step+1);return;}
    let unsavedNoteId=null;
    try{
      const title=cleanTitle(read('topic'));
      if(!title){page(0);say('Escreva um tema para continuar.');return;}
      const data={title,tipo:read('type'),paginas:read('pages'),materiais:materials.map(f=>({arquivo:f.name,trecho:f.text}))};
      const fields=['title','student','university','subject','professor','faculty','career','city','year'];
      const cover=[title,read('authors'),read('school'),read('subject'),read('teacher'),'','','',String(new Date().getFullYear())];
      state.generatedSections.forEach(s=>{
        if(document.querySelector('.apa-content[data-section-id="'+CSS.escape(s.id)+'"]'))syncSectionFromDOM(s.id);
      });
      const sectionId='sec-prep-'+crypto.randomUUID();
      const draft=read('draft').replace(/\r\n?/g,'\n');
      const sections=[{id:sectionId,title:draft?'Rascunho':'Introdução',content:draft?draft.split(/\n+/).filter(Boolean).map(paragraph).join(''):'<p><br></p>'}];
      unsavedNoteId='doc-prep-'+crypto.randomUUID();
      if(read('refs'))saveNote(unsavedNoteId,read('refs'));
      for(const [i,key] of fields.entries()) id('in-'+key).value=cover[i];
      id('raw-text').value='';state.uploadedContextText='';id('uploaded-files-list').replaceChildren();
      state.generatedSections=sections;state.references=[];state.lastFocusedSectionId=null;state.lastFocusedPageKey=null;state.currentDocWatermarkRemoved=false;
      state.slides=[newSlideObj('cover')];state.activeSlideId=state.slides[0].id;
      saveDocumentToHistory(title,sections,[],unsavedNoteId);
      project={id:unsavedNoteId,data};
      if(typeof monofyUpdateCurrentEntry==='function')monofyUpdateCurrentEntry({academicSetup:data});
      unsavedNoteId=null;
      window.hubOpenEditor();updateCoverPage();renderSections();updateWatermarkButtonUI();syncWatermarkRemovedClass();resetAssistantChat();
      for(const type of ['word','pdf','txt'])id('btn-export-'+type).disabled=false;
      wizard.close();form.reset();materials=[];listFiles();page(0);
      requestAnimationFrame(()=>{checkAllSectionsOverflow();offer.showModal();});
    } catch (error){if(unsavedNoteId)window.monofyDeleteResearchNotes(unsavedNoteId);console.error('Monofy: preparação',error);say('Não consegui salvar o trabalho. Confira o armazenamento do navegador e tente novamente.');}
  });
  window.monofyUiContext=()=>{
    if (!id('app-screen')|| id('app-screen').classList.contains('pointer-events-none') || id('app-screen').classList.contains('hidden-state'))return null;
    const blocks=Array.from(document.querySelectorAll('#generated-content .apa-content'));
    const draft=blocks.map(el=>el.innerText).join('\n').trim();
    const refs=readNote(activeNoteId).slice(0,4500);
    const entry=typeof monofyCurrentHistoryEntry==='function'?monofyCurrentHistoryEntry():null;
    const setup=entry?.academicSetup||(project&&project.id===activeNoteId?project.data:null);
    let d={title:id('in-title').value,tipo:setup?.tipo||entry?.type||'Monografia',paginas:setup?.paginas||'',disciplina:id('in-subject')?.value||'',instituicao:id('in-university')?.value||'',rascunho:draft.slice(0,18000),referencias:refs};
    if(setup){
      let available=totalLimit-d.rascunho.length-refs.length;
      d={...setup,...d,referencias:refs,materiais:(setup.materiais||[]).map(x=>{
        const trecho=x.trecho.slice(0,Math.max(0,available));available-=trecho.length;return {arquivo:x.arquivo,trecho};
      }).filter(x=>x.trecho)};
    }
    return d;
  };
  window.monofyUiContextKey=()=>{
    try{return (typeof monofyOpenHistoryId!=='undefined'&&monofyOpenHistoryId)||activeNoteId||'';}catch{return '';}
  };
})();

