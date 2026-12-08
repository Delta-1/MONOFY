import {cp,readFile,writeFile} from 'node:fs/promises';
for(const f of ['fluxo-ui.js','fluxo-ui.css']) await cp(f,'dist/'+f);
const html=await readFile('dist/index.html','utf8');
if(!html.includes('</head>')||!html.includes('</body>')) throw Error('Editor clássico não encontrado');
await writeFile('dist/index.html',html.replace('hub.js?v=classic-1','hub.js?v=classic-2').replace('initial-scale=1.0, maximum-scale=5.0','initial-scale=1.0, viewport-fit=cover').replace('</head>','<link rel="stylesheet" href="fluxo-ui.css?v=2">\n</head>').replace('</body>','<script src="fluxo-ui.js?v=2"></script>\n</body>'));
const hub=await readFile('dist/hub.js','utf8');
const entry='onclick="hubNewProject()"';
const historyCheck='(window.state && Array.isArray(state.history))';
if(!hub.includes(historyCheck)) throw Error('Histórico do painel inicial não encontrado');
if(!hub.includes(entry)) throw Error('Cartão de novo projeto não encontrado');
await writeFile('dist/hub.js',hub.replace("        hist.forEach(function (doc) {",`        function historyText(value){return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);}
        hist.forEach(function (doc) {
            if(!doc || typeof doc.id!=='string' || !/^[A-Za-z0-9_-]{1,180}$/.test(doc.id))return;`)
 .replace("(doc.title || 'Sem título').replace(/</g, '&lt;')","historyText(doc.title || 'Sem título')")
 .replace("(doc.date || '').replace(/</g, '&lt;')","historyText(doc.date || '')")
 .replace(historyCheck,"(typeof state !== 'undefined' && Array.isArray(state.history))").replace('Novo projeto em branco','Novo trabalho').replace(entry,'onclick="if(window.monofyNovoTrabalho){window.monofyNovoTrabalho()}else{hubNewProject()}"'));
const sw=await readFile('dist/sw.js','utf8');
await writeFile('dist/sw.js',sw.replaceAll('hub.js?v=classic-1','hub.js?v=classic-2').replaceAll('monofy-cache-classic-1','monofy-cache-classic-ui-2').replace("'index.html',","'index.html',\n  'fluxo-ui.js?v=2',\n  'fluxo-ui.css?v=2',\n  'guia-classico.js',\n  'guia-classico.css',"));

const classicPath='dist/index.html';
let classic=await readFile(classicPath,'utf8');
const one=(old,replacement)=>{
  if(classic.split(old).length!==2)throw Error('Ponto de integração das notas mudou: '+old);
  classic=classic.replace(old,()=>replacement);
};
one("function saveDocumentToHistory(title, sections, references) {\n            state.history.unshift({\n                id: 'doc-' + Date.now(),","function saveDocumentToHistory(title, sections, references, id = 'doc-' + Date.now()) {\n            const entry = {\n                id,");
one("...slideBundleForSave() // slides do projeto ficam salvos junto\n            });\n            localStorage.setItem('monografia_history', JSON.stringify(state.history));","...slideBundleForSave() // slides do projeto ficam salvos junto\n            };\n            const updated = [entry, ...state.history];\n            localStorage.setItem('monografia_history', JSON.stringify(updated));\n            state.history = updated;\n            window.monofySelectResearchProject?.(id);");
one("function applyDocumentState(doc) {","function applyDocumentState(doc) {\n            window.monofySelectResearchProject?.(doc.id);");
one("function clearLocalDocumentData() {","function clearLocalDocumentData() {\n            window.monofySelectResearchProject?.(null);");
one("            // Pergunta o modelo do novo projeto (UPDS / UAP / começar do zero → norma),","            window.monofySelectResearchProject?.(null);\n            // Pergunta o modelo do novo projeto (UPDS / UAP / começar do zero → norma),");
one("                state.history = state.history.filter(d => d.id !== id);\n                localStorage.setItem('monografia_history', JSON.stringify(state.history));","                const history = state.history.filter(d => d.id !== id);\n                localStorage.setItem('monografia_history', JSON.stringify(history));\n                state.history = history;\n                window.monofyDeleteResearchNotes?.(id);");
await writeFile(classicPath,classic);

