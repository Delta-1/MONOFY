import assert from 'node:assert/strict';
import {test} from 'node:test';
import {makeVoice} from '../api/monofy-voice.mjs';
import {seal} from '../server/account-security.mjs';
import {SESSION,readConfig,encryptKey} from '../server/monofy-control.mjs';

const seed=Buffer.alloc(32,42).toString('base64url');
const env={MONOFY_SESSION_KEY:seed,MONOFY_AI_KEY_ENCRYPTION:seed,MONOFY_OWNER_EMAIL:'owner@example.com',
 MONOFY_LINKY_CLIENT_ID:'test',MONOFY_DB_URL:'https://aaaaaaaaaaaaaaaaaaaa.supabase.co',MONOFY_DB_SERVER_KEY:'sb_secret_'+'a'.repeat(25)};
const ttsEnv={...env,MONOFY_ELEVENLABS_API_KEY:'mock_'+'a'.repeat(25)};
const fakeGemini='mock_gemini_'+'a'.repeat(25);
const cfg=readConfig(env);
const identity={subject:'a'.repeat(64),email:env.MONOFY_OWNER_EMAIL,displayName:'Owner'};
const headers={host:'monofy.uwy.app',origin:'https://monofy.uwy.app','content-type':'application/json',cookie:SESSION+'='+seal(cfg.sessionKey,SESSION,identity)};
const body={turns:[{role:'student',text:'Explique o tema.'}],project:{title:'Exemplo',disciplina:'Pesquisa',rascunho:'trecho escolhido',secreto:'não enviar'},language:'pt-BR',audio:true};
const sentinel='Não configurado';
const mp3=Uint8Array.of(73,68,51,0,0,0,0,0,0,0);
const voice='2X9Z76WMMBAwEqPIZQjd';
function mock({ttsOk=true,limit=false,quiet=false}={}){
 const calls=[];
 const fetcher=async(url,opts)=>{
  const href=String(url);calls.push({url:href,method:opts.method,body:opts.body&&JSON.parse(opts.body)});
  if(href.includes('/monofy_app_ai?'))return Response.json([{enabled:true,model:'gemini-model',key_ciphertext:encryptKey(cfg,fakeGemini)}]);
  if(href.includes('/rpc/monofy_app_admit_ai'))return Response.json(limit?'quota':'accepted');
  if(href.includes('/monofy_app_ai_leases?'))return new Response(null,{status:204});
  if(href.includes('generativelanguage.googleapis.com')&&opts.body.includes('nova fala da pessoa')){
   return Response.json({candidates:[{content:{parts:[{text:JSON.stringify(quiet?{transcript:'',answer:'Não deve falar'}:{transcript:'Este objetivo está específico?',answer:'Tá no caminho. Diga qual fenômeno você quer medir ou explicar.'})}]}}]});
  }
  if(href.includes('generativelanguage.googleapis.com')&&opts.body.includes('inlineData'))return Response.json({candidates:[{content:{parts:[{text:JSON.stringify({transcript:'  Olá,   Uí.  '})}]}}]});
  if(href.includes('generativelanguage.googleapis.com'))return Response.json({candidates:[{content:{parts:[{text:JSON.stringify({answer:'O objetivo explica o que queremos estudar.',searchKeywords:'glucose metabolism insulin resistance'})}]}}]});
  if(href.includes('api.crossref.org'))return Response.json({message:{items:[{DOI:'10.1000/ejemplo',title:['Ref da pesquisa'],issued:{'date-parts':[[2020]]}}]}});
  if(href.includes('elevenlabs.io'))return ttsOk?new Response(mp3,{headers:{'content-type':'audio/mpeg'}}):new Response(sentinel,{status:401});
  throw new Error('unexpected destination');
 };
 return {calls,fetcher};
}
async function call(config,spec,m=mock()){
 const out={headers:{}},r={setHeader(k,v){out.headers[k]=v;},status(code){out.status=code;return this;},json(payload){out.body=payload;return this;}};
 await makeVoice(config,m.fetcher)({method:'POST',headers,body,...spec},r);
 return {...out,calls:m.calls};
}
test('require account and same origin before tools',async()=>{
 const unauth=await call(ttsEnv,{headers:{...headers,cookie:''}});
 assert.equal(unauth.status,401);assert.equal(unauth.calls.length,0);
 const cross=await call(ttsEnv,{headers:{...headers,origin:'https://other.example'}});
 assert.equal(cross.status,403);assert.equal(cross.calls.length,0);
});
test('status disclosure and no synthesis without key',async()=>{
 const get=await call(env,{method:'GET'});
 assert.deepEqual(get.body,{audioConfigured:false,transcriptionConfigured:true,audioTurnConfigured:true});assert.equal(get.calls.length,0);
 const off=await call(env,{});
 assert.equal(off.body.audioStatus,'not_configured');assert.equal(off.body.audio,null);
 assert.equal(off.calls.some(x=>x.url.includes('elevenlabs.io')),false);
});
test('Nandinha v4 response, private context minimization, and lease cleanup',async()=>{
 const out=await call(ttsEnv,{});
 assert.equal(out.status,200);assert.equal(out.body.audioStatus,'ready');assert.equal(out.body.audio,Buffer.from(mp3).toString('base64'));
 const speech=out.calls.find(x=>x.url.includes('elevenlabs.io'));
 assert.match(speech.url,/\/text-to-dialogue\?/);assert.equal(speech.body.model_id,'eleven_v4');assert.equal(speech.body.inputs[0].voice_id,voice);
 assert.equal(speech.body.inputs[0].text,out.body.answer);
 const gemini=out.calls.find(x=>x.url.includes('generativelanguage.googleapis.com'));
 const context=JSON.parse(gemini.body.contents[0].parts[0].text);assert.equal(context.project.excerpt,'trecho escolhido');assert.equal(context.project.secreto,undefined);
 assert.ok(out.calls.some(x=>x.url.includes('monofy_app_ai_leases')&&x.method==='DELETE'));
});
test('mute, outages, and usage limit stay truthful',async()=>{
 const mute=await call(ttsEnv,{body:{...body,audio:false}});assert.equal(mute.body.audioStatus,'off');assert.equal(mute.calls.some(x=>x.url.includes('elevenlabs.io')),false);
 const outage=await call(ttsEnv,{},mock({ttsOk:false}));assert.equal(outage.body.audioStatus,'unavailable');assert.equal(outage.body.audio,null);assert.equal(outage.body.audioReason,'credentials');assert.match(outage.body.answer,/objetivo/);
 const denied=await call(ttsEnv,{},mock({limit:true}));assert.equal(denied.status,429);assert.equal(denied.calls.some(x=>x.url.includes('googleapis.com')||x.url.includes('elevenlabs.io')),false);
});


