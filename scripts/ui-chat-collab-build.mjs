import {cp,readFile,writeFile} from 'node:fs/promises';
const path='dist/ui-chat.js', html='dist/index.html', worker='dist/sw.js';
for(const name of ['monofy-collab.js','monofy-collab.css'])await cp(name,'dist/'+name);
const once=(s,a,b)=>{if(s.split(a).length!==2)throw Error('Monofy prévia: '+a);return s.replace(a,()=>b);};
const anchor="    q('[data-muc-close]').focus({preventScroll:true});";
const inject=[
  "    const peekProject=()=>{",
  "      if(key==='home')return null;",
  "      const context=editorContext();",
  "      return context?{id:key,title:context.title,text:context.rascunho||''}:null;",
  "    };",
  "    const peekDraft=()=>session.turns.findLast(turn=>turn.draft)?.draft||null;",
  "    window.monofyAttachCollabPreview?.(chat,{",
  "      read:()=>({scope:key,project:peekProject(),draft:peekDraft()}),",
  "      figure:figureImage,",
  "      editor:(button)=>{",
  "        const draft=peekDraft();if(draft){openDraft(draft,button);return;}",
  "        if(!peekProject())return;",
  "        close(true);window.hubOpenEditor?.();if(typeof switchTab==='function')switchTab('generator');",
  "      },",
  "      invite:(prompt)=>{if(!input.value.trim())input.value=prompt;input.focus();},",
  "    });",
].join('\n');
await writeFile(path,once(await readFile(path,'utf8'),anchor,inject+'\n'+anchor));
let page=await readFile(html,'utf8');
page=once(page,'</head>','<link rel="stylesheet" href="monofy-collab.css?v=2">\n</head>');
page=once(page,'</body>','<script src="monofy-collab.js?v=2"></script>\n</body>');
page=page.replace(/ui-chat\.js\?v=([^"]+)/,'ui-chat.js?v=$1-preview2');
await writeFile(html,page);
const sw=await readFile(worker,'utf8');
await writeFile(worker,once(sw,"  'index.html',","  'index.html',\n  'monofy-collab.js?v=2',\n  'monofy-collab.css?v=2',").replace(/ui-chat\.js\?v=([^']+)/,"ui-chat.js?v=$1-preview2").replace(/(const CACHE_NAME = '[^']+)/,"$1-preview2"));
