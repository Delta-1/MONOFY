import {cp,readFile,writeFile} from 'node:fs/promises';
for(const f of ['monofy-chat-voice.js','monofy-chat-voice.css'])await cp(f,'dist/'+f);
const file='dist/ui-chat.js', html='dist/index.html', worker='dist/sw.js';
const edit=(s,a,b)=>{if(s.split(a).length!==2)throw Error('Monofy voz do chat: '+a);return s.replace(a,()=>b);};
let code=await readFile(file,'utf8');
code=edit(code,'  function refresh(){','  let chatVoice=null,voiceAccount=null;\n  function refresh(){\n    chatVoice?.sync();');
code=edit(code,'    attachments?.render(turn,a);\n    log.append(a);','    attachments?.render(turn,a);\n    chatVoice?.render(turn,a);\n    log.append(a);');
code=edit(code,'    attachments?.clear();completeFields?.close();\n    epoch++;session.turns=[];', '    chatVoice?.reset();\n    attachments?.clear();completeFields?.close();\n    epoch++;session.turns=[];');
code=edit(code,'    fullWriting=false;attachments?.clear();completeFields?.close();','    chatVoice?.clear();chatVoice?.stop();\n    fullWriting=false;attachments?.clear();completeFields?.close();');
code=edit(code,"    attachments?.sync();completeFields?.sync();\n    q('[data-muc-close]').focus",[
"    voiceAccount=window.monofySharedAccount?.().scope||null;",
"    if(!chatVoice)chatVoice=window.monofyMountChatVoice?.(chat,form,{",
"      account:()=>window.monofySharedAccount?.().scope||null,",
"      owner:()=>{const acct=window.monofySharedAccount?.();if(!acct?.signedIn||!acct.scope||acct.scope!==voiceAccount||key!=='home'&&activeProjectKey()!==key)return null;return acct.scope+'\\0'+key;},",
"      attachments:()=>!!attachments?.has(),busy:()=>busy,",
"      setBusy:value=>{busy=value;refresh();},",
"      snapshot:()=>{",
"        const ctx=editorContext();",
"        return {language:window.monofyUiLanguage||'pt-BR',",
"          project:ctx?.title?{title:cap(ctx.title,140),tipo:cap(ctx.tipo,80),disciplina:cap(ctx.disciplina,100),...(include.checked?{rascunho:cap(ctx.rascunho,2500)}:{})}:null,",
"          turns:session.turns.slice(-10).map(t=>({role:t.role==='student'?'student':'assistant',text:cap(t.text,1500)})).filter(t=>t.text)};",
"      },",
"      accept:(transcript,answer,draft)=>{",
"        const student={role:'student',text:transcript};",
"        addFirst(student);const studentArticle=log.lastElementChild;",
"        const turn={role:'assistant',text:answer,draft:draft?result(JSON.stringify({answer,draft})).draft:null};",
"        add(turn);return {turn,article:log.lastElementChild,student,studentArticle};",
"      },",
"    });",
"    attachments?.sync();completeFields?.sync();chatVoice?.sync();",
"    q('[data-muc-close]').focus",
].join('\n'));
await writeFile(file,code);
let page=await readFile(html,'utf8');
page=edit(edit(page,'</head>','<link rel="stylesheet" href="monofy-chat-voice.css?v=2">\n</head>'),'</body>','<script src="monofy-chat-voice.js?v=2"></script>\n</body>');
await writeFile(html,page.replace(/ui-chat\.js\?v=([^"]+)/,'ui-chat.js?v=$1-chatvoice2'));
const sw=edit(await readFile(worker,'utf8'),"  'index.html',","  'index.html',\n  'monofy-chat-voice.js?v=2',\n  'monofy-chat-voice.css?v=2',");
await writeFile(worker,sw.replace(/ui-chat\.js\?v=([^']+)/,'ui-chat.js?v=$1-chatvoice2').replace(/(const CACHE_NAME = '[^']+)/,'$1-chatvoice2'));
