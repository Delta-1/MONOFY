import sanitizeHtml from 'sanitize-html';
import {MAX} from './account-security.mjs';
const simple = (v,n=500) => typeof v === 'string' ? v.replace(/[<>]/g,'').slice(0,n) : '';
const image = v => typeof v === 'string' && v.length < MAX && /^data:image\/(?:png|gif|jpe?g|webp);base64,[A-Za-z0-9+/]+={0,2}$/i.test(v) ? v : '';
const number = /^-?\d{1,4}(?:\.\d{1,4})?(?:cm|mm|pt|px|em|rem|%)?(?:\s+-?\d{1,4}(?:\.\d{1,4})?(?:cm|mm|pt|px|em|rem|%)?){0,3}$/;
const ratio = /^(?:left|right|center|justify|start|end)$/;
const color = /^(?:#[0-9a-f]{3,8}|rgba?\([0-9.,%\s]+\))$/i;
const raw = v => typeof v === 'string' && v.length <= MAX ? v : '';
function cleanContent(value) {
  return sanitizeHtml(raw(value),{
    nestingLimit:30,
    allowedTags:['p','div','span','br','hr','h1','h2','h3','h4','h5','h6','b','strong','i','em','u','sub','sup','s','strike','ul','ol','li','blockquote','pre','code','img','figure','figcaption','table','caption','colgroup','col','tbody','thead','tfoot','tr','th','td','a'],
    allowedAttributes:{'*':['class','style'],'a':['href','title'],'img':['src','alt','width','height'],'th':['colspan','rowspan','scope'],'td':['colspan','rowspan'],'ol':['start'],'div':['data-page-break']},
    allowedSchemes:['http','https','mailto'],
    allowedSchemesByTag:{img:['data']},
    allowProtocolRelative:false,
    allowedStyles:{'*':{'text-align':[ratio],'color':[color],'background-color':[color],'font-weight':[/^(?:normal|bold|[1-9]00)$/],'text-indent':[number],'margin':[number],'margin-top':[number],'margin-bottom':[number],'margin-left':[number],'font-size':[number],'line-height':[number],'letter-spacing':[number],'width':[number],'max-width':[number],'height':[number],'vertical-align':[/^(?:top|middle|bottom|baseline)$/]}},
    transformTags:{img:(tagName,attribs)=>({tagName,attribs:{...attribs,src:image(attribs.src)}})},
    exclusiveFilter:frame=>frame.tag==='img' && !frame.attribs.src,
  });
}
export function sanitizeDocument(doc) {
  if (!doc || typeof doc!=='object' || Array.isArray(doc) || !Array.isArray(doc.sections) || !doc.sections.length || doc.sections.length > 200) throw new Error('invalid document');
  const title = simple(doc.title,200).trim() || 'Monografia';
  const cover = Object.fromEntries(['uni','fac','car','sub','stu','prof','city','year'].map(k=>[k,simple(doc.cover?.[k])]));
  const sections = doc.sections.map((section,i) => ({id:'cloud-section-'+i,title:simple(section?.title,200),content:cleanContent(section?.content)}));
  const references = Array.isArray(doc.references) ? doc.references.slice(0,300).map(ref=>Object.fromEntries(['author','year','title','publisher','source','doi','url','journal','volume','issue','pages','type','edition'].map(k=>[k,simple(ref?.[k],1000)]))) : [];
  return {title,cover,sections,references,logo:image(doc.logo)};
}
