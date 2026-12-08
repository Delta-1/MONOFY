import {cp,readFile,writeFile} from 'node:fs/promises';
for(const file of ['pesquisa-guia.js','pesquisa-guia.css'])await cp(file,'dist/'+file);
const path='dist/index.html';
const html=await readFile(path,'utf8');
if(!html.includes('</head>')||!html.includes('</body>')||!html.includes('id="floating-controls"'))throw Error('Controles clássicos não encontrados para a pesquisa');
await writeFile(path,html.replace('</head>','<link rel="stylesheet" href="pesquisa-guia.css?v=1">\n</head>').replace('</body>','<script src="pesquisa-guia.js?v=1"></script>\n</body>'));

