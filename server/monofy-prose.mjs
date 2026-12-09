const cut=(s,n)=>typeof s==='string'?s.trim().slice(0,n):'';
const localeOf={'português brasileiro':'pt-BR',español:'es',English:'en',日本語:'ja'};
export function proseTools(language){
 const locale=localeOf[language]||'en';
 const sentenceSegmenter=new Intl.Segmenter(locale,{granularity:'sentence'});
 const wordSegmenter=locale==='ja'?new Intl.Segmenter(locale,{granularity:'word'}):null;
 const count=text=>wordSegmenter?[...wordSegmenter.segment(text)].filter(p=>p.isWordLike).length:(text.match(/[\p{L}\p{N}]+/gu)?.length||0);
 const sentences=text=>[...sentenceSegmenter.segment(text)].map(x=>x.segment.trim()).filter(Boolean);
 const paragraphs=text=>text.split(/\n+/u).map(x=>x.trim()).filter(Boolean);
 function prose(value,n=15000){
  const part=typeof value==='object'&&value!==null?value.text??value.paragraphs:value;
  const text=cut(Array.isArray(part)?part.filter(x=>typeof x==='string').slice(0,14).join('\n\n'):part,n).replace(/\\r\\n|\\n/g,'\n').replace(/\r\n?/g,'\n');
  const blocks=paragraphs(text);
  if(blocks.length>1)return blocks.join('\n\n');
  const s=sentences(text);
  if(s.length<4)return text;
  const stride=Math.ceil(s.length/3);
  return [s.slice(0,stride),s.slice(stride,2*stride),s.slice(2*stride)].map(x=>x.join(locale==='ja'?'':' ')).filter(Boolean).join('\n\n');
 }
 function developed(text,min){
  if(count(text)<min)return false;
  const blocks=paragraphs(text).filter(p=>count(p)>=20);
  const distinct=new Set(blocks.map(p=>p.toLowerCase().replace(/\s+/g,' ')));
  if(distinct.size>=2)return true;
  return new Set(sentences(text).filter(s=>count(s)>=8)).size>=3;
 }
 function joinDistinct(a,b){
  const blocks=paragraphs(a);
  const known=new Set(blocks.map(p=>p.toLowerCase().replace(/\s+/g,' ')));
  for(const p of paragraphs(b)){const key=p.toLowerCase().replace(/\s+/g,' ');if(!known.has(key)){blocks.push(p);known.add(key);}}
  return blocks.join('\n\n').slice(0,15000);
 }
 return {count,prose,developed,joinDistinct};
}
const titleKey=s=>cut(s,120).toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/^[\d.]+\s+/,'').replace(/\s+/g,' ');
/** Only align unlabelled content by position when the requested count is exact. */
export function assignedParts(result,topics){
 const parts=Array.isArray(result?.subsections)?result.subsections.slice(0,10):[];
 if(!parts.length&&topics.length===1&&(result?.text||result?.paragraphs))return [result];
 const keys=topics.map(t=>titleKey(t.heading));
 return keys.map((key,i)=>{
  const matches=parts.filter(p=>titleKey(p?.heading)===key);
  if(matches.length===1)return matches[0];
  return parts.length===topics.length&&!titleKey(parts[i]?.heading)?parts[i]:null;
 });
}
