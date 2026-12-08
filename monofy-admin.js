(() => {
  const path='/api/monofy-admin';
  const dialog=document.createElement('dialog');
  dialog.className='monofy-admin';
  dialog.setAttribute('aria-labelledby','monofy-admin-title');
  dialog.innerHTML=`<header class="ma-heading"><div><p>MONOFY · LINKY</p><h2 id="monofy-admin-title">Administração</h2></div><button type="button" class="ma-close" aria-label="Fechar">×</button></header>
    <div class="ma-body"><p class="ma-status" role="status"></p><section hidden class="ma-metrics" aria-label="Resumo do Monofy"><article><span>Contas registradas</span><strong data-total>—</strong></article><article><span>Acessaram nos últimos 7 dias</span><strong data-active>—</strong></article><article><span>Créditos do administrador</span><strong>∞</strong><small>Para testes · limites técnicos continuam</small></article></section>
      <form hidden autocomplete="off"><h3>IA compartilhada</h3><p class="ma-help">Uma chave para a conta do Monofy. A chave fica no servidor e nunca aparece neste painel depois de salva.</p>
        <label class="ma-toggle"><input type="checkbox" name="enabled"> Ativar IA compartilhada</label>
        <label for="ma-preset">Modelo Gemini</label><select id="ma-preset"><option value="gemini-3.5-flash-lite">Gemini 3.5 Flash-Lite — econômico (padrão)</option><option value="gemini-3.6-flash">Gemini 3.6 Flash — equilibrado</option><option value="gemini-3.8-flash">Gemini 3.8 Flash — avançado</option><option value="custom">Outro modelo Gemini</option></select><label for="ma-model" data-custom-model hidden>Identificador do modelo</label><input id="ma-model" name="model" type="text" placeholder="gemini-..." pattern="gemini-[a-z0-9.\\-]{3,80}" maxlength="87" hidden required><p class="ma-help">A escolha vale para toda a Uí compartilhada. Modelos disponíveis dependem da sua chave e do plano Google.</p>
        <label for="ma-key">Nova chave de API</label><input id="ma-key" name="apiKey" type="password" autocomplete="new-password" maxlength="512" spellcheck="false" autocapitalize="off">
        <p class="ma-help ma-key-state"></p><button type="button" data-verify>Verificar chave e modelo</button><button type="submit" class="ma-primary">Salvar configuração</button><p class="ma-help" data-ready></p>
      </form>
      <section hidden class="ma-users"><h3>Usuários e créditos</h3><p class="ma-help">Ajustes manuais de teste. Este painel não realiza cobranças.</p><p class="ma-help ma-count"></p><p class="ma-help" data-credit-state></p><div class="ma-scroll"><table><thead><tr><th scope="col">Nome</th><th scope="col">E-mail da conta</th><th scope="col">Último acesso Linky</th><th scope="col">Créditos</th></tr></thead><tbody></tbody></table></div><nav class="ma-pages" aria-label="Páginas de usuários"><button type="button" class="ma-prev">Anterior</button><span class="ma-page" aria-live="polite"></span><button type="button" class="ma-next">Próxima</button></nav></section>
    </div>`;
  document.body.append(dialog);
  const q=s=>dialog.querySelector(s);
  const form=q('form'), users=q('.ma-users'), status=q('.ma-status');
  const enabled=q('[name=enabled]'), model=q('[name=model]'), key=q('[name=apiKey]');
  const preset=q('#ma-preset'), customLabel=q('[data-custom-model]');
  const defaultModel='gemini-3.5-flash-lite';
  const selectModel=value=>{model.value=value||defaultModel;preset.value=Array.from(preset.options).some(o=>o.value===model.value)?model.value:'custom';model.hidden=customLabel.hidden=preset.value!=='custom';};
  preset.onchange=()=>{if(preset.value==='custom'){model.hidden=customLabel.hidden=false;model.focus();}else selectModel(preset.value);};
  const verify=q('[data-verify]'), submit=q('[type=submit]'), rows=q('tbody');
  const prev=q('.ma-prev'), nextPage=q('.ma-next');
  let offset=0;
  let saved=null, active=null, revision=0, trigger=null, pendingCredit=false;
  const message=(text,kind='')=>{status.textContent=text;status.dataset.kind=kind;};
  const clear=()=>{saved=null;form.hidden=users.hidden=q('.ma-metrics').hidden=true;enabled.checked=false;selectModel(defaultModel);key.value='';rows.replaceChildren();};
  function prettyDate(value){
    const x=new Date(value||NaN);
    if(!Number.isFinite(x.valueOf()))return '—';
    return new Intl.DateTimeFormat(document.documentElement.lang||'pt-BR',{dateStyle:'short',timeStyle:'short'}).format(x);
  }
  function display(data){
    if(!data||typeof data.enabled!=='boolean'||typeof data.configured!=='boolean'||typeof data.model!=='string'||!Array.isArray(data.users))throw Error('invalid');
    saved={configured:data.configured,hasMore:data.hasMore===true};
    enabled.checked=data.enabled;
    enabled.disabled=!data.ready;
    q('[data-ready]').textContent=data.ready?'':'A chave pode ser verificada e salva agora. A ativação coletiva está temporariamente bloqueada na configuração do servidor.';
    selectModel(data.model);
    key.value='';
    q('.ma-key-state').textContent=data.configured?'Já existe uma chave salva. Deixe em branco para mantê-la.':'Nenhuma chave configurada. Informe uma nova para habilitar.';
    form.hidden=users.hidden=q('.ma-metrics').hidden=false;
    const format=new Intl.NumberFormat('pt-BR');
    q('[data-total]').textContent=Number.isSafeInteger(data.stats?.registered)?format.format(data.stats.registered):'—';
    q('[data-active]').textContent=Number.isSafeInteger(data.stats?.active7d)?format.format(data.stats.active7d):'—';
    q('[data-credit-state]').textContent=data.creditsReady?'':'Os ajustes de saldo estarão disponíveis após a atualização do banco.';
    const list=data.users.slice(0,50);
    q('.ma-page').textContent='Página '+(Math.floor(offset/50)+1);
    prev.disabled=offset===0;
    nextPage.disabled=!saved.hasMore;
    q('.ma-pages').hidden=offset===0&&!saved.hasMore;
    q('.ma-count').textContent=list.length===0?'Nenhuma conta registrada.':list.length+' '+(list.length===1?'conta exibida.':'contas exibidas.');
    const items=list.map(user=>{
      const tr=document.createElement('tr');
      for(const value of [user?.displayName||'—',user?.email||'—',prettyDate(user?.lastSeenAt)]){
        const td=document.createElement('td');td.textContent=String(value);tr.append(td);
      }
      const td=document.createElement('td');tr.append(td);
      if(user?.unlimited){const badge=document.createElement('span');badge.className='ma-badge';badge.textContent='Ilimitados · ADM';td.append(badge);}
      else if(data.creditsReady&&Number.isSafeInteger(user?.credits)&&/^[0-9a-f]{64}$/.test(user?.subject||'')){
        const control=document.createElement('div');control.className='ma-credit';
        const credit=document.createElement('input');credit.type='number';credit.min='0';credit.max='1000000';credit.step='1';credit.required=true;credit.inputMode='numeric';credit.value=String(user.credits);
        credit.setAttribute('aria-label','Créditos de '+(user.displayName||user.email||'conta'));
        const save=document.createElement('button');save.type='button';save.textContent='Salvar saldo';
        let current=user.credits;
        save.onclick=async()=>{
          if(pendingCredit||active||!credit.reportValidity()||credit.valueAsNumber===current)return;
          pendingCredit=true;save.disabled=true;credit.disabled=true;
          const next=credit.valueAsNumber, id=revision;
          message('Ajustando saldo…');
          try{
            const res=await fetch(path,{method:'POST',cache:'no-store',credentials:'same-origin',redirect:'error',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(9000),body:JSON.stringify({action:'setCredits',subject:user.subject,expected:current,credits:next})});
            if(!dialog.open||id!==revision)return;
            if(res.status===409){await request(null,offset);if(dialog.open)message('O saldo mudou em outra sessão. Confira antes de ajustar novamente.','error');return;}
            if([401,403].includes(res.status)){clear();message(errors[res.status],'error');return;}
            if(!res.ok)throw Error('credit');
            const payload=await res.json();
            if(payload.credits!==next)throw Error('credit');
            current=payload.credits;credit.value=String(current);
            message('Saldo atualizado.','ok');
          }catch{if(dialog.open&&id===revision)message('Não foi possível confirmar o ajuste. Confira o saldo antes de tentar novamente.','error');}
          finally{pendingCredit=false;save.disabled=false;credit.disabled=false;}
        };
        control.append(credit,save);td.append(control);
      }else td.textContent='—';
      return tr;
    });
    rows.replaceChildren(...items);
  }
  const errors={
    401:'Entre com sua conta Linky para acessar a administração.',
    403:'A administração está disponível somente para a conta proprietária.',
    503:'A administração ainda não está conectada ao servidor do Monofy.',
    429:'Muitas tentativas. Aguarde um pouco e tente novamente.'
  };
  async function request(data, nextOffset=0){
    active?.abort();
    active=new AbortController();
    const id=++revision;
    const write=!!data, testing=data?.verifyOnly===true;
    verify.disabled=submit.disabled=prev.disabled=nextPage.disabled=true; form.setAttribute('aria-busy','true');
    message(testing?'Consultando o Google…':write?'Salvando configuração…':'Verificando acesso administrativo…');
    try{
      const res=await fetch(write?path:path+'?offset='+nextOffset,{method:write?'POST':'GET',cache:'no-store',credentials:'same-origin',redirect:'error',
        headers:{Accept:'application/json',...(write?{'Content-Type':'application/json'}:{})},
        ...(write?{body:JSON.stringify(data)}:{}),signal:active.signal});
      if(!dialog.open||id!==revision)return;
      if(!res.ok){
        const failure=await res.json().catch(()=>({}));
        const reasons={activation_not_ready:'Ativação coletiva ainda indisponível. Desmarque ativar e salve a chave primeiro.',storage_unconfirmed:'O banco não confirmou o salvamento. Tente novamente.',missing_key:'Informe uma chave para verificar.',key_rejected:'O Google rejeitou a chave (401/403). Verifique as permissões no AI Studio.',model_unavailable:'O modelo não está disponível para esta chave. Escolha outro.',provider_quota:'Limite do Google atingido. Tente novamente depois.',key_or_model_invalid:'O Google não reconheceu a chave ou o modelo.',invalid_key:'Formato inválido de chave.',invalid_settings:'Confira o formato da chave e do modelo.',provider_unavailable:'Não foi possível consultar o Google. Tente novamente.'};
        if([401,403].includes(res.status))clear();
        message(reasons[failure.error]||errors[res.status]||(write?'Não foi possível salvar a configuração.':'Não foi possível carregar o painel.'),'error');
        return;
      }
      const payload=await res.json();
      if(!dialog.open||id!==revision)return;
      if(testing){message(payload.verified?'Chave reconhecida pelo Google e modelo disponível. Clique em Salvar configuração.':'Não foi possível confirmar a chave.',payload.verified?'ok':'error');return;}
      offset=write?0:nextOffset;
      display(payload);
      if(write)await window.monofyRefreshSharedAccount?.();
      message(write?'Configuração salva com sucesso. Se uma chave foi informada, o Google confirmou o acesso ao modelo.':'Acesso administrativo confirmado.',write?'ok':'');
    }catch(_){
      if(dialog.open&&id===revision)message(write?'Não foi possível confirmar o salvamento. Abra o painel novamente para conferir.':'Não foi possível verificar o acesso. Por segurança, os dados continuam ocultos.','error');
    }finally{if(id===revision){active=null;verify.disabled=submit.disabled=false;prev.disabled=offset===0;nextPage.disabled=!saved?.hasMore;form.removeAttribute('aria-busy');}}
  }
  prev.onclick=()=>{if(!prev.disabled)void request(null,Math.max(0,offset-50));};
  nextPage.onclick=()=>{if(!nextPage.disabled)void request(null,offset+50);};
  verify.onclick=()=>{if(!saved||verify.disabled||!form.reportValidity())return;const apiKey=key.value.trim();void request({verifyOnly:true,enabled:false,model:model.value.trim(),...(apiKey?{apiKey}:{})});};
  form.addEventListener('submit',e=>{
    e.preventDefault(); if(!saved||submit.disabled)return;
    const nextKey=key.value.trim();
    const next={enabled:enabled.checked,model:model.value.trim()};
    if(next.enabled&&!saved.configured&&!nextKey){message('Informe a chave antes de ativar a IA.','error');key.focus();return;}
    if(nextKey)next.apiKey=nextKey;
    void request(next);
  });
  q('.ma-close').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{
    active?.abort();active=null;revision++;clear();trigger?.focus({preventScroll:true});
  });
  window.monofyOpenAdmin=()=>{
    if(dialog.open)return;
    trigger=document.activeElement;
    clear();dialog.showModal();q('.ma-close').focus();void request();
  };
})();

