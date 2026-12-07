import { cp, mkdir, rm } from 'node:fs/promises';
const assets = ['index.html','legacy-studio.html','academic-core.js','academic-export.js','academic.css','academic.js','hub.css','hub.js','drive-sync.js','manifest.json','sw.js','icon','vendor'];
await rm('dist',{recursive:true,force:true});
await mkdir('dist');
for (const asset of assets) await cp(asset,'dist/'+asset,{recursive:true});
