import {cp,readFile,writeFile} from 'node:fs/promises';
for (const file of ['guia-classico.js','guia-classico.css']) await cp(file, 'dist/'+file);
const html = await readFile('dist/index.html','utf8');
if (!html.includes('</head>') || !html.includes('</body>')) throw new Error('Marcações do editor clássico ausentes');
await writeFile('dist/index.html',html
  .replace('</head>','<link rel="stylesheet" href="guia-classico.css">\n</head>')
  .replace('</body>','<script src="guia-classico.js?v=prod3"></script>\n</body>'));
