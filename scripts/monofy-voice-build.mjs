import {cp,readFile,writeFile} from 'node:fs/promises';
for(const name of ['monofy-voice.js','monofy-voice.css'])await cp(name,'dist/'+name);
await cp('icon/ui-voice-reactions.webp','dist/icon/ui-voice-reactions.webp');
const path='dist/index.html',html=await readFile(path,'utf8');
if(html.split('</head>').length!==2||html.split('</body>').length!==2)throw Error('Monofy voice: ponto de entrada ausente');
await writeFile(path,html.replace('</head>','<link rel="stylesheet" href="monofy-voice.css?v=5-native">\n</head>').replace('</body>','<script src="monofy-voice.js?v=5-native"></script>\n</body>'));
