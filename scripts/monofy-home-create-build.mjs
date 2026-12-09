import {cp,readFile,writeFile} from 'node:fs/promises';
for(const f of ['monofy-home-create.js','monofy-home-create.css'])await cp(f,'dist/'+f);
const page='dist/index.html', worker='dist/sw.js';
const edit=(s,a,b)=>{if(s.split(a).length!==2)throw Error('Atalhos Monofy: '+a);return s.replace(a,()=>b);};
await writeFile(page,edit(edit(await readFile(page,'utf8'),'</head>','<link rel="stylesheet" href="monofy-home-create.css?v=2">\n</head>'),'</body>','<script src="monofy-home-create.js?v=1"></script>\n</body>'));
const sw=edit(await readFile(worker,'utf8'),"  'index.html',","  'index.html',\n  'monofy-home-create.js?v=1',\n  'monofy-home-create.css?v=2',");
await writeFile(worker,sw.replace(/(const CACHE_NAME = '[^']+)/,'$1-homecreate2'));