test('reviewable terms based on opted-in topics, without external lookup or muted output',async()=>{
 const off=await call(env,{});assert.equal(off.body.suggestedQuery,null);assert.equal(off.calls.some(x=>x.url.includes('crossref.org')),false);
 const on=await call(env,{body:{...body,suggestSources:true,project:{...body.project,topics:['Resistência à insulina']}}});
 assert.equal(on.body.suggestedQuery,'glucose metabolism insulin resistance');assert.equal(on.calls.some(x=>x.url.includes('crossref.org')),false);
 const gemini=on.calls.find(x=>x.url.includes('googleapis.com'));
 const sent=JSON.parse(gemini.body.contents[0].parts[0].text);
 assert.deepEqual(sent.project.topics,['Resistência à insulina']);
 const noProject=await call(env,{body:{...body,suggestSources:true,project:null}});assert.equal(noProject.body.suggestedQuery,null);
});

test('transcription accepts bounded recording, handles result and shares quotas',async()=>{
 const wav=Buffer.from('RIFF0000WAVE0000').toString('base64');
 const spec={body:{action:'transcribe',mimeType:'audio/wav',audioBase64:wav,language:'pt-BR'}};
 const out=await call(ttsEnv,spec);
 assert.equal(out.status,200);assert.deepEqual(out.body,{transcript:'Olá, Uí.'});
 assert.equal(out.calls.some(x=>x.url.includes('elevenlabs')),false);
 const sent=out.calls.find(x=>x.url.includes('googleapis'));
 assert.deepEqual(sent.body.contents[0].parts[0],{inlineData:{mimeType:'audio/wav',data:wav}});
 assert.ok(out.calls.some(x=>x.url.includes('monofy_app_ai_leases')&&x.method==='DELETE'));
 const wrong=await call(ttsEnv,{body:{...spec.body,mimeType:'audio/ogg'}});
 assert.equal(wrong.status,400);assert.equal(wrong.calls.length,0);
 const denied=await call(ttsEnv,spec,mock({limit:true}));
 assert.equal(denied.status,429);assert.equal(denied.calls.some(x=>x.url.includes('googleapis.com')),false);
});
test('stream emits text before starting synthesis and ends with MP3',async()=>{
 const out={headers:{},lines:[]};
 const res={setHeader(k,v){out.headers[k]=v;},status(c){out.status=c;return this;},
  json(){assert.fail('expected a stream');},write(line){out.lines.push(JSON.parse(line));},end(line){out.lines.push(JSON.parse(line));}};
 const m=mock();
 await makeVoice(ttsEnv,async(url,opts)=>{
  if(String(url).includes('elevenlabs.io'))assert.equal(out.lines[0]?.type,'answer');
  return m.fetcher(url,opts);
 })({method:'POST',headers,body:{...body,stream:true}},res);
 assert.equal(out.status,200);assert.match(out.headers['Content-Type'],/x-ndjson/);
 assert.deepEqual(out.lines.map(x=>x.type),['answer','audio']);
 assert.equal(out.lines[1].audioStatus,'ready');assert.equal(out.lines[1].audio,Buffer.from(mp3).toString('base64'));
});

