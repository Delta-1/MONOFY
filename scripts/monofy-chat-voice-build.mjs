import {cp,readFile,writeFile} from 'node:fs/promises';
// Keep the lean chat styling. Do not package microphone or playback code.
await cp('monofy-chat-voice.css','dist/monofy-chat-voice.css');
const file='dist/ui-chat.js', html='dist/index.html', worker='dist/sw.js';
let code=await readFile(file,'utf8');
const bottom="  function drawEditorContext(ctx,container=log){";
if(!code.includes(bottom))throw Error('Monofy chat context: missing editor card');
const old="    card.append(actions);";
if(code.split(old).length!==2)throw Error('Monofy chat context: options changed');
code=code.replace(old,[
 "    if(ctx.rascunho){",
 "      const permission=node('label',null,'muc-project-include');",
 "      const toggle=node('input');toggle.type='checkbox';toggle.checked=include.checked;",
 "      toggle.onchange=()=>{include.checked=toggle.checked;};",
 "      const labels={'pt-BR':'Incluir trechos do editor ao enviar',en:'Include editor excerpts when sending',es:'Incluir fragmentos del editor al enviar',ja:'送信時にエディターの抜粋を含める'};",
 "      permission.append(toggle,document.createTextNode(labels[window.monofyUiLanguage]||labels['pt-BR']));",
 "      card.append(permission);",
 "    }",
 old,
].join('\n'));
await writeFile(file,code);
let page=await readFile(html,'utf8');
page=page.replace('</head>','<link rel="stylesheet" href="monofy-chat-voice.css?v=3-text">\n</head>').replace(/ui-chat\.js\?v=([^"]+)/,'ui-chat.js?v=$1-textonly1');
await writeFile(html,page);
const sw=await readFile(worker,'utf8');
await writeFile(worker,sw.replace("'index.html',","'index.html',\n  'monofy-chat-voice.css?v=3-text',").replace(/ui-chat\.js\?v=([^']+)/,'ui-chat.js?v=$1-textonly1').replace(/(const CACHE_NAME = '[^']+)/,'$1-textonly1'));
