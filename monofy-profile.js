(() => {
 'use strict';
 const root=document.getElementById('hub-screen');
 if(!root||window.monofyProfileAttached)return;
 window.monofyProfileAttached=true;
 const $=(s,where=document)=>where.querySelector(s);
 const node=(tag,opts={})=>Object.assign(document.createElement(tag),opts);
 const scope=()=>{const a=window.monofySharedAccount?.();return a?.signedIn===true&&/^[a-f0-9]{64}$/.test(a.scope||'')?a.scope:'';};
 const key=s=>'monofy.profile.photo.v1.'+s;
 const renderedPhotos=new WeakMap();
 const pattern=/^data:image\/(?:webp|jpeg);base64,[A-Za-z0-9+/]+=*$/;
 const validData=s=>typeof s==='string'&&s.length<=160000&&pattern.test(s);
 function photo(){
  const id=scope();if(!id)return '';
  try{const value=localStorage.getItem(key(id));return validData(value)?value:'';}catch{return '';}
 }
 function initials(a){
  const words=String(a?.displayName||'').trim().match(/[\p{L}\p{N}]+/gu)||[];
  return (words.length>1?[...words[0]][0]+[...words.at(-1)][0]:[...words[0]||'U'][0]).toLocaleUpperCase();
 }
 function avatar(el,showPhoto){
  const src=showPhoto?photo():'';
  if(renderedPhotos.get(el)===src&&el.dataset.initials===initials(window.monofySharedAccount?.()))return;
  const letters=initials(window.monofySharedAccount?.());
  el.dataset.initials=letters;
  // Avoid copying a private data URL into a persistent DOM data attribute.
  renderedPhotos.set(el,src);
  el.textContent=letters;
  if(src){
   const img=node('img',{alt:'',src,decoding:'async'});
   img.addEventListener('error',()=>{if(img.parentNode===el)el.textContent=letters;},{once:true});
   el.replaceChildren(img);
  }
 }
 const menuIcon='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5 7h14M5 12h14M5 17h14"/></svg>';
 function header(){
  const row=$('.mu-home-head-inner',root);if(!row)return;
  const menu=$('.mu-options',row);
  let controls=$('.mprof-header',row);
  if(!controls){
   controls=node('div',{className:'mprof-header'});
   const nav=node('nav',{className:'mprof-nav'});nav.setAttribute('aria-label','Navegação principal');
   const plans=node('a',{href:'/planos.html',textContent:'Planos'});
   const settings=node('button',{type:'button',textContent:'Ajustes'});
   settings.onclick=()=>{if(typeof enterAppFocus==='function')enterAppFocus('settings');else window.hubOpenEditor?.();};
   nav.append(plans,settings);
   const account=node('button',{type:'button',className:'mprof-account'});account.setAttribute('aria-label','Entrar ou abrir perfil');
   const badge=node('span',{className:'mprof-avatar'});badge.setAttribute('aria-hidden','true');
   const label=node('span',{className:'mprof-account-label',textContent:'Entrar'});
   account.append(badge,label);
   account.onclick=()=>void window.monofyOpenAccount?.();
   controls.append(nav,account);
   if(menu){
    const summary=$('summary',menu);
    if(summary){summary.innerHTML=menuIcon;summary.setAttribute('aria-label','Abrir menu do Monofy');summary.setAttribute('title','Menu');}
    for(const item of menu.querySelectorAll('button'))if(item.getAttribute('onclick')?.includes(".announce('account')"))item.remove();
    menu.addEventListener('click',e=>{if(e.target.closest?.('a,button'))menu.open=false;});
    menu.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.open){menu.open=false;summary?.focus();}});
    controls.append(menu);
   }
   row.append(controls);
  }
  const a=window.monofySharedAccount?.(),signedIn=a?.signedIn===true;
  const btn=$('.mprof-account',controls),label=$('.mprof-account-label',controls),badge=$('.mprof-avatar',controls);
  if(btn.dataset.signed!==String(signedIn))btn.dataset.signed=String(signedIn);
  const labelText=signedIn?'Minha conta':'Entrar';
  if(label.textContent!==labelText)label.textContent=labelText;
  btn.setAttribute('aria-label',signedIn?'Abrir meu perfil':'Entrar com Linky');
  btn.setAttribute('title',signedIn?'Minha conta':'Entrar');
  badge.hidden=!signedIn;
  if(signedIn)avatar(badge,true);
  else{badge.replaceChildren();renderedPhotos.delete(badge);badge.dataset.initials='';}
 }
 async function decode(file){
  if(!file||file.size<12||file.size>8*1024*1024||!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('Escolha um JPG, PNG ou WebP de até 8 MB.');
  const sig=new Uint8Array(await file.slice(0,12).arrayBuffer());
  const jpeg=sig[0]===255&&sig[1]===216&&sig[2]===255;
  const png=sig[0]===137&&sig[1]===80&&sig[2]===78&&sig[3]===71&&sig[4]===13&&sig[5]===10&&sig[6]===26&&sig[7]===10;
  const webp=String.fromCharCode(...sig.slice(0,4))==='RIFF'&&String.fromCharCode(...sig.slice(8,12))==='WEBP';
  if((file.type==='image/jpeg'&&!jpeg)||(file.type==='image/png'&&!png)||(file.type==='image/webp'&&!webp))throw Error('O arquivo não é uma imagem compatível.');
  const url=URL.createObjectURL(file);
  let img;
  try{
   img=await new Promise((resolve,reject)=>{const i=node('img');i.onload=()=>resolve(i);i.onerror=()=>reject(Error('Não consegui abrir essa imagem.'));i.src=url;});
   const s=Math.min(img.naturalWidth,img.naturalHeight);
   if(s<1||img.naturalWidth>12000||img.naturalHeight>12000)throw Error('Escolha uma imagem com dimensões menores.');
   const canvas=node('canvas',{width:192,height:192}),ctx=canvas.getContext('2d');
   if(!ctx)throw Error('Este navegador não conseguiu preparar a imagem.');
   ctx.fillStyle='#e8ddf7';ctx.fillRect(0,0,192,192);
   ctx.drawImage(img,(img.naturalWidth-s)/2,(img.naturalHeight-s)/2,s,s,0,0,192,192);
   let data=canvas.toDataURL('image/webp',.84);
   if(!validData(data))data=canvas.toDataURL('image/jpeg',.84);
   if(!validData(data))throw Error('Não consegui preparar a foto.');
   return data;
  }finally{URL.revokeObjectURL(url);}
 }
 let profileGeneration=0;
 function profile(){
  const account=document.getElementById('macc');if(!account)return;
  let card=$('.mprof-card',account);
  if(!card){
   card=node('section',{className:'mprof-card'});card.hidden=true;
   card.innerHTML='<div class="mprof-avatar mprof-avatar-big" aria-hidden="true"></div><div class="mprof-card-info"><strong data-mprof-name></strong><p>A foto fica só neste navegador e não é enviada ao Linky.</p><div class="mprof-actions"><button type="button" data-mprof-pick>Escolher foto</button><button type="button" data-mprof-remove hidden>Remover foto</button></div><input type="file" accept="image/jpeg,image/png,image/webp" aria-label="Escolher foto do perfil" hidden><p class="mprof-status" aria-live="polite"></p></div>';
   const before=$('[data-credit-panel]',account)||$('nav',account);
   if(before)before.before(card);else account.append(card);
   const field=$('input[type=file]',card),notice=$('.mprof-status',card),picker=$('[data-mprof-pick]',card);
   picker.onclick=()=>{if(scope())field.click();};
   $('[data-mprof-remove]',card).onclick=()=>{
    const id=scope();if(!id)return;
    profileGeneration++;
    try{localStorage.removeItem(key(id));notice.textContent='Foto removida.';refresh(true);}catch{notice.textContent='Não consegui remover a foto neste navegador.';}
   };
   field.onchange=async()=>{
    const file=field.files?.[0],id=scope(),job=++profileGeneration;field.value='';
    if(!file||!id)return;
    picker.disabled=true;notice.textContent='Preparando a foto…';
    try{
     const data=await decode(file);
     if(scope()!==id||job!==profileGeneration)return;
     localStorage.setItem(key(id),data);
     notice.textContent='Foto salva neste navegador.';refresh(true);
    }catch(e){if(scope()===id&&job===profileGeneration)notice.textContent=e?.name==='QuotaExceededError'?'Não há espaço para salvar a foto neste navegador.':e?.message||'Não consegui salvar a foto.';}
    finally{picker.disabled=false;}
   };
  }
  const id=scope();card.hidden=!id;if(!id){$('.mprof-avatar',card).replaceChildren();return;}
  const a=window.monofySharedAccount?.();
  $('[data-mprof-name]',card).textContent=a?.displayName||'Meu perfil';
  avatar($('.mprof-avatar',card),true);
  $('[data-mprof-remove]',card).hidden=!photo();
 }
 function refresh(force=false){
  // The image is rebuilt on account changes and explicit photo updates, never shared with another scope.
  if(force)for(const el of document.querySelectorAll('.mprof-avatar'))delete el.dataset.initials;
  header();profile();
 }
 let scheduled=false;
 const queue=()=>{if(scheduled)return;scheduled=true;queueMicrotask(()=>{scheduled=false;header();});};
 new MutationObserver(records=>{if(records.some(rec=>[...rec.addedNodes].some(n=>n.nodeType===1&&(n.matches('.mu-home-head-inner,.mu-home-shell')||n.querySelector('.mu-home-head-inner')))))queue();}).observe(root,{subtree:true,childList:true});
 window.addEventListener('monofy:account',()=>refresh(true));
 window.addEventListener('storage',e=>{if(e.key===key(scope()))refresh(true);});
 refresh(true);
})();