test('release precedes ending the response; admissions map to distinct causes',async()=>{
 const configured=mock();
 let released=false;
 const res={setHeader(){},status(code){this.code=code;return this;},json(payload){assert.equal(this.code,200);assert.equal(released,true);assert.ok(payload.answer);}};
 await makeVoice(ttsEnv,async(url,opts)=>{const u=String(url);if(u.includes('monofy_app_ai_leases')&&opts.method==='DELETE')released=true;return configured.fetcher(url,opts);},()=>{})({method:'POST',headers,body},res);
 for(const [reason,expectedStatus,expectedCode,expectedLog] of [['busy',429,'busy','admission_busy'],['quota',429,'quota','admission_quota'],['invalid',503,'unavailable','admission_unavailable'],[null,503,'unavailable','admission_unavailable']]){
  const safeLogs=[],output={};const sanitized={setHeader(){},status(c){output.status=c;return this;},json(d){output.d=d;return this;}};
  await makeVoice(ttsEnv,async(url,opts)=>String(url).includes('monofy_app_admit_ai')?Response.json(reason):configured.fetcher(url,opts),d=>safeLogs.push(d))({method:'POST',headers,body},sanitized);
  assert.equal(output.status,expectedStatus);assert.equal(output.d.error,expectedCode);assert.deepEqual(safeLogs,[expectedLog]);
 }
});

test('owner override is server derived; client ownership claim is ignored',async()=>{
 const attempt={...body,admin:true,p_owner_email:env.MONOFY_OWNER_EMAIL};
 const owner=await call(ttsEnv,{body:attempt});
 const ownerArg=owner.calls.find(x=>x.url.includes('monofy_app_admit_ai_voice'));
 assert.equal(ownerArg.body.p_owner_email,env.MONOFY_OWNER_EMAIL);
 const other=seal(cfg.sessionKey,SESSION,{...identity,email:'student@example.com',subject:'b'.repeat(64)});
 const student=await call({...ttsEnv,MONOFY_ACCOUNTS_OPEN:'true',MONOFY_ADULT_AI_AUDIENCE_READY:'true'},{headers:{...headers,cookie:SESSION+'='+other},body:attempt});
 assert.equal(student.status,200);
 const studentArg=student.calls.find(x=>x.url.includes('monofy_app_admit_ai_voice'));
 assert.equal(studentArg.body.p_owner_email,null);
 assert.equal(studentArg.body.p_subject,'b'.repeat(64));
});

