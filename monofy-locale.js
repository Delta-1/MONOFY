(() => {
  'use strict';
  const codes=['pt-BR','es','en','ja'];
  const names={'pt-BR':'Português (Brasil)',es:'Español',en:'English',ja:'日本語'};
  const ptNames={'pt-BR':'Brazilian Portuguese',es:'Spanish',en:'English',ja:'Japanese'};
  const dict=Object.fromEntries([["Idioma","Idioma","Language","言語"],["Automático","Automático","Automatic","自動"],["Opções","Opciones","Options","オプション"],["Entrar","Iniciar sesión","Sign in","ログイン"],["Créditos","Créditos","Credits","クレジット"],["Ajustes","Configuración","Settings","設定"],["O que vamos criar hoje?","¿Qué vamos a crear hoy?","What shall we create today?","今日は何を作りましょうか？"],["Converse com a Uí para transformar uma ideia em um trabalho. Você pode revisar tudo no editor quando quiser.","Conversa con Uí para convertir una idea en un trabajo. Puedes revisarlo en el editor cuando quieras.","Chat with Uí to turn an idea into a draft. You can review it in the editor whenever you like.","アイデアを文章にするためにUíと話しましょう。いつでもエディターで確認できます。"],["Comece com a Uí","Empieza con Uí","Get started with Uí","Uíを使ってみる"],["Seus projetos","Tus proyectos","Your projects","プロジェクト"],["Ferramentas manuais","Herramientas manuales","Manual tools","手動ツール"],["Novo trabalho","Nuevo trabajo","New project","新規プロジェクト"],["Colar texto","Pegar texto","Paste text","テキストを貼り付け"],["Abrir editor","Abrir editor","Open editor","エディターを開く"],["Navegação do Monofy","Navegación de Monofy","Monofy navigation","Monofyのナビゲーション"],["Início","Inicio","Home","ホーム"],["Conversar com a Uí","Conversar con Uí","Chat with Uí","Uíと話す"],["Projetos","Proyectos","Projects","プロジェクト"],["Abrir e editar","Abrir y editar","Open and edit","開いて編集"],["Drive não conectado","Drive no conectado","Drive not connected","Drive未接続"],["Seus trabalhos vão aparecer aqui.","Tus trabajos aparecerán aquí.","Your projects will appear here.","ここにプロジェクトが表示されます。"],["Seus projetos ficam salvos neste aparelho.","Tus proyectos se guardan en este dispositivo.","Your projects are saved on this device.","プロジェクトはこの端末に保存されます。"],["Voltar","Volver","Back","戻る"],["Guia de escrita acadêmica","Guía de escritura académica","Academic writing guide","アカデミックライティングガイド"],["Nova conversa","Nueva conversación","New conversation","新しい会話"],["Conversa","Conversación","Conversation","会話"],["Materiais e opções","Materiales y opciones","Materials and options","資料とオプション"],["Incluir trechos do trabalho que está aberto","Incluir fragmentos del trabajo que está abierto","Include excerpts from the open project","開いているプロジェクトの抜粋を含める"],["Fontes para esta conversa (opcional)","Fuentes para esta conversación (opcional)","Sources for this conversation (optional)","この会話の資料（任意）"],["Cole apenas os trechos e os dados das fontes que você quer usar.","Pega solo los fragmentos y los datos de las fuentes que quieras usar.","Paste only the excerpts and source details you want to use.","使いたい資料の抜粋と出典情報だけを貼り付けてください。"],["Ao enviar à Uí com Gemini, estes materiais e a conversa são compartilhados com o serviço. A Uí não abre os links nem verifica as referências automaticamente.","Al enviar a Uí con Gemini, estos materiales y la conversación se comparten con el servicio. Uí no abre enlaces ni verifica referencias automáticamente.","When you send a message to Uí with Gemini, these materials and the conversation are shared with that service. Uí does not open links or verify references automatically.","Geminiを使ってUíに送信すると、これらの資料と会話が同サービスと共有されます。Uíはリンクを開いたり出典を自動で確認したりしません。"],["Montar estrutura sem IA","Crear una estructura sin IA","Create an outline without AI","AIを使わずに構成を作る"],["Ajustes do Gemini","Configuración de Gemini","Gemini settings","Geminiの設定"],["Pesquisar fontes","Buscar fuentes","Find sources","資料を探す"],["Mensagem à Uí","Mensaje para Uí","Message to Uí","Uíへのメッセージ"],["Como posso ajudar no seu trabalho?","¿Cómo puedo ayudarte con tu trabajo?","How can I help with your project?","どんなお手伝いができますか？"],["Enviar mensagem","Enviar mensaje","Send message","メッセージを送信"],["Uí está preparando a resposta…","Uí está preparando la respuesta…","Uí is preparing a reply…","Uíが回答を準備しています…"],["Gemini não configurado. A estrutura manual e a pesquisa continuam disponíveis.","Gemini no está configurado. La estructura manual y la búsqueda siguen disponibles.","Gemini is not set up. You can still create an outline or find sources.","Geminiは未設定です。構成の作成や資料の検索は引き続き利用できます。"],["O rascunho chegou incompleto. Peça uma versão mais curta ou monte uma estrutura sem IA.","El borrador llegó incompleto. Pide una versión más breve o crea una estructura sin IA.","The draft came back incomplete. Ask for a shorter version or create an outline without AI.","下書きが途中で終わっています。短い版を依頼するか、AIを使わずに構成を作ってください。"],["Veja a estrutura abaixo e revise o que ainda falta.","Mira la estructura de abajo y revisa lo que falta.","Review the outline below and check what still needs work.","以下の構成を確認し、不足している点を見直してください。"],["Nova monografia","Nueva monografía","New monograph","新しい論文"],["Introdução","Introducción","Introduction","序論"],["Objetivos","Objetivos","Objectives","目的"],["Referencial teórico","Marco teórico","Theoretical background","理論的背景"],["Metodologia","Metodología","Methodology","研究方法"],["Considerações finais","Consideraciones finales","Concluding remarks","結論"],["[Apresente o tema, o problema de pesquisa e a relevância do trabalho.]","[Presenta el tema, el problema de investigación y la relevancia del trabajo.]","[Introduce the topic, research question, and significance of the work.]","［テーマ、研究課題、この研究の意義を示してください。］"],["[Defina o objetivo geral e os objetivos específicos.]","[Define el objetivo general y los objetivos específicos.]","[Define the overall aim and specific objectives.]","［全体の目的と個別の目標を示してください。］"],["[Organize os conceitos com base nas fontes que você consultou.]","[Organiza los conceptos a partir de las fuentes consultadas.]","[Organize key concepts using the sources you consulted.]","［参照した資料に基づいて概念を整理してください。］"],["[Explique o tipo de pesquisa, como os dados foram coletados e como serão analisados.]","[Explica el tipo de investigación, cómo se recogieron los datos y cómo se analizarán.]","[Describe the research approach, data collection, and analysis.]","［研究の種類と、データの収集・分析方法を説明してください。］"],["[Retome o problema e registre as conclusões que o material permite.]","[Retoma el problema y escribe las conclusiones que permite el material.]","[Revisit the research question and state the conclusions supported by the material.]","［研究課題を振り返り、資料から導ける結論を述べてください。］"],["Não foi possível abrir o rascunho. A prévia continua aqui.","No se pudo abrir el borrador. La vista previa sigue aquí.","Couldn’t open the draft. The preview is still here.","下書きを開けませんでした。プレビューは引き続き確認できます。"],["Você","Tú","You","あなた"],["MODELO EDITÁVEL","PLANTILLA EDITABLE","EDITABLE OUTLINE","編集可能な構成"],["RASCUNHO GERADO","BORRADOR GENERADO","GENERATED DRAFT","生成された下書き"],["{n} seções · Confira o conteúdo e as fontes antes de entregar.","{n} secciones · Revisa el contenido y las fuentes antes de entregar.","{n} sections · Check the content and sources before submitting.","{n} セクション · 提出前に内容と出典を確認してください。"],["Ver prévia do trabalho","Ver vista previa","Preview project","プレビューを表示"],["Abrir no editor","Abrir en el editor","Open in editor","エディターで開く"],["Como posso ajudar?","¿Cómo puedo ayudarte?","How can I help?","どうお手伝いできますか？"],["Conte seu tema, o tipo de trabalho e o que você já pesquisou. A Uí pode ajudar a organizar as ideias e montar um rascunho.","Cuéntame el tema, el tipo de trabajo y qué has investigado. Uí puede ayudarte a organizar las ideas y preparar un borrador.","Tell Uí your topic, the type of project, and what you’ve researched. Uí can help organize your ideas and build a draft.","テーマ、課題の種類、調べた内容を教えてください。Uíが考えを整理して下書きを作るお手伝いをします。"],["Quero começar uma monografia","Quiero empezar una monografía","I want to start a monograph","論文を書き始めたい"],["Quero fazer uma monografia sobre ","Quiero hacer una monografía sobre ","I want to write a monograph about ","次のテーマで論文を書きたい："],["Montei um esqueleto editável. Os campos entre colchetes são orientações para você preencher, não conteúdo pesquisado.","Preparé una estructura editable. Los campos entre corchetes son indicaciones para completar, no contenido investigado.","I made an editable outline. The bracketed fields are prompts to fill in, not researched content.","編集できる構成を作りました。括弧内は記入のための案内で、調査済みの内容ではありません。"],["Começar outra conversa? As mensagens desta conversa serão descartadas.","¿Empezar otra conversación? Se descartarán los mensajes de esta conversación.","Start a new conversation? Messages in this conversation will be discarded.","新しい会話を始めますか？現在の会話のメッセージは破棄されます。"],["O Gemini ainda não está configurado neste navegador. Posso montar um modelo com seções pra você começar sem IA.","Gemini aún no está configurado en este navegador. Puedo preparar una plantilla por secciones sin IA.","Gemini is not set up in this browser yet. I can give you a section-by-section outline without AI.","このブラウザーではGeminiが未設定です。AIを使わずに、章立てのひな形を作れます。"],["Uí está escrevendo","Uí está escribiendo","Uí is typing","Uíが入力中"],["Não consegui carregar a resposta. Confira a conexão ou a chave e tente de novo. Você também pode montar uma estrutura sem IA.","No pude cargar la respuesta. Comprueba la conexión o la clave y vuelve a intentarlo. También puedes crear una estructura sin IA.","I couldn’t load the reply. Check the connection or API key and try again. You can also create an outline without AI.","回答を読み込めませんでした。接続またはAPIキーを確認して再試行してください。AIなしで構成を作ることもできます。"]].map(row=>[row[0],row.slice(1)]));
  const key='monofy.interface.locale.v1';
  const zonesBR=/^(Brazil\/|America\/(Araguaina|Bahia|Belem|Boa_Vista|Campo_Grande|Cuiaba|Eirunepe|Fortaleza|Maceio|Manaus|Noronha|Porto_Acre|Porto_Velho|Recife|Rio_Branco|Santarem|Sao_Paulo)$)/i;
  const zone=()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone||'';}catch{return '';}};
  function detect(timeZone=zone(), advertised=navigator.languages?.length?navigator.languages:[navigator.language]){
    if(timeZone==='America/La_Paz')return 'es';
    if(timeZone==='Asia/Tokyo'||timeZone==='Japan')return 'ja';
    if(zonesBR.test(timeZone))return 'pt-BR';
    if(/^(US\/|Canada\/|America\/(New_York|Chicago|Denver|Phoenix|Los_Angeles|Anchorage|Toronto|Vancouver|Montreal|Edmonton|Winnipeg|Halifax|Regina|Iqaluit|St_Johns|Detroit|Boise|Juneau|Indiana\/|Kentucky\/|North_Dakota\/)|Pacific\/Honolulu)/.test(timeZone))return 'en';
    for(const value of advertised||[]){
      const lang=String(value||'').split(/[-_]/)[0].toLowerCase();
      if(lang==='pt')return 'pt-BR';
      if(codes.includes(lang))return lang;
    }
    return 'en';
  }
  let mode='auto';
  try{const saved=localStorage.getItem(key);if(codes.includes(saved))mode=saved;}catch{}
  const get=()=>mode==='auto'?detect():mode;
  function t(label,params={}){
    const idx=codes.indexOf(get()), value=idx>0?dict[label]?.[idx-1]:null;
    return String(value??label).replace(/\{([a-zA-Z0-9_-]+)\}/g,(p,k)=>String(params[k]??p));
  }
  window.monofyLocale=Object.freeze({get,set,t,detect,languageName:()=>ptNames[get()]});
  Object.defineProperty(window,'monofyUiLanguage',{get,configurable:true});
  function set(value){
    if(value!=='auto'&&!codes.includes(value))return false;
    mode=value;
    try{localStorage.setItem(key,mode);}catch{}
    render();
    window.dispatchEvent(new CustomEvent('monofy:localechange',{detail:{language:get(),mode}}));
    return true;
  }
  const textMemo=new WeakMap(), attrMemo=new WeakMap();
  function localizeText(root){
    const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;
    while((n=w.nextNode())){
      const orig=n.nodeValue;const label=orig.trim();
      const memo=textMemo.get(n);
      const base=memo&&memo.shown===orig?memo.base:(Object.hasOwn(dict,label)?label:null);
      if(base==null)continue;
      const localized=orig.replace(label,()=>t(base));
      textMemo.set(n,{base,shown:localized});
      if(localized!==orig)n.nodeValue=localized;
    }
  }
  function localizeAttrs(root){
    const attrs=['aria-label','title','placeholder'];
    for(const el of [root,...root.querySelectorAll('[aria-label],[title],[placeholder]')]){
      const mem=attrMemo.get(el)||{};
      for(const attr of attrs){
        const val=el.getAttribute(attr);
        const prev=mem[attr];
        const base=(prev?.shown===val&&prev?.base)||((val&&Object.hasOwn(dict,val))?val:null);
        if(!base)continue;
        const localized=t(base);mem[attr]={base,shown:localized};
        if(localized!==val)el.setAttribute(attr,localized);
      }
      attrMemo.set(el,mem);
    }
  }
  function createSelector(container){
    let holder=container.querySelector('.monofy-language-setting');
    if(!holder){
      holder=document.createElement('label');holder.className='monofy-language-setting';
      const title=document.createElement('span');title.className='monofy-language-label';holder.append(title);
      const select=document.createElement('select');select.className='monofy-language-select';holder.append(select);
      for(const code of ['auto',...codes]){
        const opt=document.createElement('option');opt.value=code;opt.textContent=code==='auto'?'Automático':names[code];opt.lang=code==='auto'?'pt-BR':code;select.append(opt);
      }
      select.addEventListener('change',()=>set(select.value));container.append(holder);
    }
    const select=holder.querySelector('select');const title=holder.querySelector('span');
    const label=t('Idioma'),auto=t('Automático');
    if(title.textContent!==label)title.textContent=label;
    if(select.getAttribute('aria-label')!==label)select.setAttribute('aria-label',label);
    if(select.options[0].textContent!==auto)select.options[0].textContent=auto;
    select.options[0].lang=get();select.value=mode;
  }
  const homeTargets='#hub-screen .mu-options summary,#hub-screen .mu-options button,#hub-screen .mu-hero,#hub-screen .mu-nav,#hub-screen .mu-manual,#hub-screen #mu-home-projects h2,#hub-screen #mu-home-projects .mu-empty,#hub-screen #mu-home-projects .hub-proj-card button,#hub-screen #mu-home-projects > p,#hub-screen #mu-home-projects > div:first-child';
  const chatTargets='#monofy-ui-chat .muc-top,#monofy-ui-chat .muc-tools,#monofy-ui-chat .muc-composer,#monofy-ui-chat .muc-log';
  function render(){
    document.documentElement.lang=get();
    const homeMenu=document.querySelector('#hub-screen .mu-options > div');
    if(homeMenu)createSelector(homeMenu);
    for(const el of document.querySelectorAll(homeTargets)){localizeText(el);localizeAttrs(el);}
    for(const el of document.querySelectorAll(chatTargets)){
      // Static chrome here; assistant text, user text and title/sections are never DOM-translated.
      if(!el.matches('.muc-log'))localizeText(el);
      localizeAttrs(el);
    }
  }
  let queued=false;
  const schedule=()=>{if(!queued){queued=true;queueMicrotask(()=>{queued=false;render();});}};
  const observer=new MutationObserver(schedule);
  for(const target of ['hub-screen','monofy-ui-chat']){const el=document.getElementById(target);if(el)observer.observe(el,{subtree:true,childList:true,characterData:true});}
  render();
})();
