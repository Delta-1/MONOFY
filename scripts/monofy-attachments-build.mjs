import {cp,readFile,writeFile} from 'node:fs/promises';
for(const f of ['monofy-attachments.js','monofy-attachments.css'])await cp(f,'dist/'+f);
const script='dist/ui-chat.js',index='dist/index.html',sw='dist/sw.js';
const once=(s,a,b)=>{if(s.split(a).length!==2)throw Error('Anexos Uí: '+a);return s.replace(a,()=>b);};
let code=await readFile(script,'utf8');
code=once(code,"const useShared=()=>window.monofySharedAccount?.().sharedAi===true;","const useShared=()=>{const account=window.monofySharedAccount?.();return account?.sharedAi===true||account?.signedIn===true&&account?.admin===true;};");
code=once(code,"  function refresh(){", "  let attachments=null,completeFields=null,fullWriting=false;\n  function refresh(){\n    attachments?.sync();completeFields?.sync();");
code=code.replace(/status\.textContent=busy\?([^:]+):hasKey\(\)/,"status.textContent=busy?(fullWriting?'Uí está desenvolvendo a monografia completa…':$1):hasKey()");
code=once(code,"  async function ask(){\n    const message=cap(input.value,3500);",[
 "  async function ask(complete=null){",
 "    const completeTopic=useShared()&&(window.monofySharedAccount?.().admin||complete?.paid)?cap(complete?.topic,140):'';",
 "    const researchQuestion=completeTopic?cap(complete?.question,350):'';",
 "    const message=completeTopic?'Gere uma monografia completa sobre '+completeTopic+(researchQuestion?' com foco nesta pergunta de pesquisa: '+researchQuestion:'.'):cap(input.value,3500);",
 "    if(attachments?.has()&&!useShared()){attachments.say('Entre com Linky e use a IA compartilhada para enviar os anexos.');return;}",
].join('\n'));
code=once(code,"    addFirst({role:'student',text:message});input.value='';session.text='';","    const studentTurn={role:'student',text:message};attachments?.record(studentTurn);addFirst(studentTurn);\n    if(!completeTopic){input.value='';session.text='';}");
code=once(code,"    busy=true;refresh();","    busy=true;fullWriting=!!completeTopic;refresh();");
const value="      const value=useShared()?await requestShared(prior,materials):await callAI(prompt,0,'ai_chat_assistant');";
code=once(code,value,[
 "      if(useShared()){",
 "        try{materials.attachments=await attachments?.pack();}catch(e){throw Object.assign(e,{attachmentCode:e.message||'attachment_read'});}",
 "        if(job!==epoch||!chat.open)return;",
 "        materials.completeTopic=completeTopic;materials.researchQuestion=researchQuestion;materials.paid=complete?.paid;",
 "      }",
 value,
 "      if(job===epoch&&materials.attachmentsSent)attachments?.clear();if(job===epoch&&materials.paid)void window.monofyRefreshSharedAccount?.();",
].join('\n'));
code=once(code,"      if(job===epoch&&error?.status===429){",[
 "      if(job===epoch&&(error?.attachmentCode||materials.attachments?.length&&[400,413,415].includes(error?.status))){",
 "        const msg=attachments?.error(error?.attachmentCode,error?.status)||'Não foi possível ler os anexos.';",
 "        add({role:'assistant',text:msg});",
 "      }",
 "      else if(job===epoch&&['draft_incomplete','incomplete','empty'].includes(error?.code)){",
 "        add({role:'assistant',text:'Não consegui gerar o documento completo nesta tentativa. Nenhum roteiro foi entregue no lugar do trabalho. Tente enviar o pedido novamente.'});",
 "      }",
 "      else if(job===epoch&&error?.code==='credits_insufficient'){",
 "        add({role:'assistant',text:'Saldo insuficiente para a geração completa. Você pode consultar o pacote em Comprar créditos, ou continuar usando o guia gratuitamente.'});",
 "        void window.monofyRefreshSharedAccount?.();",
 "      }",
 "      else if(job===epoch&&['setup','disabled'].includes(error?.code)){",
 "        add({role:'assistant',text:'A IA compartilhada não está disponível. Confira a configuração do Gemini no painel ADM para gerar o trabalho completo.'});",
 "      }",
 "      else if(job===epoch&&error?.status===429){",
].join('\n'));
code=once(code,"if(job===epoch){pending?.remove();pending=null;busy=false;refresh();scroll();}","if(job===epoch){pending?.remove();pending=null;busy=false;fullWriting=false;refresh();scroll();}");
code=once(code,"    epoch++;session.turns=[];","    attachments?.clear();completeFields?.close();\n    epoch++;session.turns=[];");
code=once(code,"    epoch++;busy=false;pending?.remove();pending=null;","    fullWriting=false;attachments?.clear();completeFields?.close();\n    epoch++;busy=false;pending?.remove();pending=null;");
code=once(code,"    log.append(a);","    attachments?.render(turn,a);\n    log.append(a);");
const oldButton=/^  completeButton\.onclick=.*$/m;
if(!oldButton.test(code))throw Error('Anexos Uí: botão de geração mudou.');
code=code.replace(oldButton,[
 "  completeButton.onclick=()=>{",
 "    if(busy)return;",
 "    if(!window.monofySharedAccount?.().admin&&!window.monofySharedAccount?.().creditPurchasesEnabled){close(true);window.monofyOpenCredits?.();return;}",
 "    const title=key!=='home'?projectContext()?.title||'':'';",
 "    completeFields?.open(/^(?:sem título|novo trabalho|monografia)$/i.test(title)?'':title);",
 "  };",
].join('\n'));
const oldMode=code.indexOf("    if(window.monofySharedAccount?.().admin&&(completeRequested||explicitFull)");
const modeAfter=code.indexOf("    const previous=",oldMode);
if(oldMode<0||modeAfter<0)throw Error('Anexos Uí: modo de escrita mudou.');
code=code.slice(0,oldMode)+[
 "    const writing=/\\b(?:ger[ae]\\w*|escrev\\w*|desenvolv\\w*|redij\\w*|elabor\\w*|quero|write|generate|draft)\\b/i.test(prior.at(-1)?.mensagem||'');",
 "    const admin=window.monofySharedAccount?.().admin===true;",
 "    const mode=admin?'complete':'guide';",
 "    if(mode==='complete'&&(materials.completeTopic||writing)){fullWriting=true;refresh();}",
 "",
].join('\n')+code.slice(modeAfter);
code=code.replace("  let completeRequested=false;\n","");
code=once(code,"body:JSON.stringify({mode,turns:","body:JSON.stringify({mode,attachments:materials.attachments,paidGeneration:materials.paid||undefined,completeTopic:mode==='complete'||materials.paid?materials.completeTopic||undefined:undefined,researchQuestion:mode==='complete'||materials.paid?materials.researchQuestion||undefined:undefined,turns:");
code=once(code,"    if(!r.ok){const ex=new Error('shared');ex.status=r.status;throw ex;}",[
 "    if(!r.ok){",
 "      const ex=new Error('shared');ex.status=r.status;",
 "      try{const body=await r.json();if(/^attachment_[a-z_]+$/.test(body?.error||''))ex.attachmentCode=body.error;ex.code=body?.error;}catch{}",
 "      throw ex;",
 "    }",
].join('\n'));
code=once(code,"    const payload=await r.json();","    const payload=await r.json();\n    materials.attachmentsSent=Boolean(materials.attachments?.length);");
const openAnchor="    q('[data-muc-close]').focus({preventScroll:true});";
code=once(code,openAnchor,[
 "    const logoProject=()=>{",
 "      if(key==='home'||key==='conversation'||activeProjectKey()!==key||typeof monofyCurrentHistoryEntry!=='function')return null;",
 "      const project=monofyCurrentHistoryEntry();return project?.id===key?project:null;",
 "    };",
 "    if(!attachments)attachments=window.monofyMountAttachments?.(chat,form,{",
 "      enabled:()=>useShared(),busy:()=>busy,",
 "      login:()=>{close(true);window.monofyOpenAccount?.();},",
 "      canLogo:()=>!!logoProject(),",
 "      useLogo:async(file,mime,name)=>{",
 "        const project=logoProject(),id=project?.id;if(!id)return false;",
 "        if(!window.confirm('Usar o arquivo '+name+' como logotipo na capa de '+(project.title||'este projeto')+'? Ele substituirá o logotipo atual.'))return false;",
 "        const imageUrl=await new Promise((ok,fail)=>{const reader=new FileReader();reader.onload=()=>{const data=String(reader.result||'').split(',')[1];data?ok('data:'+mime+';base64,'+data):fail(Error('invalid logo'));};reader.onerror=()=>fail(Error('invalid logo'));reader.readAsDataURL(file);});",
 "        const img=new Image();img.src=imageUrl;await img.decode();",
 "        const ratio=Math.min(1,560/Math.max(img.naturalWidth,img.naturalHeight));",
 "        const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.naturalWidth*ratio));canvas.height=Math.max(1,Math.round(img.naturalHeight*ratio));",
 "        const brush=canvas.getContext('2d');if(!brush)throw Error('logo indisponível');brush.drawImage(img,0,0,canvas.width,canvas.height);",
 "        const logoUrl=canvas.toDataURL('image/png');",
 "        if(!chat.open||logoProject()?.id!==id||typeof monofyUpdateCurrentEntry!=='function'||typeof setCustomLogo!=='function')return false;",
 "        if(typeof monofyFlushPending==='function')monofyFlushPending();",
 "        if(logoProject()?.id!==id||!monofyUpdateCurrentEntry({logo:logoUrl}))return false;",
 "        setCustomLogo(logoUrl);return true;",
 "      },",
 "    });",
 "    if(!completeFields)completeFields=window.monofyMountCompleteFields?.(chat,{enabled:()=>useShared()&&(window.monofySharedAccount?.().admin===true||window.monofySharedAccount?.().creditPurchasesEnabled===true),busy:()=>busy,start:data=>{const a=window.monofySharedAccount?.();if(a?.admin){void ask(data);return;}const cost=a?.creditOffer?.cost;if(!a?.creditPurchasesEnabled||!Number.isSafeInteger(cost))return;if(a.credits<cost){close(true);window.monofyOpenCredits?.();return;}if(window.confirm('Gerar a monografia completa por '+cost+' créditos?'))void ask({...data,paid:{id:crypto.randomUUID(),cost}});}});",
 "    attachments?.sync();completeFields?.sync();",
 openAnchor,
].join('\n'));
await writeFile(script,code);
let page=once(once(await readFile(index,'utf8'),'</head>','<link rel="stylesheet" href="monofy-attachments.css?v=2">\n</head>'),'</body>','<script src="monofy-attachments.js?v=2"></script>\n</body>');
await writeFile(index,page.replace(/ui-chat\.js\?v=([^"]+)/,'ui-chat.js?v=$1-attach6'));
const worker=once(await readFile(sw,'utf8'),"  'index.html',","  'index.html',\n  'monofy-attachments.js?v=2',\n  'monofy-attachments.css?v=2',");
await writeFile(sw,worker.replace(/ui-chat\.js\?v=([^']+)/,"ui-chat.js?v=$1-attach6").replace(/(const CACHE_NAME = '[^']+)/,"$1-attach6"));

