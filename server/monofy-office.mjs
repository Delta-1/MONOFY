import {unzipSync} from 'fflate';

const selectors={
 'application/vnd.openxmlformats-officedocument.presentationml.presentation':/^ppt\/slides\/slide\d+\.xml$/,
 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':/^word\/document\.xml$/,
};
const entities={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"};
export function isOffice(mime){return Object.hasOwn(selectors,mime);}
export function officeText(bytes,mime){
 let size=0,count=0;
 const parts=unzipSync(bytes,{filter({name,originalSize}){
  if(!selectors[mime].test(name))return false;
  size+=originalSize;
  if(++count>100||size>4_000_000)throw Error('office_limit');
  return true;
 }});
 const decoder=new TextDecoder('utf-8',{fatal:true});
 return Object.keys(parts).sort((a,b)=>a.localeCompare(b,'en',{numeric:true})).map((name,i)=>{
  const xml=decoder.decode(parts[name]);
  const text=Array.from(xml.matchAll(/<(?:a|w):p(?:\s[^>]*)?>[\s\S]*?<\/(?:a|w):p>/g),p=>
    Array.from(p[0].matchAll(/<(?:a|w):t(?:\s[^>]*)?>([^<]*)<\/(?:a|w):t>/g),t=>t[1].replace(/&(amp|lt|gt|quot|apos);/g,(_,key)=>entities[key])).join('')
  ).filter(Boolean).join('\n');
  return text&&name.startsWith('ppt/')?'Slide '+(i+1)+'\n'+text:text;
 }).filter(Boolean).join('\n\n').trim();
}
