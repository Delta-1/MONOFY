import {cp,readFile,writeFile} from 'node:fs/promises';
for(const file of ['ui-chat.js','ui-chat.css','ui-chat-files.js'])await cp(file,'dist/'+file);
const index='dist/index.html';
const html=await readFile(index,'utf8');
if(!html.includes('</head>')||!html.includes('</body>'))throw Error('Editor clássico ausente');
await writeFile(index,html.replace('</head>','<link rel="stylesheet" href="ui-chat.css?v=2">\n</head>').replace('</body>','<script src="ui-chat-files.js?v=1"></script>\n<script src="ui-chat.js?v=1"></script>\n</body>'));
const swPath='dist/sw.js';
const sw=await readFile(swPath,'utf8');
if(sw.includes("'index.html',"))await writeFile(swPath,sw.replace("'index.html',","'index.html',\n  'ui-chat-files.js?v=1',\n  'ui-chat.js?v=1',\n  'ui-chat.css?v=2',"));

