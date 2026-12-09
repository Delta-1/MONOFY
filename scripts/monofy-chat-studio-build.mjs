import {cp,readFile,writeFile} from 'node:fs/promises';
const assets=['monofy-chat-studio.js','monofy-chat-studio.css','monofy-presentation.js','monofy-figures.js'];
for(const f of assets)await cp(f,'dist/'+f);
const once=(source,from,to)=>{
 if(source.split(from).length!==2)throw Error('Monofy apresentações: '+from);
 return source.replace(from,()=>to);
};
const f='dist/ui-chat.js';
let code=await readFile(f,'utf8');
const edit=(from,to)=>{code=once(code,from,to);};
edit('  let attachments=null,completeFields=null,fullWriting=false;',
 `  let attachments=null,completeFields=null,fullWriting=false,recorder=null,progressText='',nerd=false;
  const studio=window.monofyChatStudio;
  const nerdChip=node('button','NERD · Pesquisa aprofundada ×','muc-nerd-chip');
  nerdChip.type='button';nerdChip.hidden=true;nerdChip.setAttribute('aria-label','Desativar modo NERD');
  form.before(nerdChip);
  function setNerd(value){
    nerd=value;nerdChip.hidden=!value;
    input.placeholder=value?'O que você quer investigar? Não inclua dados pessoais.':normalPlaceholder;
  }
  const normalPlaceholder=input.placeholder;
  nerdChip.onclick=()=>{setNerd(false);input.focus();};
  const presentationMode=message=>{
    const text=message.normalize('NFD').replace(/\\p{M}/gu,'').toLowerCase();
    if(!/\\b(?:crie|criar|gere|gerar|faca|faz|quero|preciso|monte|montar|prepare|preparar|escreva|transforme|create|generate|make|draft|haz|crea|genera|quiero)\\b/.test(text))return '';
    if(/\\b(?:monografia|monograph|tcc)\\b.{0,28}\\b(?:complet[ao]|inteir[ao]|complete)\\b/.test(text)&&/\\b(?:crie|gere|faca|elabore|escreva|quero)\\b.{0,30}\\b(?:monografia|tcc)\\b/.test(text))return '';
    const slides=/\\b(?:slides?|diapositivas?|powerpoint)\\b/.test(text);
    const script=/\\b(?:roteiro|guion|script|resumo (?:para|pra) (?:a )?apresentacao|resumen para (?:la )?presentacion)\\b/.test(text);
    return slides?(script?'package':'slides'):script?'summary':'';
  };
  function sayProgress(text){progressText=text;status.textContent='Uí · '+text;}
  window.monofyStartPresentation=()=>{
    seedPrompt('Crie slides e roteiro para apresentar '+(editorContext()?.rascunho?'este trabalho.':'o tema: '));
  };`);
edit('  function refresh(){\n    attachments?.sync();completeFields?.sync();','  function refresh(){\n    attachments?.sync();completeFields?.sync();recorder?.sync();');
edit('      body:JSON.stringify({mode,attachments:','      body:JSON.stringify({mode,progress:true,nerd:materials.nerd||undefined,presentation:materials.presentation||undefined,presentationSource:materials.presentationSource||undefined,presentationFigures:materials.presentationFigures||undefined,attachments:');
edit("    const payload=await r.json();","    const payload=await studio.readReply(r,text=>{if(materials.isCurrent())sayProgress(text);});");
edit("      doc.sourceCards=", "      doc.complete=payload.mode==='complete';\n      doc.sourceCards=");
edit('return {answer:window.monofyHumanReply','return {complete:obj?.complete===true,presentation:obj?.presentation||null,answer:window.monofyHumanReply');
edit('    attachments?.render(turn,a);',`    if(turn.draft&&turn.complete){
      const offer=node('button','Criar slides e roteiro desta monografia','muc-edit');
      offer.type='button';offer.onclick=()=>void ask({presentation:'package',draft:turn.draft});
      a.append(offer);
    }
    if(turn.presentation)window.monofyPresentation.render(turn,a,{
      close:()=>close(true),status:text=>status.textContent=text,persist,
      resolveProject(card){
        if(card.presentationProject)return card.presentationProject;
        let draft=null;
        if(card.presentationDraftToken)draft=session.turns.find(t=>t.draft?.presentationToken===card.presentationDraftToken)?.draft;
        // Old home transcripts used the last preceding draft, but did not save the link.
        else if(!Object.hasOwn(card,'presentationDraftToken')){
          const i=session.turns.indexOf(card);
          if(i>=0)draft=session.turns.slice(0,i).findLast(t=>t.draft)?.draft;
        }
        if(!draft&&card.presentationDraftToken)throw Error('O rascunho de origem não está nesta conversa. Abra o projeto original antes de gerar novos slides.');
        if(!draft)return null;
        const id=draft.id||openDraft(draft,{disabled:false},false,true);
        if(!id)throw Error('Não consegui salvar a monografia antes de abrir os slides.');
        card.presentationProject=id;
        persist();
        return id;
      },
      linkProject(id,card){
        if(!id||id===key)return;
        const prior=sessions.get(id)||restore(id);
        const linked=prior.turns.length?prior:structuredClone(session);
        const existing=linked.turns.find(t=>t.presentationId===card.presentationId);
        if(existing)existing.presentationProject=id;else linked.turns.push(structuredClone(card));
        sessions.set(id,linked);persist(id,linked);
      },
    });
    if(turn.role==='assistant'&&turn.text&&useShared())studio.renderSpeech(a,turn.text,append&&turn.audioRequested);
    attachments?.render(turn,a);`);
