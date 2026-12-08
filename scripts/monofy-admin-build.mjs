import {cp,readFile,writeFile} from 'node:fs/promises';
for(const f of ['monofy-admin.js','monofy-admin.css'])await cp(f,'dist/'+f);
const file='dist/index.html',s=await readFile(file,'utf8');
if(!s.includes('</head>')||!s.includes('</body>'))throw Error('Interface Monofy não encontrada');
await writeFile(file,s.replace('</head>','<link rel="stylesheet" href="monofy-admin.css?v=1">\n</head>').replace('</body>','<script src="monofy-admin.js?v=1"></script>\n</body>'));

