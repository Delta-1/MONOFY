import {cp,readFile,writeFile} from 'node:fs/promises';
const files=['dock-mobile.js','dock-mobile.css'];
for(const file of files)await cp(file,'dist/'+file);
const path='dist/index.html';
const html=await readFile(path,'utf8');
if(!html.includes('id="main-dock"')||!html.includes('</head>')||!html.includes('</body>'))throw Error('Controles do editor clássico não encontrados');
const zoomMinimum='Math.max(0.4, Math.min(val, 3))';
if(html.split(zoomMinimum).length!==2)throw Error('Controle de escala do editor clássico mudou');
await writeFile(path,html
 .replace(zoomMinimum,"Math.max(window.matchMedia('(max-width: 1023px)').matches ? 0.3 : 0.4, Math.min(val, 3))")
 .replace('</head>','<link rel="stylesheet" href="dock-mobile.css?v=2">\n</head>')
 .replace('</body>','<script src="dock-mobile.js?v=1"></script>\n</body>'));
const swPath='dist/sw.js';
const sw=await readFile(swPath,'utf8');
if(!sw.includes("'index.html',"))throw Error('Registro de cache clássico não encontrado');
await writeFile(swPath,sw.replace("'index.html',","'index.html',\n  'dock-mobile.js?v=1',\n  'dock-mobile.css?v=2',"));