edit(":cap(input.value,3500);\n    if(attachments",":cap(input.value,3500)||(attachments?.has()?'Analise os arquivos anexados.':'');\n    const deep=!complete&&nerd;\n    const request=deep?'':complete?.presentation||presentationMode(message);\n    if(attachments");
edit("const message=completeTopic?", "const message=complete?.presentation?'Crie slides e roteiro para apresentar esta monografia.':completeTopic?");
edit("    if(busy||!message)return;","    if(busy||!message)return;\n    if(deep&&(!useShared()||attachments?.has())){status.textContent=!useShared()?'Entre pelo Linky e ative a IA compartilhada para usar NERD.':'Retire os anexos antes de enviar a pergunta ao modo NERD.';return;}\n    if(request&&!useShared()){status.textContent='Entre com Linky e ative a IA compartilhada para gerar apresentações.';return;}");
edit("    const job=++epoch;","    const job=++epoch;\n    progressText='';requestAbort=new AbortController();\n    if(deep)setNerd(false);");
edit("  let session,key,opener,epoch=0,busy=false,pending=null,returnHome=false;","  let session,key,opener,epoch=0,busy=false,pending=null,returnHome=false,requestAbort=null;");
edit("previousDraft:JSON.stringify(previous||null).slice(0,30000)","previousDraft:materials.presentation?undefined:JSON.stringify(previous||null).slice(0,30000)");
edit("signal:AbortSignal.timeout(mode==='complete'?290000:105000)","signal:AbortSignal.any([requestAbort.signal,AbortSignal.timeout(mode==='complete'?290000:105000)])");
edit("        try{materials.attachments=await attachments?.pack();}",`        if(attachments?.has())sayProgress('Preparando os arquivos…');
        materials.isCurrent=()=>job===epoch;
        materials.nerd=deep;
        materials.presentation=request;
        const selectedDraft=complete?.draft||session.turns.findLast(turn=>turn.draft)?.draft;
        if(request){
          materials.originDraft=selectedDraft&&(complete?.draft||!ctx?.rascunho)?selectedDraft:null;
          if(materials.originDraft)materials.originDraft.presentationToken??=crypto.randomUUID();
          materials.originProject=materials.originDraft?.id||(!materials.originDraft&&!returnHome?monofyCurrentHistoryEntry()?.id:null);
          if(!materials.originDraft&&!materials.originProject&&ctx?.rascunho&&include.checked){
            monofyFlushPending();
            saveDocumentToHistory(ctx.title||'Trabalho acadêmico',state.generatedSections,state.references,undefined,ctx.tipo);
            materials.originProject=monofyCurrentHistoryEntry()?.id;
            key=materials.originProject||key;
            sessions.set(key,session);persist();
          }
          materials.presentationFigures=selectedDraft&&(complete?.draft||!ctx?.rascunho||selectedDraft.id===key)?selectedDraft.figures?.slice(0,5):undefined;
          if(selectedDraft&&(complete?.draft||!ctx?.rascunho)){
            const budget=Math.floor(78000/selectedDraft.sections.length);
            materials.presentationSource=selectedDraft.sections.map(section=>[section.heading,section.text,...(section.subsections||[]).flatMap(part=>[part.heading,part.text])].join('\\n').slice(0,budget)).join('\\n\\n').slice(0,80000);
          }else if(ctx?.rascunho&&include.checked)materials.presentationSource=window.monofyPresentation.projectSource();
        }
        try{materials.attachments=await attachments?.pack();}`);
edit('sourceCards:parsed.sourceCards,draft:parsed.draft});',`sourceCards:parsed.sourceCards,draft:parsed.draft,
        complete:parsed.complete,presentation:window.monofyFigures.withSlides(parsed.presentation,materials.presentationFigures),
        presentationProject:materials.originProject||null,
        presentationDraftToken:materials.originDraft?.presentationToken||null,
        presentationId:parsed.presentation?.slides?.length?crypto.randomUUID():null,
        audioRequested:/\\b(?:responda|responde|mande|manda)\\b.{0,16}\\b(?:em )?[aá]udio\\b/i.test(message)});`);
edit('    fullWriting=false;attachments?.clear();completeFields?.close();','    requestAbort?.abort();setNerd(false);recorder?.clear();fullWriting=false;attachments?.clear();completeFields?.close();');
edit('    attachments?.sync();completeFields?.sync();\n    q(', `    if(!recorder)recorder=studio.recorder(chat,form,input,{enabled:useShared,busy:()=>busy,status:text=>status.textContent=text});
    input.required=false;
    attachments?.sync();completeFields?.sync();recorder.sync();
    q(`);
