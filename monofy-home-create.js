(() => {
  'use strict';
  const root=document.getElementById('hub-screen');if(!root)return;
  const ico=(paths)=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">'+paths+'</svg>';
  const plus=ico('<path d="M12 5v14M5 12h14"/>');
  const paper=ico('<path d="M7 3h7l4 4v14H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M14 3v5h4m-9 6h5m-5 3h5"/>');
  const sparkle=ico('<path d="M12 2c1.65 5.7 3.32 7.35 9 9-5.68 1.65-7.35 3.3-9 9-1.65-5.7-3.32-7.35-9-9 5.68-1.65 7.35-3.3 9-9Zm7 14v6m-3-3h6"/>');
  let active=null;
  const labels={
    'pt-BR':['Criar','Opções para criar','Criar projeto','Criar com a Uí'],
    en:['Create','Create options','Create a project','Create with Uí'],
    es:['Crear','Opciones para crear','Crear proyecto','Crear con Uí'],
    ja:['作成','作成オプション','プロジェクトを作成','Uí と作成']
  };
  function mount(nav,trigger){
    const keys=labels[window.monofyUiLanguage]||labels['pt-BR'];
    const popup=document.createElement('div');popup.className='mu-create-radial';popup.id='mu-create-radial';popup.hidden=true;
    popup.setAttribute('role','group');popup.setAttribute('aria-label',keys[1]);
    const mobileDots=[paper,sparkle],actions=[()=>window.monofyNovoTrabalho?.(),()=>window.monofyHomeOpenChat?.()];
    const choices=actions.map((action,i)=>{
      const button=document.createElement('button');button.type='button';button.className='mu-create-choice';
      const icon=document.createElement('span');icon.className='mu-create-choice-mark';icon.innerHTML=mobileDots[i];
      const label=document.createElement('span');label.textContent=keys[i+2];button.append(icon,label);
      button.onclick=()=>{close(true);action();};
      popup.append(button);return button;
    });
    nav.append(popup);
    trigger.classList.add('mu-create-toggle');trigger.removeAttribute('onclick');
    trigger.setAttribute('aria-controls',popup.id);trigger.setAttribute('aria-label',keys[1]);trigger.setAttribute('aria-expanded','false');
    const mark=document.createElement('span');mark.className='mu-nav-mark mu-create-mark';mark.innerHTML=plus;
    const name=document.createElement('span');name.textContent=keys[0];name.className='mu-create-label';
    trigger.replaceChildren(mark,name);
    function close(restore=false){if(popup.hidden)return;popup.hidden=true;trigger.setAttribute('aria-expanded','false');if(restore&&trigger.isConnected)trigger.focus({preventScroll:true});}
    function open(){popup.hidden=false;trigger.setAttribute('aria-expanded','true');choices[0].focus({preventScroll:true});}
    trigger.onclick=()=>popup.hidden?open():close(true);
    const keyboard=e=>{
      if(popup.hidden){if(e.target===trigger&&(e.key==='ArrowUp'||e.key==='ArrowDown')){e.preventDefault();open();}return;}
      if(e.key==='Escape'){e.preventDefault();close(true);return;}
      if(![trigger,...choices].includes(e.target))return;
      if(e.key==='ArrowRight'||e.key==='ArrowLeft'||e.key==='ArrowUp'||e.key==='ArrowDown'){
        e.preventDefault();const next=e.target===choices[0]?choices[1]:choices[0];next.focus({preventScroll:true});
      }
    };
    const outside=e=>{if(!popup.hidden&&!popup.contains(e.target)&&!trigger.contains(e.target))close();};
    const focus=e=>{if(!popup.hidden&&!popup.contains(e.target)&&!trigger.contains(e.target))close();};
    document.addEventListener('pointerdown',outside,true);document.addEventListener('focusin',focus);document.addEventListener('keydown',keyboard);
    return {nav,dispose(){document.removeEventListener('pointerdown',outside,true);document.removeEventListener('focusin',focus);document.removeEventListener('keydown',keyboard);}};
  }
  function sync(){
    const nav=root.querySelector('.mu-nav');
    if(active?.nav===nav)return;
    active?.dispose();active=null;
    const trigger=nav?.querySelector('.mu-nav-ui');if(trigger)active=mount(nav,trigger);
  }
  new MutationObserver(sync).observe(root,{subtree:true,childList:true});sync();
})();
