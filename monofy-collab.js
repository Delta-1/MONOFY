(() => {
  'use strict';
  const labels = {
    'pt-BR': ['Prévia em andamento', 'Abrir rascunho no Estúdio', 'Minimizar conversa', 'Conversar com a Uí'],
    en: ['Live preview', 'Open draft in Studio', 'Minimize chat', 'Chat with Uí'],
    es: ['Vista previa en curso', 'Abrir borrador en el Estudio', 'Minimizar conversación', 'Hablar con Uí'],
    ja: ['作成中のプレビュー', '下書きをスタジオで開く', 'チャットを最小化', 'Uíと話す'],
  };
  const instances = new WeakMap();
  const button = (className, text) => {
    const element = document.createElement('button');
    element.type = 'button';
    element.className = className;
    element.textContent = text;
    return element;
  };

  window.monofyStartCollabPreview = chat => instances.get(chat)?.update();
  window.monofyShowStudioChat = chat => instances.get(chat)?.show();
  window.monofyToggleStudioChat = chat => instances.get(chat)?.toggle() || false;
  window.monofyMinimizeStudioChat = chat => instances.get(chat)?.minimize() || false;
  window.monofyAttachCollabPreview = (chat, api) => {
    const existing = instances.get(chat);
    if (existing) {
      existing.open(api);
      return;
    }

    const top = chat.querySelector('.muc-top');
    const back = chat.querySelector('[data-muc-close]');
    const bar = document.createElement('div');
    bar.className = 'muc-studio-bar';
    const preview = button('muc-edit', '');
    const apply = button('muc-edit', '');
    bar.append(preview, apply);
    chat.append(bar);

    const trigger=document.querySelector('.mg-trigger');

    let live = api;
    let pointerStart;
    const words = () => labels[window.monofyUiLanguage] || labels['pt-BR'];
    function update() {
      const [previewLabel, applyLabel, minimizeLabel] = words();
      const floating = chat.classList.contains('muc-floating');
      const draft = live.draft();
      preview.textContent = previewLabel;
      preview.hidden = floating || !live.inEditor();
      apply.textContent = applyLabel;
      apply.hidden = !draft || Boolean(draft.id);
      bar.hidden = preview.hidden && apply.hidden;
      trigger?.setAttribute('aria-expanded',String(chat.open&&!chat.classList.contains('muc-minimized')));
      back.textContent = floating ? '−' : '←';
      back.title = floating ? minimizeLabel : 'Voltar';
      back.setAttribute('aria-label', back.title);
    }
    function show() {
      if (!chat.open || !live.inEditor()) return;
      if (!chat.classList.contains('muc-floating')) {
        chat.close();
        chat.classList.add('muc-floating');
        chat.show();
      }
      chat.classList.remove('muc-minimized');
      update();
      back.focus({preventScroll:true});
    }
    function minimize() {
      if (!chat.classList.contains('muc-floating')) return false;
      chat.classList.add('muc-minimized');
      update();
      trigger?.focus({preventScroll:true});
      return true;
    }
    function open(next) {
      live = next;
      chat.classList.remove('muc-floating', 'muc-minimized');
      update();
    }
    preview.onclick = show;
    apply.onclick = () => live.openDraft(live.draft(), apply, true);
    function toggle(){
      if(!chat.open||!chat.classList.contains('muc-floating')||!live.inEditor())return false;
      if(chat.classList.contains('muc-minimized'))show();else minimize();
      return true;
    }
    top.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.pointerType === 'mouse' || event.target.closest('button') ||
          !chat.classList.contains('muc-floating')) return;
      pointerStart = {id:event.pointerId, x:event.clientX, y:event.clientY};
      top.setPointerCapture(event.pointerId);
    });
    top.addEventListener('pointerup', event => {
      if (pointerStart?.id !== event.pointerId) return;
      const dx = event.clientX - pointerStart.x;
      const dy = event.clientY - pointerStart.y;
      pointerStart = null;
      if (dy > 52 && dy > Math.abs(dx)) minimize();
    });
    top.addEventListener('pointercancel', () => {pointerStart = null;});
    const watchEditor = new MutationObserver(() => {
      if (chat.open && chat.classList.contains('muc-floating') && !live.inEditor()) live.close();
    });
    watchEditor.observe(document.getElementById('app-screen'), {attributes:true,attributeFilter:['class']});
    watchEditor.observe(document.getElementById('generated-content'), {childList:true});
    new MutationObserver(update).observe(chat.querySelector('.muc-log'), {childList:true});
    chat.addEventListener('close', () => {
      if (chat.open) return;
      chat.classList.remove('muc-floating', 'muc-minimized');
      trigger?.setAttribute('aria-expanded','false');
    });
    instances.set(chat, {open, show, minimize, update, toggle});
    open(api);
  };
})();
