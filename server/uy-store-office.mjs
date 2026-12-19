import {Document,Packer,Paragraph,TextRun,HeadingLevel,AlignmentType,PageNumber,Footer,PageBreak} from 'docx';
// The pinned package exposes an ES .js entry without an ESM package type.
// A statically traced path selects its published CommonJS bundle.
import PptxGenJS from '../node_modules/pptxgenjs/dist/pptxgen.cjs.js';
const clean=(s,n)=>typeof s==='string'?s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\ufffe\uffff]/gu,'').trim().slice(0,n):'';
const count=s=>[...s.matchAll(/\p{L}{2,}/gu)].length;
const text=s=>clean(s,26000).replace(/<[^>]*>/gu,'').trim();
const models=Object.freeze({
 normal:{spacing:276,font:'Arial',size:22,align:AlignmentType.LEFT,page:{size:{width:11906,height:16838},margin:{top:1440,bottom:1440,left:1440,right:1440}}},
 apa:{spacing:480,font:'Times New Roman',size:24,align:AlignmentType.LEFT,indent:720,page:{size:{width:12240,height:15840},margin:{top:1440,bottom:1440,left:1440,right:1440}}},
 abnt:{spacing:360,font:'Times New Roman',size:24,align:AlignmentType.JUSTIFIED,indent:709,page:{size:{width:11906,height:16838},margin:{top:1701,bottom:1134,left:1701,right:1134}}}
});
const locales={
 'pt-BR':{references:'Referências',material:'Material de referência',noDate:'s.d.',provided:'Material fornecido pelo solicitante. A autoria e os dados devem ser conferidos antes de submissão.',type:{monografia:'Monografia',informe:'Informe'},verify:'Material de apoio acadêmico • UY'},
 es:{references:'Referencias',material:'Material de referencia',noDate:'s. f.',provided:'Material aportado por el solicitante. Verifique la autoría y los datos antes de presentar el documento.',type:{monografia:'Monografía',informe:'Informe'},verify:'Material de apoyo académico • UY'},
 en:{references:'References',material:'Source material',noDate:'n.d.',provided:'Source material supplied by the requester. Verify authorship and data before submission.',type:{monografia:'Monograph',informe:'Report'},verify:'Academic support material • UY'}
};
function safeReference(record){
 if(!record||!/^S\d{1,10}$/u.test(record.id)||!/^10\.\d{4,9}\/[\x21-\x7e]{1,220}$/u.test(record.doi)||!record.cited||!record.hasAbstract)return null;
 const title=text(record.title).slice(0,350);
 if(!title)return null;
 return {...record,title,authors:text(record.authors).slice(0,450),year:/^(?:1[5-9]\d\d|20\d\d)$/u.test(record.year)?record.year:'',journal:text(record.journal).slice(0,160),
  url:'https://doi.org/'+record.doi.split('/').map(encodeURIComponent).join('/')};
}
function sourceName(s){
 const first=s.authors.split(/[;,]/u)[0]?.trim();
 if(!first)return s.title.slice(0,80);
 return /\s[A-Z]{1,3}$/u.test(first)?first.replace(/\s[A-Z]{1,3}$/u,''):first.split(/\s+/u).at(-1);
}
function sectionRows(raw){
 if(!Array.isArray(raw)||raw.length>24)throw Error('generation_quality');
 return raw.map(row=>({heading:clean(row?.heading,150),body:text(row?.text),children:Array.isArray(row?.subsections)?row.subsections.slice(0,8).map(sub=>({heading:clean(sub?.heading,150),body:text(sub?.text)})):[]}));
}
export async function docxBytes({item,draft,sources=[]}){
 const l=locales[item.language],isMono=item.product==='monografia',style=models[isMono?item.model:'normal'];
 const rows=sectionRows(draft?.sections);
 const content=rows.flatMap(row=>[row.body,...row.children.map(c=>c.body)]).join('\n');
 if(!l||!style||rows.some(row=>!row.heading||!row.body&&!row.children.length||row.children.some(c=>!c.heading||!c.body))||rows.length<(isMono?5:3)||count(content)<(isMono?1100:40)||(!isMono&&rows.some(row=>row.body.length<24))||/\[fonte a verificar\]/iu.test(content))throw Error(isMono?'quality_monograph_structure':'quality_report_structure');
 const referenced=new Set(Array.from(content.matchAll(/\[(S\d{1,10})\]/gu),m=>m[1]));
 const works=new Map((Array.isArray(sources)?sources:[]).map(safeReference).filter(Boolean).filter(s=>referenced.has(s.id)).map(s=>[s.id,s]));
 if(isMono&&(works.size<2||works.size!==referenced.size))throw Error('generation_quality');
 if(!isMono&&(referenced.size||/https?:\/\/|\bdoi\s*:/iu.test(content)))throw Error('generation_quality');
 const localCitations=s=>s.replace(/\[(S\d{1,10})\]/gu,(_,id)=>{
  const w=works.get(id);if(!w)throw Error('generation_quality');
  const lead=sourceName(w)+(w.authors.split(/[;,]/u).length>2?' et al.':'');
  return '('+lead+', '+(w.year||l.noDate)+')';
 });
 const bodyStyle={alignment:style.align,spacing:{line:style.spacing,after:item.model==='apa'?0:100},indent:style.indent?{firstLine:style.indent}:undefined};
 const body=s=>s.split(/\n+/u).map(v=>v.trim()).filter(Boolean).map(v=>new Paragraph({...bodyStyle,text:localCitations(v)}));
 const heading=(d,s)=>new Paragraph({heading:d,text:s,alignment:d===HeadingLevel.HEADING_1&&item.model==='apa'?AlignmentType.CENTER:AlignmentType.LEFT});
 const cover=isMono?[
  new Paragraph({text:l.type.monografia,alignment:AlignmentType.CENTER,spacing:{before:2600,after:320}}),
  new Paragraph({children:[new TextRun({text:item.title,bold:true,size:30})],alignment:AlignmentType.CENTER}),
  new Paragraph({children:[new PageBreak()]})
 ]:[heading(HeadingLevel.HEADING_1,item.title)];
 const references=[...works.values()].sort((a,b)=>(a.authors||a.title).localeCompare(b.authors||b.title,item.language));
 const children=[...cover,...rows.flatMap(a=>[heading(HeadingLevel.HEADING_1,a.heading),...body(a.body),...a.children.flatMap(c=>[heading(HeadingLevel.HEADING_2,c.heading),...body(c.body)])]),
  ...(references.length?[heading(HeadingLevel.HEADING_1,l.references),...references.map(w=>new Paragraph({
   ...bodyStyle,indent:item.model==='apa'?{left:720,hanging:720}:undefined,
   children:[new TextRun((w.authors||'')+(w.authors?' ':'')+'('+(w.year||l.noDate)+'). '+w.title+'. '),
    new TextRun({text:w.journal?w.journal+'. ':'',italics:true}),new TextRun(w.url)]
  }))]:[]),
  ...(!isMono?[heading(HeadingLevel.HEADING_1,l.material),...body(text(item.materialText).replace(/\[(S\d{1,10})\]/gu,'($1)'))]:[]),
  new Paragraph({text:l.provided,spacing:{before:300}})];
 const num=new Paragraph({alignment:AlignmentType.RIGHT,children:[new TextRun({children:[PageNumber.CURRENT]})]});
 const doc=new Document({title:item.title,creator:'UY Store',styles:{default:{document:{run:{font:style.font,size:style.size}}}},
  sections:[{properties:{page:style.page},footers:{default:new Footer({children:[num]})},children}]});
 return new Uint8Array(await Packer.toBuffer(doc));
}
export async function slidesBytes({item,presentation}){
 const l=locales[item.language],raw=presentation?.slides;
 if(!l||!Array.isArray(raw)||raw.length!==item.slides)throw Error('quality_slide_count');
 const rows=raw.map(s=>({heading:clean(s?.heading,92),body:clean(s?.body,560)}));
 if(rows.some(s=>!s.heading||s.body.length<25||s.body.length>520||s.body.split(/\n/u).filter(x=>x.trim()).length>8||/https?:\/\/|\bdoi\s*:/iu.test(s.heading+' '+s.body))
  ||new Set(rows.map(x=>x.heading.toLowerCase())).size!==rows.length)throw Error('quality_slide_text');
 const deck=new PptxGenJS();
 deck.layout='LAYOUT_WIDE';deck.title=item.title;deck.author='UY Store';deck.subject=l.verify;
 for(const [i,row] of rows.entries()){
  const slide=deck.addSlide();slide.background={color:'121122'};
  slide.addShape(deck.ShapeType.rect,{x:0,y:0,w:13.333,h:0.13,line:{color:'AF8BFA'},fill:{color:'AF8BFA'}});
  slide.addText(row.heading,{x:0.78,y:0.7,w:11.7,h:1.4,fontFace:'Arial',fontSize:30,bold:true,color:'FFFFFF',margin:0,valign:'top',breakLine:false});
  slide.addText(row.body,{x:0.8,y:2.48,w:11.4,h:4.27,fontFace:'Arial',fontSize:row.body.length>300?17:19,color:'E9E5FA',margin:0,valign:'top',breakLine:false});
  slide.addText(l.verify,{x:0.8,y:7,w:10,h:.25,fontFace:'Arial',fontSize:10,color:'BFB4E4',margin:0});
  slide.addText((i+1)+' / '+rows.length,{x:11.4,y:6.98,w:1.2,h:.25,fontFace:'Arial',fontSize:10,color:'BFB4E4',align:'right',margin:0});
 }
 return new Uint8Array(await deck.write({outputType:'nodebuffer',compression:true}));
}
