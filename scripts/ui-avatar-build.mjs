import {readFile,writeFile} from 'node:fs/promises';

const asset='icon/ui-avatar.webp';
const image=(className,size)=>'<img src="'+asset+'" class="'+className+' monofy-ui-photo" alt="" aria-hidden="true" width="'+size+'" height="'+size+'" decoding="async">';
const read=(file)=>readFile('dist/'+file,'utf8');
const write=(file,data)=>writeFile('dist/'+file,data);
const patch=(src,re,replacement,label)=>{
  const next=src.replace(re,()=>replacement);
  if(next===src)throw Error('Monofy avatar: '+label);
  return next;
};

const chat=await read('ui-chat.js');
await write('ui-chat.js',patch(chat,/<span class="muc-avatar"[^>]*>[^<]*<\/span>/,image('muc-avatar',34),'cabeçalho do chat'));

const guide=await read('guia-classico.js');
const trigger=guide.replace(/^([ \t]*trigger\.innerHTML = ')[^\n]*(';)[ \t]*$/m,
  (_,start,end)=>start+image('monofy-ui-trigger-photo',21)+'<span>Criar com a Uí</span>'+end);
if(trigger===guide)throw Error('Monofy avatar: botão de criação');
await write('guia-classico.js',trigger.replace(/trigger\.title = '[^']+';/,"trigger.title = 'Criar com a Uí';"));

const hub=await read('hub.js');
const nav=/<span class=\\"mu-nav-mark\\">\s*<svg[^]*?<\/svg><\/span>/;
const navPhoto=JSON.stringify('<span class="mu-nav-mark">'+image('monofy-ui-nav-photo',39)+'</span>').slice(1,-1);
await write('hub.js',patch(hub,nav,navPhoto,'botão de navegação'));

const css=await read('ui-chat.css');
await write('ui-chat.css',css+String.raw`
.monofy-ui-photo{display:block;object-fit:cover;object-position:center;flex:none}
.muc-heading img.muc-avatar.monofy-ui-photo{display:block;width:2.1rem;height:2.1rem;border-radius:50%}
.mg-trigger .monofy-ui-trigger-photo{width:21px;height:21px;border-radius:50%}
.mu-nav-mark .monofy-ui-nav-photo{width:100%;height:100%;border-radius:inherit}
@media(max-width:400px){.muc-heading img.muc-avatar.monofy-ui-photo{width:1.8rem;height:1.8rem}}
`);
const bump=(s)=>s.replace(/\b((?:ui-chat\.css|ui-chat\.js|guia-classico\.js|hub\.js)\?v=[\w.-]+)/g,'$1-uiavatar1');
await write('index.html',bump(await read('index.html')));
await write('sw.js',bump(await read('sw.js')).replace(/(const CACHE_NAME\s*=\s*['"])([^'"]+)/,'$1$2-uiavatar1').replace("'index.html',","'index.html',\n  '"+asset+"',"));
