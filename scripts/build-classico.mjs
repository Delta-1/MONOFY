import {cp,mkdir,readFile,rm,writeFile} from 'node:fs/promises';
const files=['index.html','hub.js','hub.css','drive-sync.js','manifest.json','sw.js','icon','vendor','colar-texto.js','recuperar.html','recuperar.js','recuperar.css'];
await rm('dist',{recursive:true,force:true});await mkdir('dist');
for(const file of files)await cp(file,'dist/'+file,{recursive:true});
await cp('node_modules/lucide/dist/umd/lucide.min.js','dist/vendor/lucide-1.89.0.js');
await cp('node_modules/lucide/LICENSE','dist/vendor/LICENSE-lucide.txt');
const edit=async(file,changes)=>{
 let data=await readFile('dist/'+file,'utf8');
 for(const [a,b] of changes){if(!data.includes(a))throw Error('Ponto clássico mudou: '+a);data=data.replace(a,b);}
 await writeFile('dist/'+file,data);
};
await edit('index.html',[
 ['onclick="monofyPresentation.chat()"><i data-lucide="message-circle"></i> Uí</button>','onclick="monofyPresentation.chat()"><i data-lucide="message-circle"></i> UY</button>'],
 ['href="hub.css"','href="hub.css?v=classic-2"'],
 ['.a4-cover-page { padding: 0 !important; }',
  'html, body, #app-screen, #main-canvas { width: auto !important; margin: 0 !important; padding: 0 !important; }\n            #print-area { position: static !important; width: auto !important; }\n            #generated-content { display: block !important; }\n            #print-area .a4-page { min-height: 0; padding: 0 !important; transition: none !important; }\n            #generated-content > .a4-page:not(:has(~ .a4-page)) { break-after: auto; }\n            #print-area .a4-cover-page { padding: 0 !important; min-height: calc(var(--page-h) - 2cm - 2px); }'],
 ['id="hub-screen" class=','id="hub-screen" role="region" aria-label="Início do Monofy" tabindex="0" class='],
 ['https://unpkg.com/lucide@latest','vendor/lucide-1.89.0.js'],
 ['https://unpkg.com/docx@9.7.1/dist/index.umd.cjs','vendor/docx-9.7.1.js'],
 ['https://unpkg.com/mammoth@1.8.0/mammoth.browser.min.js','vendor/mammoth-1.8.0.js'],
 ['src="hub.js?v=43"','src="hub.js?v=classic-1"'],
 ["register('sw.js?v=43')","register('sw.js?v=classic-1')"],
 ['</body>','<script src="colar-texto.js"></script>\n</body>']
]);
await edit('hub.js', [['O que vamos criar hoje?</p>', "O que vamos criar hoje?</p>' +\n'<button type=\"button\" onclick=\"monofyPaste()\" class=\"mb-5 px-4 py-2 rounded-xl text-sm font-semibold bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300\">Colar texto</button>"]]);
await edit('sw.js',[
 ["'hub.css'","'hub.css?v=classic-2'"],
 ['monofy-cache-v43','monofy-cache-classic-1'],
 ['https://unpkg.com/lucide@latest','vendor/lucide-1.89.0.js'],
 ['hub.js?v=43','hub.js?v=classic-1'],
 ["  'index.html',","  'index.html',\n  'colar-texto.js',\n  'vendor/docx-9.7.1.js',"],
 ['return cache.addAll(ASSETS);','return Promise.allSettled(ASSETS.map((asset) => cache.add(asset)));'],
 ['if (key !== CACHE_NAME) return caches.delete(key);','if (key.startsWith("monofy-cache-") && key !== CACHE_NAME) return caches.delete(key);']
]);

await import('./guia-build.mjs');

await import('./institution-logos-build.mjs');

await import('./fluxo-ui-build.mjs');

await import('./dock-mobile-build.mjs');

await import('./pesquisa-guia-build.mjs');
await import('./project-home-build.mjs');

await import('./salvamento-isolado-build.mjs');

await import('./zoom-focal-build.mjs');

await import('./ui-chat-build.mjs');
await import('./ui-chat-entry-build.mjs');

await import("./monofy-locale-build.mjs");
await import("./monofy-admin-build.mjs");
await import("./monofy-account4-build.mjs");

await import("./ui-avatar-build.mjs");

await import('./ui-chat-collab-build.mjs');

await import('./ui-chat-human-build.mjs');

await import('./home-catalog-build.mjs');

await import('./monofy-plans-build.mjs');
await import('./monofy-attachments-build.mjs');

await import('./monofy-profile-build.mjs');

await import('./monofy-chat-voice-build.mjs');
await import('./monofy-home-create-build.mjs');
await import('./monofy-chat-studio-build.mjs');
const worker=await readFile('dist/sw.js','utf8');
await writeFile('dist/sw.js',worker.replace(/(const CACHE_NAME = '[^']+)/,'$1-localicons1-uy1'));
await import('./monofy-resource-pages-build.mjs');
await import('./monofy-manual-build.mjs');

await import('./monofy-apa-build.mjs');
