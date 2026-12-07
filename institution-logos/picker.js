(() => {
  const modal = document.getElementById('logo-gallery-modal');
  const grid = document.getElementById('logo-gallery-grid');
  const close = modal.querySelector('button');
  const heading = modal.querySelector('h3');
  let opener;
  let opening = 0;

  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  heading.id = 'institution-logo-heading';
  modal.setAttribute('aria-labelledby', heading.id);
  close.setAttribute('aria-label', 'Fechar galeria de logos');
  close.removeAttribute('onclick');

  function dismiss() {
    ++opening;
    modal.classList.add('hidden-state');
    opener?.focus();
  }

  close.addEventListener('click', dismiss);
  modal.addEventListener('click', event => { if (event.target === modal) dismiss(); });
  modal.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      dismiss();
    } else if (event.key === 'Tab') {
      const controls = [...modal.querySelectorAll('button:not([disabled]),a[href]')];
      const end = controls.at(-1);
      if (event.shiftKey && document.activeElement === controls[0]) {
        event.preventDefault(); end.focus();
      } else if (!event.shiftKey && document.activeElement === end) {
        event.preventDefault(); controls[0].focus();
      }
    }
  });

  function card(logo, select) {
    const wrap = document.createElement('div');
    wrap.className = 'monofy-logo-card';
    const button = document.createElement('button');
    button.type = 'button';
    const image = document.createElement('img');
    image.alt = '';
    image.src = logo.src;
    const label = document.createElement('strong');
    label.textContent = logo.label;
    const subtitle = document.createElement('small');
    subtitle.textContent = logo.name;
    button.append(image, label, subtitle);
    button.addEventListener('click', () => select(button));
    wrap.append(button);
    if (logo.source) {
      const source = document.createElement('a');
      source.href = logo.source;
      source.target = '_blank';
      source.rel = 'noopener noreferrer';
      source.textContent = 'Fonte oficial';
      source.setAttribute('aria-label', 'Fonte oficial: ' + logo.label);
      wrap.append(source);
    }
    return wrap;
  }

  window.openLogoGallery = async function () {
    opener = document.activeElement;
    const current = ++opening;
    const status = document.createElement('p');
    status.className = 'monofy-logo-status';
    status.setAttribute('role', 'status');
    status.textContent = 'Escolha uma marca para a capa. O envio de imagem própria continua disponível.';
    const official = Object.freeze(window.MONOFY_INSTITUTION_LOGOS || []);
    grid.replaceChildren(...official.map(logo => card(logo, async button => {
      button.disabled = true;
      try {
        const response = await fetch(logo.src);
        if (!response.ok) throw new Error('Logo indisponível');
        const blob = await response.blob();
        if (blob.type !== 'image/png') throw new Error('Imagem inválida');
        const data = await _imageFileToBase64(blob, 500);
        if (current !== opening) return;
        setCustomLogo(data);
        dismiss();
      } catch {
        if (current === opening) status.textContent = 'Não foi possível carregar esse logo. Tente novamente ou envie uma imagem própria.';
      } finally {
        button.disabled = false;
      }
    })), status);
    modal.classList.remove('hidden-state');
    close.focus();
    try {
      const community = await fetchUniversityLogos(true);
      if (current !== opening) return;
      const cards = community.filter(logo => typeof logo.logo_base64 === 'string' && /^data:image\/(png|jpe?g|webp);base64,/i.test(logo.logo_base64)).map(logo => card({src: logo.logo_base64, label: logo.name || 'Logo personalizado', name: 'Adicionado pelo administrador'}, () => {
        setCustomLogo(logo.logo_base64);
        dismiss();
      }));
      grid.append(...cards);
    } catch { /* Official choices and the original upload do not depend on the server. */ }
  };
})();