code=code.replace("status.textContent=busy?(fullWriting?", "status.textContent=busy?(progressText?'Uí · '+progressText:fullWriting?");
edit("      enabled:()=>useShared(),busy:()=>busy,","      enabled:()=>useShared(),busy:()=>busy,nerd:()=>{setNerd(!nerd);input.focus();},");
edit("    epoch++;session.turns=[];","    setNerd(false);epoch++;session.turns=[];");
edit("      else if(job===epoch&&['draft_incomplete'","      else if(job===epoch&&error?.code==='nerd_failed'){\n        add({role:'assistant',text:'Não consegui concluir a pesquisa aprofundada agora. Ative NERD no + e tente novamente.'});\n      }\n      else if(job===epoch&&['draft_incomplete'");
code=code.replace(/^        const notice=\{[^\n]+\};\n(?=        add\(\{role:'assistant',text:notice\[window\.monofyUiLanguage\])/m,'');
edit("        add({role:'assistant',text:notice[window.monofyUiLanguage]||notice.en});","        const notices={'pt-BR':'O Gemini atingiu o limite do provedor agora. Tente mais tarde.','es':'Gemini alcanzó temporalmente su límite de uso. Inténtalo más tarde.','en':'Gemini reached its provider limit. Try again later.','ja':'Gemini の利用上限に達しました。時間をおいてお試しください。'};\n        add({role:'assistant',text:notices[window.monofyUiLanguage]||notices['pt-BR']});");
edit("Não consegui gerar o documento completo nesta tentativa. Nenhum roteiro foi entregue no lugar do trabalho. Tente enviar o pedido novamente.","A monografia ainda não ficou pronta. Para retomar o mesmo pedido, mande “novamente”. Se você usou anexos, mantenha-os selecionados.");
edit("trigger.onclick=()=>window.monofyOpenUiChat(false);","trigger.onclick=()=>{if(!window.monofyToggleStudioChat?.(chat))window.monofyOpenUiChat(false);};");
await writeFile(f,code);
const html='dist/index.html',sw='dist/sw.js';
let page=await readFile(html,'utf8'),worker=await readFile(sw,'utf8');
page=once(page,"                <h4 class=\"text-xs font-bold text-slate-400 uppercase tracking-widest text-center pt-2\">Exportar Formato</h4>","                <button type=\"button\" onclick=\"monofyPresentation.editor()\" class=\"rounded-xl border p-3 text-sm font-bold\">Abrir editor de slides</button>\n                <button type=\"button\" onclick=\"monofyPresentation.assistant()\" class=\"rounded-xl border p-3 text-sm font-bold\">Criar slides e roteiro com a Uí</button>\n                <h4 class=\"text-xs font-bold text-slate-400 uppercase tracking-widest text-center pt-2\">Exportar Formato</h4>");
page=once(page,"                    <div class=\"relative\" id=\"slides-export-wrap\">","                    <button type=\"button\" class=\"rounded-full border px-3 py-1.5 text-xs font-bold\" onclick=\"monofyPresentation.assistant()\">Criar com a Uí</button>\n                    <button type=\"button\" class=\"rounded-full border px-3 py-1.5 text-xs font-bold\" onclick=\"monofyPresentation.notes()\">Roteiro</button>\n                    <div class=\"relative\" id=\"slides-export-wrap\">");
page=once(page,"</body>","<dialog id=\"monofy-presentation-notes\">\n    <header><h2>Notas da apresentação</h2><button type=\"button\" aria-label=\"Fechar\" onclick=\"this.closest('dialog').close()\">×</button></header>\n    <div id=\"monofy-presentation-notes-body\"></div>\n</dialog>\n<dialog id=\"monofy-graphics\">\n    <header><h2>Elementos gráficos</h2><button type=\"button\" aria-label=\"Fechar\" onclick=\"this.closest('dialog').close()\">×</button></header>\n    <div id=\"monofy-graphics-grid\"></div>\n</dialog>\n</body>");
const scripts=assets.filter(a=>a.endsWith('.js')).map(a=>'<script src="'+a+'?v=6"></script>').join('\n');
page=page.replace(/<script src="ui-chat\.js/,scripts+'\n<script src="ui-chat.js');
page=once(page,'</head>','<link rel="stylesheet" href="monofy-chat-studio.css?v=6">\n</head>');
const version=s=>s.replace(/ui-chat\.js\?v=([^"' ]+)/,'ui-chat.js?v=$1-studio-figures1-nerd2-no-caps-outline2-chapters3-projectslides1');
await writeFile(html,version(page));
worker=once(worker,"  'index.html',","  'index.html',\n"+assets.map(a=>"  '"+a+"?v=6',").join('\n'));
await writeFile(sw,version(worker).replace(/(const CACHE_NAME = '[^']+)/,'$1-studio-figures1-nerd2-no-caps-outline2-chapters3-projectslides1'));
