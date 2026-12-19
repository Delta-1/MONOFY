import {copyFile,readFile,writeFile} from 'node:fs/promises';
const assets=['monofy-apa.js','monofy-apa.css','monofy-apa-format.mjs'];
for(const asset of assets)await copyFile(asset,'dist/'+asset);
const page='dist/index.html';
const input=await readFile(page,'utf8');
const end="capaMoldura: false, capaAlinhamento: 'center', estiloCitacao: 'ABNT'\n            }\n        ];";
if(input.split(end).length!==2)throw Error('Normas do Monofy mudaram');
let html=input.replace(end,end.replace('\n        ];',`,
            {
                id: 'modelo-basico', nome: 'Modelo normal', builtin: true,
                margens: { mt: 2.54, mb: 2.54, ml: 2.54, mr: 2.54 },
                fonte: "'Tinos', 'Times New Roman', Times, serif", tamanhoFonte: '12pt',
                espacamento: 1.5, recuoParagrafo: 0, papel: 'a4',
                capaMoldura: false, capaAlinhamento: 'center', estiloCitacao: 'livre'
            },
            {
                id: 'apa-estudante', nome: 'APA 7 — estudante', builtin: true,
                margens: { mt: 2.54, mb: 2.54, ml: 2.54, mr: 2.54 },
                fonte: "'Tinos', 'Times New Roman', Times, serif", tamanhoFonte: '12pt',
                espacamento: 2, recuoParagrafo: 1.27, papel: 'carta',
                capaMoldura: false, capaAlinhamento: 'center', estiloCitacao: 'APA'
            },
            {
                id: 'apa-institucional', nome: 'APA — adaptação institucional', builtin: true,
                margens: { mt: 2.54, mb: 2.54, ml: 2.54, mr: 2.54 },
                fonte: "'Tinos', 'Times New Roman', Times, serif", tamanhoFonte: '12pt',
                espacamento: 1.5, recuoParagrafo: 1.27, papel: 'carta',
                capaMoldura: false, capaAlinhamento: 'center', estiloCitacao: 'APA'
            }\n        ];`));
const classicGeneration='        async function generateDocument() {';
if(html.split(classicGeneration).length!==2)throw Error('Controle de geração do Monofy mudou');
html=html.replace(classicGeneration,classicGeneration+"\n            if(window.monofySharedAccount?.()?.admin!==true){window.monofyOpenUiChat?.(false,{fromHome:true});return;}");
const chatPath='dist/ui-chat.js';
let chat=await readFile(chatPath,'utf8');
const once=(a,b)=>{if(chat.split(a).length!==2)throw Error('Entrada do chat Monofy mudou: '+a);chat=chat.replace(a,()=>b);};
once('  function refresh(){','  function refresh(){\n    const accountNow=window.monofySharedAccount?.();\n    completeButton.hidden=!useShared()||(!accountNow?.admin&&(!returnHome||!accountNow?.creditPurchasesEnabled));\n    completeButton.textContent=accountNow?.admin?"Monografia completa":"Encomendar com a UY";');
once('  completeButton.onclick=()=>{','  completeButton.onclick=()=>{\n    if(!returnHome&&window.monofySharedAccount?.()?.admin!==true)return;');
once('  async function ask(complete=null){','  async function ask(complete=null){\n    if(complete?.paid&&!returnHome)return;');
await writeFile(chatPath,chat);
html=html.replace(/ui-chat\.js\?v=([^"]+)/,'ui-chat.js?v=$1-apa2');
await writeFile(page,html.replace('</head>','<link rel="stylesheet" href="monofy-apa.css?v=2">\n</head>').replace('</body>','<script src="monofy-apa.js?v=2"></script>\n</body>'));
const sw='dist/sw.js';
const worker=await readFile(sw,'utf8');
await writeFile(sw,worker.replace(/ui-chat\.js\?v=([^']+)/,'ui-chat.js?v=$1-apa2').replace(/(const CACHE_NAME = '[^']+)/,'$1-apa2').replace("  'index.html',","  'index.html',\n"+assets.map(asset=>"  '"+asset+"?v=2',").join('\n')));
