import {cp,readFile,writeFile} from 'node:fs/promises';
for(const name of ['monofy-voice.js','monofy-voice.css','monofy-voice-pcm.js'])await cp(name,'dist/'+name);
await cp('icon/ui-voice-reactions.webp','dist/icon/ui-voice-reactions.webp');
const path='dist/index.html',html=await readFile(path,'utf8');
if(html.split('</head>').length!==2||html.split('</body>').length!==2)throw Error('Monofy voice: ponto de entrada ausente');
await writeFile(path,html.replace('</head>','<link rel="stylesheet" href="monofy-voice.css?v=7-voice-work">\n</head>').replace('</body>','<script src="monofy-voice.js?v=7-voice-work-quota1-interrupt1"></script>\n</body>'));

const worker='dist/sw.js';
const sw=await readFile(worker,'utf8');
await writeFile(worker,sw.replace(/(const CACHE_NAME\s*=\s*['"])([^'"]+)/,'$1$2-voicework1-interrupt1'));