function wavFixture(){
 const b=Buffer.alloc(44+3200);
 b.write('RIFF',0);b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);
 b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(16000,24);b.writeUInt32LE(32000,28);
 b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(b.length-44,40);
 for(let i=44;i<b.length;i+=2)b.writeInt16LE(Math.round(Math.sin(i/18)*2000),i);
 return b.toString('base64');
}
test('one Gemini call uses spoken bytes, history and returns transcript before Nandinha without a second generation',async()=>{
 const sample=wavFixture();
 const r=await call(ttsEnv,{body:{action:'audio-turn',audioBase64:sample,mimeType:'audio/wav',turns:[],language:'pt-BR',audio:true}});
 assert.equal(r.status,200);
 assert.equal(r.body.transcript,'Este objetivo está específico?');
 assert.equal(r.body.audioStatus,'ready');
 const requests=r.calls.filter(x=>x.url.includes('generativelanguage.googleapis.com'));
 assert.equal(requests.length,1);
 assert.deepEqual(requests[0].body.contents[0].parts[1],{inlineData:{mimeType:'audio/wav',data:sample}});
 assert.equal(r.calls.filter(x=>x.url.includes('/rpc/monofy_app_admit_ai_voice')).length,1);
 assert.equal(r.calls.filter(x=>x.url.includes('elevenlabs.io')).length,1);
 const speech=r.calls.find(x=>x.url.includes('elevenlabs.io'));
 assert.equal(speech.body.inputs[0].voice_id,voice);
 assert(!JSON.stringify(speech.body).includes(sample));
});
test('bad WAV stops before provider, sound without words never triggers a phantom reply or TTS',async()=>{
 const sample=wavFixture();
 const invalid=Buffer.from(sample,'base64');invalid.writeUInt32LE(48000,24);
 const body={action:'audio-turn',audioBase64:sample,mimeType:'audio/wav',turns:[],language:'pt-BR',audio:true};
 const bad=await call(ttsEnv,{body:{...body,audioBase64:invalid.toString('base64')}});
 assert.equal(bad.status,400);assert.equal(bad.calls.length,0);
 const quiet=await call(ttsEnv,{body},mock({quiet:true}));
 assert.equal(quiet.status,200);assert.equal(quiet.body.noSpeech,true);assert.equal(quiet.body.answer,null);
 assert(!quiet.calls.some(x=>x.url.includes('elevenlabs.io')));
 assert.equal(quiet.calls.filter(x=>x.method==='DELETE').length,1);
});

test('progressive voice uses one streaming synthesis and sends speech bytes before final audio',async()=>{
 const configured=mock(),events=[],parts=[];
 const fetcher=async(url,options)=>{
  if(!String(url).includes('elevenlabs.io'))return configured.fetcher(url,options);
  events.push('tts');
  assert.match(String(url),/text-to-dialogue\/stream\?/);
  assert.equal(JSON.parse(options.body).inputs[0].voice_id,voice);
  let done=false;
  return new Response(new ReadableStream({pull(controller){
   if(!done){controller.enqueue(mp3);done=true;}
   else{controller.enqueue(Uint8Array.of(1,2,3));controller.close();}
  }}),{headers:{'content-type':'audio/mpeg'}});
 };
 const r={setHeader(){},status(s){assert.equal(s,200);return this;},write(t){const e=JSON.parse(t);events.push(e.type);parts.push(e);},end(t){const e=JSON.parse(t);events.push(e.type);parts.push(e);}};
 await makeVoice(ttsEnv,fetcher)({method:'POST',headers,body:{...body,stream:true,progressiveAudio:true}},r);
 assert.deepEqual(events,['answer','tts','audio_chunk','audio_chunk','audio']);
 assert.equal(Buffer.concat(parts.filter(x=>x.type==='audio_chunk').map(x=>Buffer.from(x.chunk,'base64'))).toString('base64'),parts.at(-1).audio);
});
test('a voice draft is real, scoped to the speech, and full mode requires explicit admin intent',async()=>{
 const open={...ttsEnv,MONOFY_ACCOUNTS_OPEN:'true',MONOFY_ADULT_AI_AUDIENCE_READY:'true'};
 const stranger={...identity,email:'reader@example.com'};
 const configured=mock();
 const candidate={
  answer:'Preparei uma prévia para você revisar.',
  draft:{title:'Metabolismo dos lipídios',sections:[
   {heading:'Introdução',text:'O metabolismo dos lipídios pode ser estudado com artigos didáticos. [S42424]'},
   {heading:'Bibliografia',text:'Autor inventado, 2012.'},
   ...Array.from({length:8},(_,i)=>({heading:'Tópico '+(i+1),text:'Desenvolvimento real do texto para revisão.'}))
  ]}
 };
 const spoken=async(transcript,acct=identity)=>{
  const fetcher=async(url,opts)=>String(url).includes('generativelanguage.googleapis.com')
   ?Response.json({candidates:[{content:{parts:[{text:JSON.stringify({...candidate,transcript})}]}}]})
   :configured.fetcher(url,opts);
  const request={method:'POST',headers:{...headers,cookie:SESSION+'='+seal(cfg.sessionKey,SESSION,acct)},body:{action:'audio-turn',audioBase64:wavFixture(),mimeType:'audio/wav',turns:[],audio:false}};
  const r={setHeader(){},status(c){this.code=c;return this;},json(value){this.value=value;return this;}};
  await makeVoice(open,fetcher)(request,r);
  assert.equal(r.code,200);return r.value;
 };
 const admin=await spoken('Faça uma monografia completa sobre metabolismo dos lipídios.');
 assert.equal(admin.draft.mode,'complete');assert.equal(admin.draft.sections.length,9);
 assert(!admin.draft.sections.some(x=>x.heading==='Bibliografia'));
 assert.match(admin.draft.sections[0].text,/\[referência a verificar\]/);
 assert.equal((await spoken('Faça uma monografia completa sobre metabolismo dos lipídios.',stranger)).draft.mode,'guide');
 assert.equal((await spoken('Escreva a introdução; eu não quero um trabalho completo.')).draft.mode,'guide');
 assert.equal((await spoken('O que é uma monografia completa?')).draft,undefined);
});

