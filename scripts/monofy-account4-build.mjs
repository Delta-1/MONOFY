import {cp,readFile,writeFile} from 'node:fs/promises';
await cp('monofy-account-ui.js','dist/monofy-account-ui.js');
const p='dist/index.html', c='dist/ui-chat.js', sw='dist/sw.js';
const once=(s,a,b)=>{if(s.split(a).length!==2)throw Error('Ponto de conexão da conta não encontrado: '+a);return s.replace(a,()=>b);};
let html=await readFile(p,'utf8');
html=once(html,'</body>','<style>#macc [hidden]{display:none}#macc nav{margin-top:1rem;display:flex;gap:.5rem;flex-wrap:wrap}#macc nav a{padding:.6rem .85rem;display:inline-block;border-radius:.75rem;background:#6343ce;color:#fff}</style><script src="monofy-account-ui.js?v=5"></script>\n</body>');
html=html.replace(/ui-chat\.js\?v=[^"]+/,'ui-chat.js?v=account11');
await writeFile(p,html);
let chat=await readFile(c,'utf8');
chat=once(chat,"  const hasKey=()=>typeof getGeminiApiKey==='function'&&Boolean(getGeminiApiKey());",`  const personalKey=()=>typeof getGeminiApiKey==='function'&&Boolean(getGeminiApiKey());
  const useShared=()=>window.monofySharedAccount?.().sharedAi===true;
  const hasKey=()=>useShared()||personalKey();
  const researchControls=document.createElement('div');
  researchControls.hidden=true;
  const completeButton=document.createElement('button');completeButton.type='button';completeButton.className='muc-idea';completeButton.textContent='Monografia completa';completeButton.hidden=true;chat.querySelector('.muc-options').prepend(completeButton);
  const creditButton=document.createElement('button');creditButton.type='button';creditButton.className='muc-idea';creditButton.hidden=true;creditButton.onclick=()=>{close(true);window.monofyOpenCredits?.();};chat.querySelector('.muc-options').prepend(creditButton);
  let completeRequested=false;
  completeButton.onclick=()=>{if(busy)return;if(!window.monofySharedAccount?.().admin){close(true);window.monofyOpenCredits?.();return;}const title=key!=='home'?projectContext()?.title:'';if(!input.value.trim()&&title)input.value='Desenvolva uma monografia completa sobre '+title+' seguindo os materiais, objetivos e normas do projeto.';if(!input.value.trim()){input.placeholder='Informe o tema e clique em Gerar monografia completa';input.focus();return;}completeRequested=true;void ask();};
  researchControls.className='muc-card';researchControls.innerHTML='<label><input type="checkbox" data-ui-search checked> Pesquisa acadêmica automática</label><label>Termo de busca opcional <input data-ui-topic maxlength="240" placeholder="Ex.: teratógenos sistema tegumentário"></label><p>Crossref e Europe PMC. Se não indicar um termo, a Uí usa o título do trabalho e a última pergunta como consulta. Não envia os arquivos nem os trechos do editor aos índices.</p>';
  options.querySelector('.muc-options').prepend(researchControls);
  async function requestShared(prior,materials){
    const explicitFull=/\\b(monografia|trabalho)\\b.{0,80}\\b(complet[ao]|inteir[ao])\\b|\\b(complet[ao]|inteir[ao])\\b.{0,80}\\b(monografia|trabalho)\\b/i.test(prior.at(-1)?.mensagem||'');
    if(window.monofySharedAccount?.().admin&&(completeRequested||explicitFull)&&!session.completeMode){if(!window.confirm('Gerar uma monografia completa agora? Conta ADM: créditos ilimitados, sem cobrança.')){completeRequested=false;return JSON.stringify({answer:'Tudo bem. Posso continuar no modo guia quando quiser.',draft:null});}session.completeMode=true;}
    const mode=window.monofySharedAccount?.().admin&&session.completeMode?'complete':'guide';completeRequested=false;
    const previous=session.turns.findLast(t=>t.draft&&!t.manual)?.draft;
    const oldReferences=previous?.sections?.find(s=>/referências bibliográficas/i.test(s.heading))?.text||'';
    const r=await fetch('/api/monofy-ui',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({mode,turns:prior.slice(-8).map(t=>({role:t.papel==='Estudante'?'student':'assistant',text:t.mensagem})),notes:materials.trechosDaPessoa,project:materials.projetoAtual,previousDraft:JSON.stringify(previous||null).slice(0,30000),language:window.monofyUiLanguage||'en',researchQuery:useShared()&&researchControls.querySelector('[data-ui-search]').checked?(researchControls.querySelector('[data-ui-topic]').value.trim()||[materials.projetoAtual?.title||previous?.title,prior.at(-1)?.mensagem].filter(Boolean).join(' ')||'').slice(0,240):undefined}),signal:AbortSignal.timeout(mode==='complete'?290000:105000)});
    if(!r.ok){const ex=new Error('shared');ex.status=r.status;throw ex;}
    const payload=await r.json();
    try{const doc=JSON.parse(payload.text);const sources=payload.sources||[];if(sources.length||doc.draft?.sections){const bibliography=sources.map(s=>'['+s.id+'] '+s.authors+' ('+s.year+'). '+s.title+'. '+s.journal+'. '+s.url+' — '+s.database+(s.hasAbstract?' (resumo consultado)':' (metadados)')).join('\\n');doc.answer=(doc.answer||'')+'\\n\\nFontes localizadas (revise a pertinência):\\n'+(bibliography||'Nenhum registro encontrado.');if(doc.draft?.sections){const cited=sources.filter(s=>s.cited);const newRefs=cited.map(s=>'['+s.id+'] '+(s.authors||'Autoria não informada')+' ('+(s.year||'s.d.')+'). '+s.title+'. '+s.journal+'. '+s.url).join('\\n');const used=new Set([...doc.draft.sections.map(s=>s.text||'').join(' ').matchAll(/\\[(S\\d+)\\]/g)].map(m=>m[1]));const old=oldReferences.split('\\n').filter(line=>{const id=line.match(/^\\[(S\\d+)\\]/)?.[1];return id&&used.has(id)&&!cited.some(s=>s.id===id);});const refs=[...old,newRefs].filter(Boolean).join('\\n');doc.draft.sections=[...doc.draft.sections.slice(0,14),{heading:'Referências bibliográficas',text:refs||'[Nenhuma fonte localizada foi citada; revise e complete as referências.]'}];}}return JSON.stringify(doc);}catch{return payload.text;}
  }
  window.addEventListener('monofy:account',()=>{researchControls.hidden=!useShared();completeButton.hidden=!useShared();const account=window.monofySharedAccount?.();creditButton.hidden=!account?.signedIn;creditButton.textContent=account?.unlimitedCredits?'∞ Créditos · ADM':Number.isSafeInteger(account?.credits)?account.credits+' créditos · Comprar créditos':'Comprar créditos';if(chat.open)refresh();});`);
chat=once(chat,"      const value=await callAI(prompt,0,'ai_chat_assistant');","      const value=useShared()?await requestShared(prior,materials):await callAI(prompt,0,'ai_chat_assistant');");
chat=once(chat,"  settings.onclick=()=>{close(true);window.hubOpenEditor?.();if(typeof switchTab==='function')switchTab('settings');};","  settings.onclick=()=>{close(true);if(window.monofySharedAccount?.().configured){window.monofyOpenAccount?.();return;}window.hubOpenEditor?.();if(typeof switchTab==='function')switchTab('settings');};");
chat=once(chat,"    }catch(_){\n      if(job===epoch)add",`    }catch(error){
      if(job===epoch&&error?.status===429){
        const notice={'pt-BR':'A Uí está ocupada ou atingiu o limite. Tente de novo em instantes.',es:'Uí está ocupada o alcanzó el límite. Inténtalo de nuevo en unos instantes.',en:'Uí is busy or has reached its limit. Try again in a moment.',ja:'Uí は混み合っているか利用上限に達しました。少し待ってからお試しください。'};
        add({role:'assistant',text:notice[window.monofyUiLanguage]||notice.en});
      }
      else if(job===epoch)add`);
chat=once(chat,'viewport();chat.showModal();fill();refresh();','viewport();chat.showModal();fill();refresh();void window.monofyRefreshSharedAccount?.();');
await writeFile(c,chat);
let w=await readFile(sw,'utf8');
w=once(w,"self.addEventListener('fetch', (event) => {","self.addEventListener('fetch', (event) => {\n  if (new URL(event.request.url).pathname.startsWith('/api/')) return;");
w=w.replace(/ui-chat\.js\?v=[^']+/,'ui-chat.js?v=account11').replace(/(const CACHE_NAME = '[^']+)/,"$1-account11-pagamentos1");
await writeFile(sw,w.replace("'index.html',","'index.html',\n  'monofy-account-ui.js?v=5',"));
