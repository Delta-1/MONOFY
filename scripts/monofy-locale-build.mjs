import {cp,readFile,writeFile} from 'node:fs/promises';
for(const file of ['monofy-locale.js','monofy-locale.css'])await cp(file,'dist/'+file);
const index='dist/index.html', chatPath='dist/ui-chat.js', swPath='dist/sw.js';
const html=await readFile(index,'utf8');
if(!html.includes('</head>')||!html.includes('</body>'))throw Error('Editor clássico ausente');
const version=src=>src.replaceAll('ui-chat.js?v=1','ui-chat.js?v=locale1');
await writeFile(index,version(html).replace('</head>','<link rel="stylesheet" href="monofy-locale.css?v=1">\n</head>').replace('</body>','<script src="monofy-locale.js?v=1"></script>\n</body>'));
let chat=await readFile(chatPath,'utf8');
const tAnchor="  const $=id=>document.getElementById(id);";
if(!chat.includes(tAnchor))throw Error('Chat da Uí não encontrado');
chat=chat.replace(tAnchor,tAnchor+"\n  const local=(text,params={})=>window.monofyLocale?.t(text,params)??text.replace('{n}',String(params.n??'{n}'));");
for(const key of ["Uí está preparando a resposta…","Gemini não configurado. A estrutura manual e a pesquisa continuam disponíveis.","O rascunho chegou incompleto. Peça uma versão mais curta ou monte uma estrutura sem IA.","Veja a estrutura abaixo e revise o que ainda falta.","Nova monografia","Introdução","Objetivos","Referencial teórico","Metodologia","Considerações finais","[Apresente o tema, o problema de pesquisa e a relevância do trabalho.]","[Defina o objetivo geral e os objetivos específicos.]","[Organize os conceitos com base nas fontes que você consultou.]","[Explique o tipo de pesquisa, como os dados foram coletados e como serão analisados.]","[Retome o problema e registre as conclusões que o material permite.]","Não foi possível abrir o rascunho. A prévia continua aqui.","Você","MODELO EDITÁVEL","RASCUNHO GERADO","Ver prévia do trabalho","Abrir no editor","Como posso ajudar?","Conte seu tema, o tipo de trabalho e o que você já pesquisou. A Uí pode ajudar a organizar as ideias e montar um rascunho.","Quero começar uma monografia","Quero fazer uma monografia sobre ","Montei um esqueleto editável. Os campos entre colchetes são orientações para você preencher, não conteúdo pesquisado.","Começar outra conversa? As mensagens desta conversa serão descartadas.","O Gemini ainda não está configurado neste navegador. Posso montar um modelo com seções pra você começar sem IA.","Uí está escrevendo","Não consegui carregar a resposta. Confira a conexão ou a chave e tente de novo. Você também pode montar uma estrutura sem IA."]){
  const literal="'"+key.replaceAll("'","\\'")+"'";
  chat=chat.replaceAll(literal,"local("+literal+")");
}
const metadata="turn.draft.sections.length+' seções · Confira o conteúdo e as fontes antes de entregar.'";
chat=chat.replace(metadata,"local('{n} seções · Confira o conteúdo e as fontes antes de entregar.',{n:turn.draft.sections.length})");
chat=chat.replaceAll(/replace\(\/\^\.\*\?\\b\(\?:sobre\|tema\\s\*:\)\\s\+\/i,''\)/g,"replace(/^.*?(?:\\b(?:sobre|about)\\s+|\\b(?:tema|topic)\\s*:\\s*|次のテーマで論文を書きたい[：:]\\s*)/iu,'')");
const promptStart="Você é Uí, guia de escrita acadêmica. Em português, responda";
const langPrefix=JSON.stringify("Você é Uí, guia de escrita acadêmica. Idioma obrigatório da mensagem, títulos e texto do rascunho: ");
if(chat.includes(promptStart))chat=chat.replace("'"+promptStart,langPrefix+"+(window.monofyLocale?.languageName()||'Brazilian Portuguese')+'. Mantenha as chaves JSON em inglês; responda");
await writeFile(chatPath,chat);
const sw=await readFile(swPath,'utf8');
if(sw.includes("'index.html',"))await writeFile(swPath,version(sw).replace("'index.html',","'index.html',\n  'monofy-locale.js?v=1',\n  'monofy-locale.css?v=1',"));

