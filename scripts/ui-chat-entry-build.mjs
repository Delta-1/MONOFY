import {cp,mkdir,readFile,readdir,writeFile} from 'node:fs/promises';
const hubPath='dist/hub.js',htmlPath='dist/index.html',cssPath='dist/project-home.css',workerPath='dist/sw.js';
const exact=(s,a,b)=>{if(s.split(a).length!==2)throw Error('Monofy início: '+a);return s.replace(a,()=>b);};
const replaceBetween=(s,a,b,newText,after=0)=>{const p=s.indexOf(a,after),q=s.indexOf(b,p+a.length);if(p<0||q<0)throw Error('Monofy início: '+a);return s.slice(0,p)+newText+s.slice(q);};
const mark='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"><path d="M12 2.5 14.6 9.4l6.9 2.6-6.9 2.6-2.6 6.9-2.6-6.9L2.5 12l6.9-2.6Z"/></svg>';
const home='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m3.5 10 8.5-6.8 8.5 6.8V20H14v-5h-4v5H3.5z"/></svg>';
const folder='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19h16a1.3 1.3 0 0 0 1.3-1.3V9.8A1.8 1.8 0 0 0 19.5 8H12L9 5H4a1.3 1.3 0 0 0-1.3 1.3v11.4A1.3 1.3 0 0 0 4 19z"/></svg>';
const more='<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>';
let hub=await readFile(hubPath,'utf8');
const good='                // Histórico';
const renderAt=hub.indexOf('    function renderHub()');
hub=replaceBetween(hub,"        var name = safeName();",good,`        hub.innerHTML = ${JSON.stringify('<div class="mu-home-shell"><header class="mu-home-head"><div class="mu-home-head-inner"><div class="mu-brand"><img src="icon/icon.png" alt="" width="34" height="34"><span>Monofy</span></div><details class="mu-options"><summary aria-label="Opções">'+more+'</summary><div><button type="button" onclick="window.monofyProjectHome.announce(\'account\')">Entrar</button><button type="button" onclick="window.monofyProjectHome.announce(\'credits\')">Créditos</button><button type="button" onclick="enterAppFocus(\'settings\')">Ajustes</button></div></details></div></header><main class="mu-home-main"><section class="mu-hero" aria-label="Comece com a Uí"><span class="mu-hero-mark">'+mark+'</span><h1>O que vamos criar hoje?</h1><p>Converse com a Uí para transformar uma ideia em um trabalho. Você pode revisar tudo no editor quando quiser.</p></section><section class="mu-projects" id="mu-home-projects" tabindex="-1">')} +
`,renderAt);
hub=exact(hub,"'<div class=\"grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4\">' + historyCardsHtml() + '</div>' +","'<div class=\"mu-project-grid\">' + (historyCardsHtml() || '<p class=\"mu-empty\">Seus trabalhos vão aparecer aqui.</p>') + '</div>' +");
hub=exact(hub,"            '</main>' +\n        '</div>';","        "+JSON.stringify('</section><details class="mu-manual"><summary>Ferramentas manuais</summary><div><button type="button" onclick="monofyNovoTrabalho()">Novo trabalho</button><button type="button" onclick="monofyPaste()">Colar texto</button><button type="button" onclick="hubOpenEditor()">Abrir editor</button></div></details></main><nav class="mu-nav" aria-label="Navegação do Monofy"><div><button type="button" onclick="monofyHomeGo(false)" aria-current="page">'+home+'<span>Início</span></button><button type="button" class="mu-nav-ui" onclick="monofyHomeOpenChat()" aria-label="Conversar com a Uí"><span class="mu-nav-mark">'+mark+'</span><span>Uí</span></button><button type="button" onclick="monofyHomeGo(true)">'+folder+'<span>Projetos</span></button></div></nav></div>')+";");
hub=exact(hub,"    function renderHub() {",`    window.monofyHomeGo=function(projects){
        const hub=el('hub-screen'),nav=hub?.querySelector('.mu-nav');
        if(!hub||!nav)return;
        const buttons=nav.querySelectorAll('button');
        buttons[0].removeAttribute('aria-current');buttons[2].removeAttribute('aria-current');
        buttons[projects?2:0].setAttribute('aria-current','page');
        const smooth=matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth';
        if(projects){const region=el('mu-home-projects');region?.focus({preventScroll:true});region?.scrollIntoView({block:'start',behavior:smooth});}
        else hub.scrollTo({top:0,behavior:smooth});
    };
    window.monofyHomeOpenChat=function(){
        if(typeof window.monofyOpenUiChat!=='function')return;
        hubOpenEditor();
        window.monofyOpenUiChat(false,{fromHome:true});
    };

    function renderHub() {`);