test('streaming format rejection preserves Nandinha, but quota never triggers a retry',async()=>{
 for(const status of [422,429]){
  const configured=mock(), urls=[], output=[];
  const fetcher=async(url,options)=>{
   const href=String(url);
   if(!href.includes('elevenlabs.io'))return configured.fetcher(url,options);
   urls.push(href);
   if(href.includes('/stream?'))return new Response('rejected',{status});
   return new Response(mp3,{headers:{'content-type':'audio/mpeg'}});
  };
  const r={setHeader(){},status(s){assert.equal(s,200);return this;},write(t){output.push(JSON.parse(t));},end(t){output.push(JSON.parse(t));}};
  await makeVoice(ttsEnv,fetcher)({method:'POST',headers,body:{...body,stream:true,progressiveAudio:true}},r);
  assert.equal(urls.length,status===422?2:1);
  assert.equal(output.at(-1).audioStatus,status===422?'ready':'unavailable');
  if(status===422)assert.match(urls[1],/text-to-dialogue\?/);
 }
});

test('spoken interruption sends the original exchange and the added audio in one turn',async()=>{
 const sample=wavFixture(), turns=[{role:'student',text:'Explique em português'},{role:'assistant',text:'Claro, vou começar.'}];
 const r=await call(ttsEnv,{body:{action:'audio-turn',audioBase64:sample,mimeType:'audio/wav',interrupted:true,turns,language:'pt-BR',audio:true}});
 assert.equal(r.status,200);
 const requests=r.calls.filter(x=>x.url.includes('generativelanguage.googleapis.com'));
 assert.equal(requests.length,1);
 assert.match(requests[0].body.systemInstruction.parts[0].text,/interrompeu a reprodução/);
 assert.equal(JSON.parse(requests[0].body.contents[0].parts[0].text).turns.length,2);
 assert.equal(requests[0].body.contents[0].parts[1].inlineData.data,sample);
});

test('reading an existing answer uses voice synthesis without a second Gemini answer',async()=>{
 const out=await call(ttsEnv,{body:{action:'speak',text:'Este é o texto da resposta.'}});
 assert.equal(out.status,200);
 assert.equal(out.body.audio,Buffer.from(mp3).toString('base64'));
 assert.equal(out.calls.filter(x=>x.url.includes('elevenlabs')).length,1);
 assert.equal(out.calls.some(x=>x.url.includes('googleapis')),false);
});
