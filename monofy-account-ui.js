(() => {
 const home=window.monofyProjectHome;
 if(!home||document.getElementById('macc'))return;
 const section=document.createElement('dialog');section.id='macc';section.className='mw';section.setAttribute('aria-label','Conta Monofy');
 section.innerHTML='<div><header><h2>Conta Monofy</h2><button type="button" data-close aria-label="Fechar">×</button></header><p role="status"></p><nav><a href="/api/monofy-account?action=login" data-login hidden>Entrar com Linky</a><button type="button" data-admin hidden>Painel do administrador</button><button type="button" data-logout hidden>Sair da conta</button></nav></div>';
 document.body.append(section);
 const q=s=>section.querySelector(s),status=q('[role=status]'),login=q('[data-login]'),admin=q('[data-admin]'),logout=q('[data-logout]');
 let state={configured:false,signedIn:false,admin:false,sharedAi:false}, pending;
 const local=(pt,en,es,ja)=>({'pt-BR':pt,en,es,ja})[window.monofyUiLanguage]||pt;
 async function refresh(){
  if(pending)return pending;
  pending=fetch('/api/monofy-account?action=session',{cache:'no-store',credentials:'same-origin',signal:AbortSignal.timeout(5000)})
   .then(r=>r.ok?r.json():null).then(v=>{state={configured:!!v,signedIn:v?.signedIn===true,admin:v?.admin===true,sharedAi:v?.sharedAi===true,scope:typeof v?.scope==='string'?v.scope:null};})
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
  status.textContent=!state.configured?local('O Linky ainda não está configurado neste Monofy.','Linky is not configured for this Monofy deployment yet.','Linky todavía no está configurado en Monofy.','Monofy の Linky はまだ設定されていません。'):state.signedIn?local('Você entrou com Linky.','Signed in with Linky.','Iniciaste sesión con Linky.','Linky でログイン中です。'):local('Entre com sua conta do Linky.','Sign in using your Linky account.','Entra con tu cuenta de Linky.','Linky アカウントでログインしてください。');
 }
 async function open(){
  if(!section.open)section.showModal();
  status.textContent=local('Conferindo a conta…','Checking your account…','Comprobando la cuenta…','アカウントを確認中…');
  await refresh(); if(section.open)view();
 }
 const announce=home.announce;
 home.announce=(kind)=>kind==='account'?void open():announce(kind);
 window.monofyOpenAccount=open;
 q('[data-close]').onclick=()=>section.close();
 admin.onclick=()=>{section.close();window.monofyOpenAdmin?.();};
 logout.onclick=async()=>{
  try{
   const r=await fetch('/api/monofy-account?action=logout',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:'{}'});
   if(!r.ok)throw Error('logout unavailable');
   location.reload();
  }catch{status.textContent=local('Não foi possível sair agora.','Could not sign out.','No pudimos cerrar la sesión.','ログアウトできませんでした。');}
 };
 void refresh();
})();