await writeFile(hubPath,hub);
const css=await readFile(cssPath,'utf8');
await writeFile(cssPath,css+`
#splash-screen{transition:opacity .16s ease,visibility .16s ease}
body:has(#hub-screen:not(.hidden-state):not(.pointer-events-none)) #app-screen.pointer-events-none{transition-duration:0s}
#hub-screen{--mu-bg:#fafafa;--mu-surface:#fff;--mu-ink:#181820;--mu-dim:#626474;--mu-line:#e2e1e9;--mu-accent:#6343ce;--mu-soft:#eee9fb;--mu-focus:#6d50d0;isolation:isolate}
.dark #splash-screen{transition:opacity .16s ease,visibility .16s ease}
body:has(#hub-screen:not(.hidden-state):not(.pointer-events-none)) #app-screen.pointer-events-none{transition-duration:0s}
#hub-screen{--mu-bg:#17171b;--mu-surface:#202025;--mu-ink:#f1f0f4;--mu-dim:#b5b1bf;--mu-line:#37353e;--mu-accent:#b79cff;--mu-soft:#302548;--mu-focus:#b99aff}
#hub-screen .mu-home-shell{min-height:100%;background:var(--mu-bg);color:var(--mu-ink);font-family:system-ui,-apple-system,sans-serif}
.mu-home-head{position:sticky;top:0;z-index:4;border-bottom:1px solid var(--mu-line);background:var(--mu-bg)}
.mu-home-head-inner{max-width:1120px;margin:auto;padding:.6rem max(1rem,env(safe-area-inset-right)) .6rem max(1rem,env(safe-area-inset-left));display:flex;align-items:center;justify-content:space-between;min-height:60px}
.mu-brand{display:flex;align-items:center;gap:.55rem;font-weight:730;letter-spacing:-.02em}.mu-brand img{border-radius:10px}
.mu-options{position:relative}.mu-options summary{list-style:none;width:44px;height:44px;display:grid;place-items:center;cursor:pointer;border-radius:14px}.mu-options summary::-webkit-details-marker{display:none}.mu-options svg{width:20px}.mu-options>div{position:absolute;right:0;top:calc(100% + 4px);min-width:154px;padding:.4rem;background:var(--mu-surface);border:1px solid var(--mu-line);border-radius:16px;box-shadow:0 10px 26px #17132322}.mu-options button{display:block;width:100%;text-align:left;min-height:43px;padding:.45rem .75rem;border-radius:10px}.mu-options button:hover,.mu-options summary:hover{background:var(--mu-soft)}
.mu-home-main{max-width:1120px;margin:auto;padding:0 max(1rem,env(safe-area-inset-right)) calc(115px + env(safe-area-inset-bottom,0px)) max(1rem,env(safe-area-inset-left))}
.mu-hero{max-width:660px;margin:auto;padding:clamp(52px,12vh,128px) .3rem clamp(50px,10vh,103px);text-align:center;animation:mu-enter 320ms cubic-bezier(.2,.8,.25,1) both}
.mu-hero-mark{display:grid;place-items:center;width:54px;height:54px;margin:0 auto 1.2rem;border-radius:18px;background:var(--mu-soft);color:var(--mu-accent)}.mu-hero-mark svg{width:29px}
.mu-hero h1{font-size:clamp(2rem,7.1vw,3.65rem);font-weight:720;line-height:1.1;letter-spacing:-.055em;text-wrap:balance}
.mu-hero p{max-width:460px;margin:.9rem auto 0;color:var(--mu-dim);font-size:clamp(.94rem,1.8vw,1.08rem);line-height:1.6;text-wrap:pretty}
.mu-projects{scroll-margin-top:82px;border-top:1px solid var(--mu-line);padding:1.3rem 0 .6rem}.mu-project-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:.8rem}.mu-empty{color:var(--mu-dim);font-size:.91rem;padding:.75rem 0}.mu-projects:focus{outline:none}
#hub-screen .mu-projects h2,#hub-screen .mu-project-grid h4{color:var(--mu-ink)}
#hub-screen .mu-project-grid .hub-proj-card{background:var(--mu-surface);border-color:var(--mu-line);box-shadow:none}
#hub-screen .mu-project-grid p,#hub-screen .mu-project-grid div.text-slate-400{color:var(--mu-dim)}
#hub-screen .mu-project-grid button{background:var(--mu-soft);color:var(--mu-ink)}
#hub-screen .mu-project-grid button:hover{background:var(--mu-accent);color:white}
.dark #hub-screen .mu-project-grid button:hover{color:#231439}
#hub-screen .mu-project-grid .hub-proj-card>div:first-child>div{background:var(--mu-soft);color:var(--mu-accent)}
.mu-manual{border-top:1px solid var(--mu-line);margin-top:1rem;padding:.45rem 0;color:var(--mu-dim);font-size:.85rem}.mu-manual summary{padding:.5rem 0;cursor:pointer}.mu-manual div{display:flex;flex-wrap:wrap;gap:.5rem;padding:.3rem 0}.mu-manual button{padding:.45rem .7rem;min-height:44px;border-radius:12px;border:1px solid var(--mu-line);color:var(--mu-ink);background:var(--mu-surface)}
.mu-nav{position:fixed;left:0;right:0;bottom:0;z-index:155;background:var(--mu-surface);border-top:1px solid var(--mu-line);padding:4px max(.5rem,env(safe-area-inset-right)) calc(3px + env(safe-area-inset-bottom,0px)) max(.5rem,env(safe-area-inset-left))}
.mu-nav>div{display:grid;grid-template-columns:1fr 1fr 1fr;align-items:center;max-width:650px;margin:auto}
.mu-nav button{min-width:0;min-height:60px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.22rem;border-radius:14px;color:var(--mu-dim);font-size:.72rem;font-weight:650;transition:background-color 150ms,color 150ms,transform 160ms}
.mu-nav button[aria-current=page]{color:var(--mu-accent)}.mu-nav button>svg{width:23px;height:23px}
.mu-nav button:active{transform:scale(.94)}.mu-nav-mark{width:39px;height:39px;display:grid;place-items:center;border-radius:14px;background:var(--mu-accent);color:#fff;box-shadow:0 3px 12px #6343ce38}.dark .mu-nav-mark{color:#231439}.mu-nav-mark svg{width:23px;height:23px}.mu-nav button.mu-nav-ui{color:var(--mu-ink);font-weight:750;padding:2px 0}
@media(hover:hover){.mu-nav button:hover{background:var(--mu-soft)}}
@supports(backdrop-filter:blur(1px)){.mu-nav{background:color-mix(in srgb,var(--mu-surface) 89%,transparent);backdrop-filter:blur(16px)}}
@media(prefers-reduced-transparency:reduce),(prefers-contrast:more){.mu-nav{background:var(--mu-surface);backdrop-filter:none}}
@media(max-width:480px){.mu-project-grid{grid-template-columns:minmax(0,1fr)}.mu-project-grid .hub-proj-card{min-height:0}}
@media(prefers-reduced-motion:reduce){#splash-screen{transition:none}.splash-logo-anim,.splash-text-anim,.mu-hero{animation:none}.mu-nav button{transition:none}.mu-nav button:active{transform:none}}
.mu-home-shell :focus-visible{outline:2px solid var(--mu-focus);outline-offset:2px}
@keyframes mu-enter{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
#monofy-update-notice{position:fixed;z-index:160;top:max(.75rem,env(safe-area-inset-top));left:50%;transform:translateX(-50%);max-width:calc(100% - 24px);width:max-content;display:flex;align-items:center;gap:.45rem;padding:.55rem .7rem;border-radius:13px;border:1px solid var(--mw-border,#dedbe6);background:var(--mw-paper,#fff);color:var(--mw-text,#191a23);font-size:.82rem;box-shadow:0 5px 22px #16132c24}
#monofy-update-notice button{min-height:40px;padding:.35rem .6rem;border-radius:8px;font-weight:720;background:var(--mw-fill,#eee9fb)}
`);

