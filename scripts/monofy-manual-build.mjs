import {copyFile, readFile, writeFile} from 'node:fs/promises';
const edit=async(path,target,replacement)=>{
  const s=await readFile(path,'utf8');
  if(s.split(target).length!==2)throw Error('Ponto de integração Monofy não encontrado: '+target);
  await writeFile(path,s.replace(target,()=>replacement));
};
for(const name of ['monofy-manual.js','monofy-manual.css'])await copyFile(name,'dist/'+name);
await edit('dist/index.html','</head>','<link rel="stylesheet" href="monofy-manual.css?v=1">\n</head>');
await edit('dist/index.html','</body>','<script src="monofy-manual.js?v=1"></script>\n</body>');
await edit('dist/index.html','        pdfjsLib.GlobalWorkerOptions.workerSrc', '        if(window.pdfjsLib)pdfjsLib.GlobalWorkerOptions.workerSrc');
await edit('dist/index.html','                projectType,','                projectType,\n                normTemplateId: state.activeNormTemplateId,');
await edit('dist/index.html','            doc=structuredClone(doc);','            doc=structuredClone(doc);\n            if(doc.normTemplateId && doc.normTemplateId!==state.activeNormTemplateId){\n                const norm=getAllNormTemplates().find(t=>t.id===doc.normTemplateId);\n                if(norm)applyNormTemplate(norm);\n            }');
await edit('dist/index.html','            if(doc.logo) setCustomLogo(doc.logo);',"            setCustomLogo(doc.logo||'');");
await edit('dist/index.html',"            document.getElementById('out-logo').src = base64;\n            document.getElementById('logo-preview-img').src = base64;\n            document.getElementById('logo-preview-img').classList.remove('hidden-state');\n            document.getElementById('logo-icon').classList.add('hidden-state');","            const output=document.getElementById('out-logo');\n            const preview=document.getElementById('logo-preview-img');\n            for(const image of [output,preview]){\n                if(base64)image.src=base64;else image.removeAttribute('src');\n                image.hidden=!base64;\n            }\n            output.style.display=base64?'inline-block':'none';\n            preview.classList.toggle('hidden-state',!base64);\n            document.getElementById('logo-icon').classList.toggle('hidden-state',!!base64);");
await edit('dist/index.html','        async function callAI(prompt, cost, reason) {',`        async function callAI(prompt, cost, reason) {
            if(window.monofySharedAccount?.()?.signedIn!==true){
                await window.monofyRefreshSharedAccount?.();
                if(window.monofySharedAccount?.()?.signedIn!==true){
                    if(reason!=='ai_autocomplete')window.monofyOpenAccount?.();
                    throw new Error('Entre com Linky para usar a IA.');
                }
            }`);
await edit('dist/hub.js',"        hubOpenEditor();\n        window.monofyOpenUiChat(false,{fromHome:true});","        window.monofyOpenUiChat(false,{fromHome:true});");
await edit('dist/drive-sync.js','if (proj && proj.id && !known[proj.id]) {','if (proj && proj.id && !known[proj.id] && !window.monofyWasRemoved?.(proj.id)) {');
await edit('dist/ui-chat.js','  window.monofyOpenUiChat=(useMaterial=false,{fromHome=false}={})=>{',`  const fitComposer=()=>{
    input.style.height='auto';input.removeAttribute('data-long');
    const h=input.scrollHeight;if(h>110)input.dataset.long='';
    input.style.height=Math.max(46,Math.min(110,h))+'px';
  };
  input.addEventListener('input',fitComposer);
  form.addEventListener('submit',()=>requestAnimationFrame(fitComposer));
  window.addEventListener('resize',()=>{if(chat.open)fitComposer();});
  window.monofyOpenUiChat=async(useMaterial=false,{fromHome=false}={})=>{
    if(chat.open||window.monofyOpeningChat)return;
    if(window.monofySharedAccount?.()?.signedIn!==true){
      window.monofyOpeningChat=true;
      try{await window.monofyRefreshSharedAccount?.();}
      finally{window.monofyOpeningChat=false;}
      if(window.monofySharedAccount?.()?.signedIn!==true){window.monofyOpenAccount?.();return;}
    }
    if(fromHome)window.hubOpenEditor?.({skipOnboarding:true});`);
await edit('dist/ui-chat.js','viewport();chat.showModal();fill();refresh();','viewport();chat.showModal();fill();refresh();fitComposer();');
const versions=[
  [/monofy-home-catalog\.js\?v=\d+/g,'monofy-home-catalog.js?v=4'],
  [/monofy-home-create\.js\?v=\d+/g,'monofy-home-create.js?v=18'],
  [/monofy-home-fan\.js\?v=\d+/g,'monofy-home-fan.js?v=4'],
  [/project-home\.js\?v=\d+/g,'project-home.js?v=2'],
  [/(hub\.js|ui-chat\.js|drive-sync\.js)\?v=([\w.-]+)/g,'$1?v=$2-manual1']
];
for(const p of ['dist/index.html','dist/sw.js']){
  let s=await readFile(p,'utf8');for(const [a,b] of versions)s=s.replace(a,b);
  if(p.endsWith('sw.js'))s=s.replace(/(const CACHE_NAME = '[^']+)/,'$1-manual1').replace("  'index.html',",`  'index.html',
  'monofy-manual.js?v=1',
  'monofy-manual.css?v=1',
  'monofy-resource-pages.js?v=1',
  'monofy-resource-pages.css?v=1',`);
  await writeFile(p,s);
}
