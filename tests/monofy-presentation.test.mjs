import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {webcrypto} from 'node:crypto';

const source=await readFile(new URL('../monofy-presentation.js',import.meta.url),'utf8');
const deck={title:'Uma apresentação',slides:[{type:'cover',heading:'Capa',body:''}],script:'Notas'};
function setup(entries=[],active=null){
  const state={history:structuredClone(entries),slides:[]};
  const node=()=>({children:[],append(...children){this.children.push(...children);}});
  let opened=active,selectedTab=null,allow=false,prompts=0,status='',closed=false;
  const writes=[];
  const context={
    state,structuredClone,crypto:webcrypto,document:{createElement:node},localStorage:{setItem:(k,v)=>writes.push([k,v])},
    monofyFlushPending(){},monofyCurrentHistoryEntry:()=>state.history.find(item=>item.id===opened),
    confirm(){prompts++;return allow;},newSlideObj:(type)=>({id:webcrypto.randomUUID(),type}),
    applyDocumentState(entry){opened=entry.id;state.slides=structuredClone(entry.slides);},
    restoreSlideBundle(entry){state.slides=structuredClone(entry.slides);},
    setCustomLogo(){},window:{hubOpenEditor({tab}){selectedTab=tab;}}
  };
  runInNewContext(source,context);
  function click(turn,resolveProject=t=>t.presentationProject){
    const out=node();
    context.window.monofyPresentation.render(turn,out,{resolveProject,persist(){},linkProject(){},close(){closed=true;},status(msg){status=msg;}});
    out.children[0].children.find(x=>x.textContent==='Abrir editor de slides').onclick();
  }
  return {state,click,writes,permit:()=>allow=true,view:()=>({opened,selectedTab,prompts,status,closed})};
}
test('slides attach to the source monograph without changing the open unrelated project',()=>{
  const monograph={id:'monograph',title:'Trabalho',sections:[{content:'Texto integral'}],references:['Referência'],cover:{stu:'Estudante'},slides:[]};
  const other={id:'elsewhere',sections:[{content:'Não alterar'}],slides:[{heading:'Outro'}]};
  const s=setup([other,monograph],other.id);
  const turn={presentation:deck,presentationProject:null};
  s.click(turn,()=>monograph.id);
  assert.equal(turn.presentationProject,monograph.id);
  assert.equal(s.view().opened,monograph.id);
  assert.equal(s.view().selectedTab,'slides');
  assert.deepEqual(s.state.history[0],other);
  assert.equal(s.state.history.length,2);
  assert.deepEqual(s.state.history[1].sections,monograph.sections);
  assert.deepEqual(s.state.history[1].references,monograph.references);
  assert.equal(s.state.history[1].slides[0].students,'Estudante');
});
test('reopening the same card preserves slide edits and does not confirm or duplicate',()=>{
  const s=setup([{id:'monograph',sections:[{}],slides:[]}],'monograph');
  const turn={presentation:deck,presentationProject:'monograph'};
  s.click(turn);
  s.state.history[0].slides[0].heading='Minha edição';
  s.click(turn);
  assert.equal(s.state.history[0].slides[0].heading,'Minha edição');
  assert.equal(s.view().prompts,0);
  assert.equal(s.writes.length,1);
});
test('new deck requires consent before replacing a saved deck, missing origin cannot open as blank',()=>{
  const s=setup([{id:'monograph',sections:[{}],slides:[{heading:'Original'}],presentationId:'first'}],'monograph');
  s.click({presentation:deck,presentationProject:'missing'});
  assert.match(s.view().status,/projeto original/);
  s.click({presentation:deck,presentationProject:'monograph'});
  assert.equal(s.state.history[0].slides[0].heading,'Original');
  assert.equal(s.writes.length,0);
  s.permit();
  s.click({presentation:deck,presentationProject:'monograph'});
  assert.equal(s.state.history[0].slides[0].heading,'Capa');
});
test('standalone slide requests can be opened repeatedly without creating duplicate projects',()=>{
  const s=setup();
  const turn={presentation:deck};
  s.click(turn);s.click(turn);
  assert.equal(s.state.history.length,1);
  assert.equal(s.state.history[0].projectType,'Apresentação');
  assert.equal(s.writes.length,1);
});