const bust=s=>s.replaceAll('hub.js?v=classic-3','hub.js?v=classic-4').replaceAll('project-home.css?v=1','project-home.css?v=2');
let index=bust(await readFile(htmlPath,'utf8'));
index=exact(index,`            setTimeout(() => {
                splash.classList.add('splash-hide');
                setTimeout(() => splash.remove(), 600);
            }, 900);`,`            requestAnimationFrame(() => {
                splash.classList.add('splash-hide');
                setTimeout(() => splash.remove(), 200);
            });`);
const start=index.indexOf('            let _swReloaded = false;');
const end=index.indexOf("            window.addEventListener('load', () => {",start);
if(start<0||end<0)throw Error('Recarregamento de atualização não encontrado');
index=index.slice(0,start)+`            let hadMonofyController = !!navigator.serviceWorker.controller;
            navigator.serviceWorker.addEventListener('controllerchange', () => {
                const hasNewController = !!navigator.serviceWorker.controller;
                if (hasNewController && hadMonofyController && !document.getElementById('monofy-update-notice')) {
                    const note=document.createElement('div');
                    note.id='monofy-update-notice';
                    note.setAttribute('role','status');
                    note.textContent='Atualização disponível. ';
                    const refresh=document.createElement('button');
                    refresh.type='button';refresh.textContent='Recarregar';
                    refresh.onclick=()=>{if(confirm('Salve ou copie seu trabalho antes de recarregar. Recarregar agora?'))location.reload();};
                    const dismiss=document.createElement('button');
                    dismiss.type='button';dismiss.textContent='×';dismiss.setAttribute('aria-label','Dispensar aviso');
                    dismiss.onclick=()=>note.remove();
                    note.append(refresh,dismiss);document.body.append(note);
                }
                hadMonofyController = hasNewController;
            });
`+index.slice(end);
await writeFile(htmlPath,index);
const sw=await readFile(workerPath,'utf8');
const cache=sw.match(/const CACHE_NAME = 'monofy-cache-[^']+';/);
if(!cache)throw Error('Versão do cache não encontrada');
await writeFile(workerPath,bust(sw).replace(cache[0],"const CACHE_NAME = 'monofy-cache-home-ui-1';"));

