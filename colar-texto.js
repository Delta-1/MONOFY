(function () {
    'use strict';
    const byId = (id) => document.getElementById(id);
    const safeTitle = (s) => s.trim().replace(/[<>"'&]/g, ' ').replace(/\s{2,}/g, ' ').trim().slice(0, 100) || 'Trabalho colado';
    const toParagraphs = (value) => value.replace(/\r\n?/g, '\n').trim().split(/\n+/).filter(x => x.trim()).map(x => '<p>' + escapeHtmlForImport(x.trim()) + '</p>').join('');
    function openDialog() {
        const dialog = byId('colar-trabalho');
        if (dialog.open) return;
        dialog.showModal();
        byId('colar-conteudo').focus();
    }
    window.monofyPaste = openDialog;
    const dialog = document.createElement('dialog');
    dialog.id = 'colar-trabalho';
    dialog.className = 'w-[min(92vw,34rem)] rounded-2xl bg-white dark:bg-slate-800 text-slate-900 dark:text-white p-5 sm:p-6 shadow-2xl backdrop:bg-slate-900/50';
    dialog.setAttribute('aria-labelledby', 'colar-heading');
    dialog.innerHTML = '<form class="space-y-4"><h2 id="colar-heading" class="text-xl font-bold">Colar texto</h2><p class="text-sm text-slate-500 dark:text-slate-300">O texto entra em um novo trabalho no visualizador, sem alterar os anteriores.</p><label class="block text-sm font-medium">Título (opcional)<input id="colar-titulo" maxlength="100" class="block w-full mt-1 rounded-xl border border-slate-300 dark:border-slate-600 bg-transparent px-3 py-2"></label><label class="block text-sm font-medium">Texto do trabalho<textarea id="colar-conteudo" required maxlength="200000" rows="7" placeholder="Cole aqui o texto do seu trabalho" class="block w-full mt-1 rounded-xl border border-slate-300 dark:border-slate-600 bg-transparent px-3 py-2"></textarea></label><p id="colar-erro" class="text-sm text-red-600" role="alert"></p><div class="flex justify-end gap-2"><button id="colar-cancelar" type="button" class="rounded-xl px-4 py-2">Cancelar</button><button class="rounded-xl bg-primary-600 px-4 py-2 text-white font-bold">Abrir no visualizador</button></div></form>';
    document.body.append(dialog);
    byId('colar-cancelar').onclick = () => dialog.close();
    dialog.querySelector('form').addEventListener('submit', (event) => {
        event.preventDefault();
        const title = safeTitle(byId('colar-titulo').value);
        const html = toParagraphs(byId('colar-conteudo').value);
        if (!html) { byId('colar-erro').textContent = 'Cole algum texto para continuar.'; return; }
        if (typeof renderSections !== 'function' || typeof window.hubOpenEditor !== 'function') { byId('colar-erro').textContent = 'O editor ainda está carregando.'; return; }
        try {
            const priorSections = state.generatedSections;
            // Flush existing on-screen edits before changing which work is active.
            priorSections.forEach(s => {
                if (document.querySelector('.apa-content[data-section-id="' + CSS.escape(s.id) + '"]')) syncSectionFromDOM(s.id);
            });
            byId('in-title').value = title;
            byId('raw-text').value = '';
            state.uploadedContextText = '';
            byId('uploaded-files-list').replaceChildren();
            state.slides = [newSlideObj('cover')];
            state.activeSlideId = state.slides[0].id;
            state.generatedSections = [{id:'sec-colado-'+Date.now(),title:'Texto',content:html}];
            state.references = [];
            state.currentDocWatermarkRemoved = false;
            state.lastFocusedSectionId = null;
            state.lastFocusedPageKey = null;
            // Record a separate project before rendering the editor, so autosave can't replace the former work.
            saveDocumentToHistory(title, state.generatedSections, []);
            dialog.close();
            dialog.querySelector('form').reset();
            byId('colar-erro').textContent = '';
            window.hubOpenEditor();
            updateCoverPage();
            renderSections();
            for (const k of ['word','pdf','txt']) byId('btn-export-'+k).disabled = false;
            updateWatermarkButtonUI();
            syncWatermarkRemovedClass();
            resetAssistantChat();
            requestAnimationFrame(() => {
                checkAllSectionsOverflow();
                const edit = document.querySelector('#generated-content .apa-content');
                if (edit) { edit.scrollIntoView({block:'center'}); edit.focus({preventScroll:true}); }
            });
        } catch (error) {
            console.error('Monofy: falha ao colar',error);
            byId('colar-erro').textContent = 'Não consegui abrir o texto. Confira o armazenamento do navegador e tente de novo.';
        }
    });
})();
