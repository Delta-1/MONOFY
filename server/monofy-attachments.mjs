import {isOffice,officeText} from './monofy-office.mjs';
import {TextDecoder} from 'node:util';
export const MAX_ATTACHMENTS=3;
export const MAX_FILE_BYTES=2*1024*1024;
export const MAX_ATTACHMENT_BYTES=3*1024*1024;
export const MAX_BODY_BYTES=4_400_000;
const names= new Set(['application/pdf','image/png','image/jpeg','image/webp','text/plain','text/markdown','audio/mpeg','audio/mp4','audio/wav','audio/ogg','audio/flac','audio/aac']);
const magicPng=Buffer.from('89504e470d0a1a0a','hex');
const nonText=/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u;
const MAX_TEXT_CHARS=30000;
const reject=(status,error)=>({status,error});
const asText=(b,start,end)=>b.toString('ascii',start,end);
const safeName=(name,i)=>typeof name==='string'
 ? name.normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069/\\]+/gu,' ').replace(/\s+/gu,' ').trim().slice(0,120)||'Anexo '+i
 : 'Anexo '+i;
function validMagic(b,m){
 switch(m){
  case 'application/pdf':
   return b.length>=16&&/^%PDF-(?:1\.[0-7]|2\.0)(?:[\r\n ]|$)/.test(asText(b,0,10));
  case 'image/png':{
   if(b.length<33||!b.subarray(0,8).equals(magicPng)||b.readUInt32BE(8)!==13||asText(b,12,16)!=='IHDR')return false;
   const w=b.readUInt32BE(16),h=b.readUInt32BE(20);
   return w>0&&h>0&&w<=10000&&h<=10000&&w*h<=25_000_000;
  }
  case 'image/jpeg':
   return b.length>=8&&b[0]===255&&b[1]===216&&b[2]===255&&b[b.length-2]===255&&b[b.length-1]===217;
  case 'image/webp':
   return b.length>=20&&asText(b,0,4)==='RIFF'&&asText(b,8,12)==='WEBP'&&b.readUInt32LE(4)+8===b.length&&/^(?:VP8 |VP8L|VP8X)$/.test(asText(b,12,16));
  case 'audio/mpeg':return b.length>=4&&(asText(b,0,3)==='ID3'||b[0]===255&&(b[1]&224)===224);
  case 'audio/mp4':return b.length>=12&&asText(b,4,8)==='ftyp';
  case 'audio/wav':return b.length>=44&&asText(b,0,4)==='RIFF'&&asText(b,8,12)==='WAVE';
  case 'audio/ogg':return b.length>=27&&asText(b,0,4)==='OggS';
  case 'audio/flac':return b.length>=8&&asText(b,0,4)==='fLaC';
  case 'audio/aac':return b.length>=7&&b[0]===255&&(b[1]&246)===240;
  default:return false;
 }
}
export function prepareAttachments(raw){
 if(raw===undefined)return {files:[]};
 if(!Array.isArray(raw))return reject(400,'attachment_format');
 if(raw.length>MAX_ATTACHMENTS)return reject(413,'attachment_count');
 let bytes=0;
 const files=[];
 for(const [n,file] of raw.entries()){
  if(!file||typeof file!=='object'||Array.isArray(file)||typeof file.data!=='string'||!file.data.length)return reject(400,'attachment_format');
  if(typeof file.mime!=='string'||(!names.has(file.mime)&&!isOffice(file.mime)))return reject(415,'attachment_type');
  if(file.data.length>Math.ceil(MAX_FILE_BYTES/3)*4)return reject(413,'attachment_size');
  if(file.data.length%4!==0||!/^[A-Za-z0-9+/]+={0,2}$/.test(file.data))return reject(400,'attachment_format');
  const body=Buffer.from(file.data,'base64');
  if(!body.length||body.toString('base64')!==file.data)return reject(400,'attachment_format');
  bytes+=body.length;
  if(body.length>MAX_FILE_BYTES||bytes>MAX_ATTACHMENT_BYTES)return reject(413,'attachment_size');
  const ref={index:n+1,name:safeName(file.name,n+1),mime:file.mime};
  if(isOffice(file.mime)){
   let text;
   try{text=officeText(body,file.mime);}catch{return reject(415,'attachment_office');}
   if(!text)return reject(415,'attachment_office');
   if(text.length>MAX_TEXT_CHARS)return reject(413,'attachment_text_limit');
   files.push({...ref,text});
  }else if(file.mime==='text/plain'||file.mime==='text/markdown'){
   let text;
   try{text=new TextDecoder('utf-8',{fatal:true}).decode(body).trim();}catch{return reject(415,'attachment_encoding');}
   if(!text||nonText.test(text))return reject(415,'attachment_encoding');
   if(text.length>MAX_TEXT_CHARS)return reject(413,'attachment_text_limit');
   files.push({...ref,text});
  }else{
   if(!validMagic(body,file.mime))return reject(415,'attachment_signature');
   files.push({...ref,data:file.data});
  }
 }
 return {files};
}
export function attachmentParts(files){
 return files.flatMap(file=>{
  const label={kind:'user_reference_attachment',attachment:file.index,filename:file.name,declaredMime:file.mime};
  return file.text!==undefined?[{text:JSON.stringify({...label,content:file.text})}]
   : [{text:JSON.stringify(label)},{inlineData:{mimeType:file.mime,data:file.data}}];
 });
}