const expectedFan=['studio.webp','slides.webp','monografia.webp','ui.webp'];
const previews=await readdir('monofy-previews').catch(error=>{if(error.code==='ENOENT')return [];throw error;});
if(expectedFan.every(file=>previews.includes(file))){
  await mkdir('dist/monofy-previews',{recursive:true});
  for(const file of ['studio.webp','slides.webp','monografia.webp','ui.webp'])await cp('monofy-previews/'+file,'dist/monofy-previews/'+file);
  await cp('monofy-home-fan.js','dist/monofy-home-fan.js');
  await cp('monofy-home-fan.css','dist/monofy-home-fan.css');
  const fanHtml=await readFile(htmlPath,'utf8');
  await writeFile(htmlPath,exact(exact(fanHtml,'</head>','<link rel="stylesheet" href="monofy-home-fan.css?v=1">\n</head>'),'</body>','<script src="monofy-home-fan.js?v=1"></script>\n</body>'));
  const fanWorker=await readFile(workerPath,'utf8');
  await writeFile(workerPath,exact(fanWorker,"  'index.html',","  'index.html',\n  'monofy-home-fan.js?v=1',\n  'monofy-home-fan.css?v=1',\n  'monofy-previews/studio.webp',\n  'monofy-previews/slides.webp',\n  'monofy-previews/monografia.webp',\n  'monofy-previews/ui.webp',").replace("const CACHE_NAME = 'monofy-cache-home-ui-1';","const CACHE_NAME = 'monofy-cache-home-ui-2';"));
}
