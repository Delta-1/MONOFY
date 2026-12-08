import {cp,readFile,writeFile} from 'node:fs/promises';
await cp('monofy-account-ui.js','dist/monofy-account-ui.js');
const p='dist/index.html', c='dist/ui-chat.js', sw='dist/sw.js';
const once=(s,a,b)=>{if(s.split(a).length!==2)throw Error('Ponto de conexão da conta não encontrado: '+a);return s.replace(a,()=>b);};
let html=await readFile(p,'utf8');
html=once(html,'</body>','<style>#macc [hidden]{display:none}#macc nav{margin-top:1rem;display:flex;gap:.5rem;flex-wrap:wrap}#macc nav a{padding:.6rem .85rem;display:inline-block;border-radius:.75rem;background:#6343ce;color:#fff}</style><script src="monofy-account-ui.js?v=2"></script>\n</body>');
html=html.replace(/ui-chat\.js\?v=[^"]+/,'ui-chat.js?v=account8');
await writeFile(p,html);
let chat=await readFile(c,'utf8');
chat=once(chat,"  const hasKey=()=>typeof getGeminiApiKey==='function'&&Boolean(getGeminiApiKey());",`  const personalKey=()=>typeof getGeminiApiKey==='function'&&Boolean(getGeminiApiKey());
  const useShared=()=>window.monofySharedAccount?.().sharedAi===true;
  const hasKey=()=>useShared()||personalKey();
  const researchControls=document.createElement('div');
  researchControls.hidden=true;
  researchControls.innerHTML='<label><input type="checkbox" data-ui-search checked> Pesquisar artigos acadêmicos (Crossref e Europe PMC)</label><label>Termo de busca opcional <input data-ui-topic maxlength="240" placeholder="Ex.: teratógenos sistema tegumentário"></label><p>Se não indicar um termo, a Uí usa apenas sua última pergunta como consulta. Não envia os arquivos nem os trechos do editor aos índices.</p>';
  options.querySelector('.muc-options').prepend(researchControls);
  async function requestShared(prior,materials){
    const r=await fetch('/api/monofy-ui',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({turns:prior.slice(-8).map(t=>({role:t.papel==='Estudante'?'student':'assistant',text:t.mensagem})),notes:materials.trechosDaPessoa,project:materials.projetoAtual,language:window.monofyUiLanguage||'en',researchQuery:useShared()&&researchControls.querySelector('[data-ui-search]').checked?(researchControls.querySelector('[data-ui-topic]').value.trim()||prior.at(-1)?.mensagem||'').slice(0,240):undefined}),signal:AbortSignal.timeout(105000)});
    if(!r.ok){const ex=new Error('shared');ex.status=r.status;throw ex;}
    const payload=await r.json();
    try{const doc=JSON.parse(payload.text);const sources=payload.sources||[];if(sources.length||doc.draft?.sections){const bibliography=sources.map(s=>'['+s.id+'] '+s.authors+' ('+s.year+'). '+s.title+'. '+s.journal+'. '+s.url+' — '+s.database+(s.hasAbstract?' (resumo consultado)':' (metadados)')).join('\\n');doc.answer=(doc.answer||'')+'\\n\\nFontes localizadas (revise a pertinência):\\n'+(bibliography||'Nenhum registro encontrado.');if(doc.draft?.sections){const cited=sources.filter(s=>s.cited);const refs=cited.map(s=>'['+s.id+'] '+(s.authors||'Autoria não informada')+' ('+(s.year||'s.d.')+'). '+s.title+'. '+s.journal+'. '+s.url).join('\\n');doc.draft.sections=[...doc.draft.sections.slice(0,14),{heading:'Referências bibliográficas',text:refs||'[Nenhuma fonte localizada foi citada; revise e complete as referências.]'}];}}return JSON.stringify(doc);}catch{return payload.text;}
  }
  window.addEventListener('monofy:account',()=>{researchControls.hidden=!useShared();if(chat.open)refresh();});`);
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
w=w.replace(/ui-chat\.js\?v=[^']+/,'ui-chat.js?v=account8').replace(/(const CACHE_NAME = '[^']+)/,"$1-account8");
await writeFile(sw,w.replace("'index.html',","'index.html',\n  'monofy-account-ui.js?v=2',"));
