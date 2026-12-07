(function () {
  'use strict';
  const byId=id=>document.getElementById(id);
  const dialog=byId('monofy-account-dialog'), button=byId('monofy-account-open');
  if (!dialog || !button) return;
  const status=byId('monofy-account-status'), list=byId('monofy-cloud-list'), login=byId('monofy-account-login'), logout=byId('monofy-account-logout'), save=byId('monofy-cloud-save');
  let current=null, account=null, saving=false;
  const endpoint='/api/monofy-account';
  window.monofyCloudIsOpen=()=>!!current?.cloudOpen && current.sections===state.generatedSections;
  async function request(action, params={}, body) {
    const query=new URLSearchParams({action,...params});
    const response=await fetch(endpoint+'?'+query,{
      credentials:'same-origin',cache:'no-store', method:body===undefined ? 'GET' : 'POST',
      ...(body===undefined ? {} : {headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
    });
    let data;
    try { data=await response.json(); } catch { throw new Error('Conta ou histórico indisponível nesta versão.'); }
    if (!response.ok) throw new Error(data.error || 'Não foi possível acessar a conta.');
    return data;
  }
  function show(message) { status.textContent=message; }
  function updateControls() {
    login.hidden=!account || account.signedIn;
    logout.hidden=!account?.signedIn;
    save.hidden=!account?.signedIn || !account?.cloud;
    save.disabled=saving;
    button.setAttribute('aria-label',account?.signedIn ? 'Minha conta Monofy' : 'Conta Monofy');
  }
  async function openDoc(row) {
    if (state.generatedSections?.length && !window.confirm('Abrir este trabalho no editor? Salve antes as alterações que quiser manter.')) return;
    const doc=await request('documents',{id:row.id});
    current={id:doc.id,updated_at:doc.updated_at,sections:doc.document.sections,cloudOpen:true};
    if (!doc.document.logo) {
      state.logoBase64='';
      byId('out-logo')?.removeAttribute('src');
      byId('logo-preview-img')?.classList.add('hidden-state');
      byId('logo-icon')?.classList.remove('hidden-state');
    }
    applyDocumentState(doc.document);
    resetAssistantChat();
    switchTab('generator');
    dialog.close();
  }
  async function refresh() {
    list.replaceChildren();
    show('Consultando sua conta…');
    try {
      account=await request('session'); updateControls();
      if (!account.signedIn) { show('Entre com o Linky para acessar seus trabalhos em outro aparelho.'); return; }
      show((account.email || 'Conta conectada')+(account.admin ? ' · Administrador' : ''));
      if (!account.cloud) { show('Conta conectada. O histórico em nuvem ainda não está configurado.'); return; }
      const rows=await request('documents');
      if (!rows.length) { const item=document.createElement('li'); item.textContent='Ainda não há trabalhos salvos na conta.'; list.append(item); }
      for (const row of rows) {
        const item=document.createElement('li'), open=document.createElement('button');
        open.type='button'; open.textContent='Abrir: '+row.title;
        open.addEventListener('click',async()=>{open.disabled=true;try { await openDoc(row); } catch (e) {show(e.message);} finally{open.disabled=false;}});
        item.append(open);
        list.append(item);
      }
    } catch (e) { show(e.message); updateControls(); }
  }
  button.addEventListener('click',()=>{dialog.showModal(); refresh();});
  logout.addEventListener('click',async()=>{
    if (window.monofyCloudIsOpen() && !window.confirm('Ao sair, este trabalho será fechado. Alterações não salvas na conta serão descartadas. Continuar?')) return;
    try { await request('logout',{},{}); account=null; location.assign('/'); } catch (e) {show(e.message);}
  });
  save.addEventListener('click',async()=>{
    if (saving) return;
    if (!state.generatedSections?.length) {show('Abra ou crie um trabalho antes de salvar.'); return;}
    saving=true;
    updateControls();
    const sections=state.generatedSections;
    const existing=current?.sections===sections ? current : null;
    try {
      const result=await request('documents',existing ? {id:existing.id} : {},{
        updated_at:existing?.updated_at,
        document:{title:byId('in-title')?.value, sections, cover:captureCoverFields(), references:state.references,logo:state.logoBase64}
      });
      current={id:result.id,updated_at:result.updated_at,sections,cloudOpen:!!existing?.cloudOpen};
      await refresh();
      show('Trabalho salvo na sua conta.');
    } catch (e) {show(e.message);}
    finally {saving=false;updateControls();}
  });
  const url=new URL(location.href), result=url.searchParams.get('conta');
  if (result) {
    url.searchParams.delete('conta');
    history.replaceState(null,'',url);
    dialog.showModal();
    refresh().then(()=>{
      if (result==='restrita') show('O acesso à conta está restrito no momento.');
      if (result==='falhou' || result==='expirada') show('Não deu para concluir o login. Tente novamente.');
    });
  }
})();
