import {cp,readFile,writeFile} from 'node:fs/promises';
for (const file of ['guia-classico.js','guia-classico.css']) await cp(file, 'dist/'+file);
const html = await readFile('dist/index.html','utf8');
if (!html.includes('</head>') || !html.includes('</body>')) throw new Error('Marcações do editor clássico ausentes');
await writeFile('dist/index.html',html
  .replace('</head>','<link rel="stylesheet" href="guia-classico.css">\n</head>')
  .replace('</body>','<script src="guia-classico.js?v=shared1"></script>\n</body>'));

const swPath='dist/sw.js';
const sw=await readFile(swPath,'utf8');
const marker='  if (event.request.method';
if(!sw.includes(marker))throw new Error('Listener clássico do cache não encontrado');
await writeFile(swPath,sw.replace(marker,"  if (new URL(event.request.url).pathname.startsWith('/api/')) return;\n"+marker));
