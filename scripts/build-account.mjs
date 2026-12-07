import {copyFile,readFile,writeFile} from 'node:fs/promises';
const path=new URL('../dist/index.html',import.meta.url);
let html=await readFile(path,'utf8');
const cloud=String.raw`window.monofyCloudIsOpen?.()`;
function swap(before,after) {
 if (!html.includes(before)) throw new Error('Missing Monofy classic integration: '+before.slice(0,70));
 html=html.replace(before,after);
}
swap('<div id="history-container"', '<button id="monofy-account-open" type="button" class="px-4 py-2 rounded-xl bg-slate-900 text-white font-semibold">Minha conta e trabalhos na nuvem</button>\n<div id="history-container"');
swap('</head>', `<style>
  #monofy-account-dialog{color:#e2e8f0;background:#0f172a;border:1px solid #334155;border-radius:1rem;padding:1.2rem;width:min(92vw,34rem);max-height:80dvh;overflow:auto;z-index:999}
  #monofy-account-dialog::backdrop{background:#020617b8}
  #monofy-account-dialog [hidden]{display:none}
  #monofy-account-dialog button:not([hidden]), #monofy-account-login:not([hidden]){display:inline-flex;padding:.65rem .8rem;border-radius:.6rem;border:1px solid #475569;min-height:44px;align-items:center;font-weight:600;max-width:100%;overflow-wrap:anywhere;text-align:left}
  #monofy-account-dialog button:focus-visible,#monofy-account-login:focus-visible {outline:2px solid #38bdf8;outline-offset:2px}
  #monofy-account-dialog header,#monofy-account-dialog nav{display:flex;justify-content:space-between;align-items:center;gap:.6rem;flex-wrap:wrap;margin-bottom:.8rem}
  #monofy-cloud-list li{margin-top:.55rem}
  #monofy-account-login{background:#2563eb;border:0;color:white}
</style></head>`);
swap('</body>',`<dialog id="monofy-account-dialog" aria-labelledby="monofy-account-title">
<header><h2 id="monofy-account-title">Minha conta Monofy</h2><form method="dialog"><button type="submit" aria-label="Fechar conta">Fechar</button></form></header>
<p id="monofy-account-status" role="status"></p>
<nav aria-label="Ações da conta"><a id="monofy-account-login" hidden href="/api/monofy-account?action=login">Continuar com Linky</a>
<button id="monofy-cloud-save" type="button" hidden>Salvar o trabalho atual na conta</button>
<button id="monofy-account-logout" type="button" hidden>Sair</button></nav>
<h3>Meus trabalhos na nuvem</h3><ul id="monofy-cloud-list"></ul>
</dialog>
<script src="conta-monofy.js?v=1"></script></body>`);
swap('function saveCurrentWork() {','function saveCurrentWork() {\n            if ('+cloud+') { document.getElementById("monofy-account-open")?.click(); return; }');
swap('function saveToGoogleDrive() {','function saveToGoogleDrive() {\n            if ('+cloud+') return;');
swap("localStorage.setItem('monografia_slides', JSON.stringify(state.slides));","if (!"+cloud+") localStorage.setItem('monografia_slides', JSON.stringify(state.slides));");
const slideStore="localStorage.setItem('monografia_slides', JSON.stringify(state.slides));";
const restore=html.indexOf('function restoreSlideBundle');
if(restore<0 || !html.slice(restore).includes(slideStore)) throw new Error('Missing slide restoration');
html=html.slice(0,restore)+html.slice(restore).replace(slideStore,"if (!"+cloud+") "+slideStore);
for (const key of ['theme','logo','logo_top','logo_size','logo_top_size','text_scale']) {
 html=html.replace("localStorage.setItem('monografia_slide_"+key+"'", "if (!"+cloud+") localStorage.setItem('monografia_slide_"+key+"'");
}
html=html.replaceAll('if (state.history.length > 0) {','if (!'+cloud+' && state.history.length > 0) {').replaceAll('if (state.history && state.history.length > 0) {','if (!'+cloud+' && state.history && state.history.length > 0) {');
swap('${node.innerText}</span>', '${escapeHtmlForImport(node.innerText)}</span>');
swap('${sec.title}</span>', '${escapeHtmlForImport(sec.title)}</span>');
await writeFile(path,html);
await copyFile(new URL('../conta-monofy.js',import.meta.url),new URL('../dist/conta-monofy.js',import.meta.url));
const sw=new URL('../dist/sw.js',import.meta.url);
let worker=await readFile(sw,'utf8');
const mark="self.addEventListener('fetch', (event) => {";
if (!worker.includes(mark)) throw new Error('Missing service worker fetch listener');
worker=worker
 .replace(/(const CACHE_NAME\s*=\s*'[^']+)';/, "$1-account1';")
 .replace(mark,mark+"\n  const accountPath = new URL(event.request.url).pathname;\n  if (accountPath === '/api/monofy-account' || accountPath === '/api/monofy-linky-callback') return;")
 .replace("  'index.html',", "  'index.html',\n  'conta-monofy.js?v=1',");
await writeFile(sw,worker);
