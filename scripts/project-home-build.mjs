import {cp,readFile,writeFile} from 'node:fs/promises';
for(const f of ['project-home.js','project-home.css'])await cp(f,'dist/'+f);
const withOne=(old,a,b)=>{
  if(old.split(a).length!==2)throw new Error('Fluxo Monofy mudou no ponto: '+a);
  return old.replace(a,()=>b);
};
const replaceSegment=(old,first,last,replacement,from=0)=>{
  const start=old.indexOf(first,from);
  const end=old.indexOf(last,start+first.length);
  if(start<0||end<0)throw new Error('Segmento Monofy não encontrado: '+first);
  return old.slice(0,start)+replacement+old.slice(end);
};
let html=await readFile('dist/index.html','utf8');
html=withOne(html,'</head>','<link rel="stylesheet" href="project-home.css?v=1">\n</head>');
html=withOne(html,'<script src="fluxo-ui.js?v=2"></script>','<script src="project-home.js?v=1"></script>\n<script src="fluxo-ui.js?v=3"></script>');
html=withOne(html,'function saveDocumentToHistory(title, sections, references, id = \'doc-\' + Date.now()) {','function saveDocumentToHistory(title, sections, references, id = \'doc-\' + Date.now(), projectType = \'\') {');
html=withOne(html,'const entry = {\n                id,','const entry = {\n                id,\n                projectType,');
html=withOne(html,'hub.js?v=classic-2','hub.js?v=classic-3');
await writeFile('dist/index.html',html);
let wizard=await readFile('dist/fluxo-ui.js','utf8');
wizard=replaceSegment(wizard,'<label>Tipo de trabalho<select id="mw-type">','<label>Tema ou título provisório',"<label>Tipo de projeto<select id=\"mw-type\" required><option value=\"\" selected disabled>Selecione o formato</option><option>Monografia</option><option>Trabalho acadêmico</option><option>Informe ou relatório</option><option>Apresentação em slides</option><option>Resumo</option><option>Questionário ou prova</option></select></label>");
for(const [a,b] of [["const form=wizard.querySelector","window.monofyProjectHome.bindWizard(wizard);\n  const form=wizard.querySelector"],["read('pages')+' páginas'","read('pages')+' '+window.monofyProjectHome.unit(read('type'))"],["next.textContent=step===3?'Abrir no editor':'Continuar';","next.textContent=step===3?(window.monofyProjectHome.isSlides(read('type'))?'Abrir nos slides':'Abrir no editor'):'Continuar';"],["if(step===0 && !cleanTitle","if(step===0 && !read('type')){say('Escolha o tipo de projeto para continuar.');id('mw-type').focus();return;}\n    if(step===0 && !cleanTitle"],["      const sectionId='sec-prep-'+crypto.randomUUID();\n",""],["      const sections=[{id:sectionId,title:draft?'Rascunho':'Introdução',content:draft?draft.split(/\\n+/).filter(Boolean).map(paragraph).join(''):'<p><br></p>'}];","      const spec={type:read('type'),amount:read('pages'),draft,title,authors:read('authors'),teacher:read('teacher')};\n      const sections=window.monofyProjectHome.sections(spec,paragraph);"],["state.slides=[newSlideObj('cover')];state.activeSlideId=state.slides[0].id;","state.slides=window.monofyProjectHome.slides(spec,newSlideObj);state.activeSlideId=state.slides[0].id;"],["saveDocumentToHistory(title,sections,[],unsavedNoteId);","saveDocumentToHistory(title,sections,[],unsavedNoteId,spec.type);"],["requestAnimationFrame(()=>{checkAllSectionsOverflow();offer.showModal();});","requestAnimationFrame(()=>{checkAllSectionsOverflow();if(window.monofyProjectHome.isSlides(spec.type))switchTab('slides');offer.showModal();});"],["O editor abre com seus dados e o texto que você colou.","O modelo abre com sua estrutura e o material que você colou. Os campos entre colchetes são sugestões para editar."]])wizard=withOne(wizard,a,b);
await writeFile('dist/fluxo-ui.js',wizard);
let hub=await readFile('dist/hub.js','utf8');
hub=withOne(hub,"setTimeout(() => hub.classList.add('hidden-state'), 350);","setTimeout(() => { if(hub.classList.contains('pointer-events-none'))hub.classList.add('hidden-state'); }, 350);");
hub=replaceSegment(hub,'        // Card fixo: novo projeto em branco.','        function historyText','');
const home=hub.indexOf('    function renderHub()');
const topAnchor=hub.indexOf("                    '<div class=\"flex items-center gap-2\">' +",home);
hub=replaceSegment(hub,"                    '<div class=\"flex items-center gap-2\">' +","                '</div>' +\n            '</header>' +","'<div class=\"mh-top\">' +\n'<button type=\"button\" onclick=\"window.monofyProjectHome.announce(\\'account\\')\" title=\"Informações de login\">Entrar</button>' +\n'<button type=\"button\" onclick=\"window.monofyProjectHome.announce(\\'credits\\')\" title=\"Informações sobre créditos\">Créditos</button>' +\n'<button type=\"button\" onclick=\"enterAppFocus(\\'settings\\')\" title=\"Ajustes\" aria-label=\"Ajustes\"><i data-lucide=\"settings-2\" class=\"w-4 h-4\"></i></button>' +\n'</div>' +\n",topAnchor);
hub=replaceSegment(hub,"'<button type=\"button\" onclick=\"monofyPaste()\"","                // Histórico","'<div class=\"mh-entry\">' +\n'<button type=\"button\" class=\"mh-create\" onclick=\"monofyNovoTrabalho()\" aria-label=\"Novo trabalho\"><strong>Novo trabalho</strong><span>Monografia, trabalho acadêmico, informe, slides, resumo ou prova</span></button>' +\n'<div class=\"mh-shortcuts\"><button type=\"button\" onclick=\"monofyPaste()\">Colar texto</button><button type=\"button\" onclick=\"hubOpenEditor()\">Abrir editor</button></div>' +\n'</div>' +\n");
hub=hub.replace("Seus projetos ficam salvos neste aparelho. Entre com o Google para sincronizar na nuvem.","Seus projetos ficam salvos neste aparelho.");
hub=withOne(hub,"setTimeout(() => { try { if (typeof loadFromHistory === 'function') loadFromHistory(id); } catch (_) {} }, 380);","setTimeout(() => { try { if (typeof loadFromHistory === 'function') loadFromHistory(id); const doc=state.history.find(d=>d.id===id); if(window.monofyProjectHome?.isSlides(doc?.projectType))switchTab('slides'); } catch (_) {} }, 380);");
await writeFile('dist/hub.js',hub);
const sw=await readFile('dist/sw.js','utf8');
await writeFile('dist/sw.js',sw.replaceAll('hub.js?v=classic-2','hub.js?v=classic-3').replaceAll('fluxo-ui.js?v=2','fluxo-ui.js?v=3')
  .replace('monofy-cache-classic-ui-2','monofy-cache-classic-projects-1')
  .replace("'index.html',","'index.html',\n  'project-home.js?v=1',\n  'project-home.css?v=1',"));

