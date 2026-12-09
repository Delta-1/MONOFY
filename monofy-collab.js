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

    const bubble = button('muc-studio-bubble hide-on-print', '');
    const avatar = chat.querySelector('.muc-avatar').cloneNode(true);
    avatar.removeAttribute('class');
    bubble.append(avatar);
    bubble.setAttribute('aria-controls', chat.id);
    bubble.hidden = true;
    document.body.append(bubble);

    let live = api;
    let pointerStart;
    const words = () => labels[window.monofyUiLanguage] || labels['pt-BR'];
    function update() {
      const [previewLabel, applyLabel, minimizeLabel, chatLabel] = words();
      const floating = chat.classList.contains('muc-floating');
      const draft = live.draft();
      preview.textContent = previewLabel;
      preview.hidden = floating || !live.inEditor();
      apply.textContent = applyLabel;
      apply.hidden = !draft || Boolean(draft.id);
      bar.hidden = preview.hidden && apply.hidden;
      bubble.title = chatLabel;
      bubble.setAttribute('aria-label', chatLabel);
      bubble.setAttribute('aria-expanded', String(floating && bubble.hidden));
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
      bubble.hidden = true;
      update();
      back.focus({preventScroll:true});
    }
    function minimize() {
      if (!chat.classList.contains('muc-floating')) return false;
      chat.classList.add('muc-minimized');
      bubble.hidden = false;
      update();
      bubble.focus({preventScroll:true});
      return true;
    }
    function open(next) {
      live = next;
      chat.classList.remove('muc-floating', 'muc-minimized');
      bubble.hidden = true;
      update();
    }
    preview.onclick = show;
    apply.onclick = () => live.openDraft(live.draft(), apply, true);
    bubble.onclick = show;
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
      bubble.hidden = true;
      chat.classList.remove('muc-floating', 'muc-minimized');
    });
    instances.set(chat, {open, show, minimize, update});
    open(api);
  };
})();
