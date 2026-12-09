(() => {
 const home=window.monofyProjectHome;
 if(!home||document.getElementById('macc'))return;
 const section=document.createElement('dialog');section.id='macc';section.className='mw';section.setAttribute('aria-label','Conta Monofy');
 section.innerHTML='<div><header><h2>Conta Monofy</h2><button type="button" data-close aria-label="Fechar">×</button></header><p role="status"></p><div data-credit-panel hidden style="padding:1rem;border:1px solid #64748b50;border-radius:1rem;margin-block:1rem"><strong data-balance></strong><p>Os recursos de guia da Uí são gratuitos nesta fase de testes.</p><button type="button" data-buy>Ver pacote de créditos</button><p data-credit-note hidden></p><button type="button" data-pay hidden>Prosseguir ao Mercado Pago</button><button type="button" data-demo hidden>Simular compra</button></div><nav><a href="/api/monofy-account?action=login" data-login hidden>Entrar com Linky</a><button type="button" data-admin hidden>Painel do administrador</button><button type="button" data-logout hidden>Sair da conta</button></nav></div>';
 document.body.append(section);
 const q=s=>section.querySelector(s),status=q('[role=status]'),login=q('[data-login]'),admin=q('[data-admin]'),logout=q('[data-logout]');
 let state={configured:false,signedIn:false,admin:false,sharedAi:false}, pending;
 const local=(pt,en,es,ja)=>({'pt-BR':pt,en,es,ja})[window.monofyUiLanguage]||pt;
 async function refresh(){
  if(pending)return pending;
  pending=fetch('/api/monofy-account?action=session',{cache:'no-store',credentials:'same-origin',signal:AbortSignal.timeout(5000)})
   .then(r=>r.ok?r.json():null).then(v=>{state={configured:!!v,signedIn:v?.signedIn===true,admin:v?.admin===true,sharedAi:v?.sharedAi===true,scope:typeof v?.scope==='string'?v.scope:null,credits:Number.isSafeInteger(v?.credits)?v.credits:null,unlimitedCredits:v?.unlimitedCredits===true,creditPurchasesEnabled:v?.creditPurchasesEnabled===true,creditOffer:v?.creditOffer||null};})
   .catch(()=>{state={configured:false,signedIn:false,admin:false,sharedAi:false};})
   .finally(()=>{pending=null;window.dispatchEvent(new Event('monofy:account'));});
  return pending;
 }
 window.monofySharedAccount=()=>({...state});
 window.monofyRefreshSharedAccount=refresh;
 function view(){
  login.hidden=!state.configured||state.signedIn;
  admin.hidden=!state.admin||typeof window.monofyOpenAdmin!=='function';
  logout.hidden=!state.signedIn;
  q('[data-credit-panel]').hidden=!state.signedIn;
  q('[data-balance]').textContent=state.unlimitedCredits?'∞ Créditos · Administrador':state.credits===null?'Saldo indisponível':state.credits+' créditos disponíveis';
  const offer=state.creditOffer;
  q('[data-buy]').hidden=!offer;
  q('[data-demo]').hidden=!offer?.demo||q('[data-credit-note]').hidden;
  q('[data-pay]').hidden=!state.creditPurchasesEnabled||!offer||q('[data-credit-note]').hidden;
  q('[data-credit-note]').textContent=offer?new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(offer.amount/100)+' por '+offer.credits+' créditos. Uma monografia completa usa '+offer.cost+' créditos. '+(offer.demo?'Demonstração. Nenhuma cobrança será feita.':'Pagamento único pelo Mercado Pago (Pix, cartão ou boleto).'):'';
  status.textContent=!state.configured?local('O Linky ainda não está configurado neste Monofy.','Linky is not configured for this Monofy deployment yet.','Linky todavía no está configurado en Monofy.','Monofy の Linky はまだ設定されていません。'):state.signedIn?local('Você entrou com Linky.','Signed in with Linky.','Iniciaste sesión con Linky.','Linky でログイン中です。'):local('Entre com sua conta do Linky.','Sign in using your Linky account.','Entra con tu cuenta de Linky.','Linky アカウントでログインしてください。');
 }
 async function open(){
  if(!section.open)section.showModal();
  status.textContent=local('Conferindo a conta…','Checking your account…','Comprobando la cuenta…','アカウントを確認中…');
  await refresh(); if(section.open)view();
 }
 const payment=(action,payload)=>fetch('/api/monofy-credits?action='+action,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(16000)});
 let order=null;
 q('[data-buy]').onclick=()=>{q('[data-credit-note]').hidden=!q('[data-credit-note]').hidden;view();};

 q('[data-demo]').onclick=async()=>{
  const button=q('[data-demo]');button.disabled=true;
  try{
   const response=await payment('demo',{}),demo=await response.json();
   if(!response.ok||demo.charged!==false||demo.balanceChanged!==false)throw Error('demo');
   status.textContent='Simulação concluída: pacote de 10 créditos por R$ 19,90. Nenhum pagamento foi enviado e seu saldo não mudou.';
  }catch{status.textContent='Não foi possível abrir a simulação agora. Nenhum pagamento foi enviado.';}
  finally{button.disabled=false;}
 };
 q('[data-pay]').onclick=async()=>{
  const offer=state.creditOffer;if(!state.creditPurchasesEnabled||!offer||offer.demo)return;
  const button=q('[data-pay]');button.disabled=true;
  try{
   order=order||crypto.randomUUID();
   const r=await payment('create',{id:order,amount:offer.amount,credits:offer.credits});
   const result=await r.json();
   if(result.id)order=result.id;
   if(!r.ok)throw Error(result.error);
   if(result.url){location.assign(result.url);return;}
   if(result.status==='credited'){await refresh();view();status.textContent='Créditos liberados.';}
   else status.textContent='A cobrança está pendente de confirmação.';
  }catch{status.textContent='Não foi possível confirmar o checkout. Tente novamente para consultar a mesma cobrança.';}
  finally{button.disabled=false;}
 };
 const announce=home.announce;
 home.announce=(kind)=>kind==='account'?void open():announce(kind);
 window.monofyOpenAccount=open;
 window.monofyOpenCredits=async()=>{await open();q('[data-credit-panel]').scrollIntoView({block:'nearest'});q('[data-credit-note]').hidden=false;view();};
 q('[data-close]').onclick=()=>section.close();
 admin.onclick=()=>{section.close();window.monofyOpenAdmin?.();};
 logout.onclick=async()=>{
  try{
   const r=await fetch('/api/monofy-account?action=logout',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:'{}'});
   if(!r.ok)throw Error('logout unavailable');
   location.reload();
  }catch{status.textContent=local('Não foi possível sair agora.','Could not sign out.','No pudimos cerrar la sesión.','ログアウトできませんでした。');}
 };
 const returned=new URL(location.href);
 const returnedOrder=returned.searchParams.get('creditOrder');
 if(returnedOrder&&/^[a-f0-9-]{36}$/.test(returnedOrder)){
  void (async()=>{
   await open();
   if(!state.creditPurchasesEnabled)return;
   order=returnedOrder;
   try{
    const r=await payment('status',{id:order});const result=await r.json();
    if(!r.ok)throw Error('status');
    if(result.status==='credited'){await refresh();view();status.textContent='Pagamento confirmado. Créditos liberados.';}
    else status.textContent='Ainda não há pagamento confirmado. Você pode consultar novamente em Comprar créditos.';
   }catch{status.textContent='Não foi possível confirmar o pagamento agora.';}
  })();
 }else void refresh();
})();
