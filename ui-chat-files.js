(() => {
  'use strict';

  const inch=72, pt=cm=>Number(cm)*inch/2.54;
  const clean=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
  const coverKeys=['uni','fac','car','sub','stu','prof','city','year'];
  const chars=Array.from('€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008DŽ\u008F\u0090‘’“”•–—˜™š›œ\u009DžŸ');
  const winAnsi=s=>Array.from(s).map(c=>{
    const code=c.codePointAt(0), special=chars.indexOf(c);
    return code>=32&&code<=126||code>=160&&code<=255?code:special<0?-1:128+special;
  });
  const fileName=title=>(title.normalize('NFKC').replace(/[\u0000-\u001f\\/:*?"<>|]+/g,' ').replace(/\s+/g,' ').trim().slice(0,90)||'Monografia');
  function output(blob,name){
    const url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
  }
  function layout(draft,opts){
    const norm=opts.norm||{}, cover=opts.cover||{}, width=norm.papel==='carta'||norm.papel==='letter'?612:595.28;
    const height=width===612?792:841.89;
    const size=Number(norm.tamanhoFonte)||12, fontSize=size>=9&&size<=16?size:12;
    const line=Number(norm.espacamento)||1.5;
    const spacing=line>=1&&line<=2?line:1.5;
    const margins=[pt(3),pt(2),pt(2),pt(3)];
    const front=coverKeys.map(key=>clean(cover[key],220)).filter(Boolean);
    return {title:clean(draft.title,120)||'Monografia',front,logo:dataBytes(opts.logo)?opts.logo:null,width,height,margins,fontSize,spacing,normName:clean(norm.fonte,60)||'Times New Roman',
      sections:draft.sections.flatMap(s=>[
        {heading:clean(s.heading,120),level:1,lines:String(s.text||'').trim().split(/\n+/).filter(Boolean)},
        ...(s.subsections||[]).map(part=>({heading:clean(part.heading,120),level:2,lines:String(part.text||'').trim().split(/\n+/).filter(Boolean)})),
      ]),
      figures:(draft.figures||[]).slice(0,2).map(f=>({title:clean(f.title,100),caption:clean(f.caption,250)||'Esquema conceitual gerado por IA.',image:opts.figureImage?.(f)})),
      watermark:!opts.admin&&!opts.watermarkRemoved};
  }
  function dataBytes(url){
    if(typeof url!=='string'||!/^data:image\/(?:png|jpeg|jpg);base64,[A-Za-z0-9+/=]+$/.test(url))return null;
    return {data:Uint8Array.from(atob(url.split(',')[1]),c=>c.charCodeAt(0)),type:url.startsWith('data:image/png')?'png':'jpg'};
  }
  async function docxBlob(data){
    const x=window.docx;if(!x?.Packer?.toBlob)throw Error('Word engine unavailable');
    const {Document,Paragraph,TextRun,ImageRun,HeadingLevel,AlignmentType,Footer,PageNumber}=x;
    const [top,right,bottom,left]=data.margins.map(x=>Math.round(x*20));
    const footer=new Footer({children:[new Paragraph({alignment:AlignmentType.RIGHT,children:[new TextRun({children:[PageNumber.CURRENT]})]})]});
    const title=new Paragraph({alignment:AlignmentType.CENTER,spacing:{after:360},children:[new TextRun({text:data.title,bold:true,size:36})]});
    const sections=data.sections.flatMap(s=>[new Paragraph({text:s.heading,heading:s.level===2?HeadingLevel.HEADING_2:HeadingLevel.HEADING_1,keepNext:true,spacing:{before:240,after:100}}),
      ...s.lines.map(line=>new Paragraph({children:[new TextRun(line)],spacing:{line:Math.round(240*data.spacing),after:130}}))]);
    if(data.figures.length){
      const figs=data.figures.flatMap(f=>{const bytes=dataBytes(f.image);return bytes?[new Paragraph({alignment:AlignmentType.CENTER,children:[new ImageRun({...bytes,transformation:{width:490,height:Math.round(490*(imageHeight(f.image)||520)/1000)}})]}),new Paragraph({text:f.title+'. '+f.caption,alignment:AlignmentType.CENTER})]:[];});
      if(figs.length){const before=data.sections.findIndex(s=>/^refer[eê]ncias/i.test(s.heading));const pos=before<0?sections.length:data.sections.slice(0,before).reduce((n,s)=>n+1+s.lines.length,0);sections.splice(pos,0,new Paragraph({text:'Figuras de apoio',heading:HeadingLevel.HEADING_1}),...figs);}
    }
    const logoData=data.logo&&dataBytes(data.logo), logoImage=logoData&&await loadImage(data.logo);
    const logo=logoImage?[new Paragraph({alignment:AlignmentType.CENTER,spacing:{after:360},children:[new ImageRun({...logoData,transformation:{width:168,height:Math.max(1,Math.round(168*logoImage.naturalHeight/logoImage.naturalWidth))}})]})]:[];
    const cover=data.front.map(text=>new Paragraph({text,alignment:AlignmentType.CENTER,spacing:{after:160}}));
    if(data.watermark)cover.push(new Paragraph({text:'MONOFY',alignment:AlignmentType.CENTER,spacing:{after:120}}));
    const coverProps={size:{width:Math.round(data.width*20),height:Math.round(data.height*20)},margin:{top,right,bottom,left}};
    const chapter={properties:{page:coverProps},footers:{default:footer},children:data.front.length?sections:[title,...cover,...sections]};
    const blocks=data.front.length?[{properties:{page:coverProps},children:[...logo,title,...cover]},chapter]:[chapter];
    return x.Packer.toBlob(new Document({title:data.title,styles:{default:{document:{run:{font:data.normName,size:data.fontSize*2}}}},sections:blocks}));
  }
  function imageHeight(src){
    const png=dataBytes(src);
    if(!png||png.type!=='png'||png.data.length<24)return 0;
    return new DataView(png.data.buffer).getUint32(20);
  }
  function loadImage(src){
    return new Promise(resolve=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>resolve(null);im.src=src||'';});
  }
  function wrap(ctx,text,max){
    const words=text.split(/\s+/u), lines=[];let row='';
    for(const word of words){
      if(ctx.measureText(row?row+' '+word:word).width<=max){row=row?row+' '+word:word;continue;}
      if(row)lines.push(row);
      row='';
      for(const ch of Array.from(word)){
        if(row&&ctx.measureText(row+ch).width>max){lines.push(row);row='';}
        row+=ch;
      }
    }
    if(row)lines.push(row);return lines;
  }
  async function pdfPlan(data){
    const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d'), pages=[];if(!ctx)throw Error('Canvas unavailable');
    const [top,right,bottom,left]=data.margins, available=data.width-left-right;
    let p=[],y=top;pages.push(p);
    const newPage=()=>{p=[];pages.push(p);y=top;};
    const text=(str,{size=data.fontSize,bold=false,center=false,after=7}={})=>{
      ctx.font=(bold?'bold ':'')+size+'px "Times New Roman", serif';
      const leading=Math.round(size*data.spacing);
      for(const line of wrap(ctx,str,available)){
        if(y+leading>data.height-bottom)newPage();
        const x=center?left+(available-ctx.measureText(line).width)/2:left;
        p.push({line,x,y:y+size,size,bold});y+=leading;
      }
      y+=after;
    };
    if(data.front.length&&data.logo){
      const image=await loadImage(data.logo);
      if(image?.naturalWidth&&image?.naturalHeight){const scale=Math.min(112/image.naturalWidth,68/image.naturalHeight),w=image.naturalWidth*scale,h=image.naturalHeight*scale;p.push({image,x:left+(available-w)/2,y,w,h});y+=h+24;}
    }
    text(data.title,{size:19,bold:true,center:true,after:22});
    for(const c of data.front)text(c,{center:true,after:5});
    if(data.front.length)newPage();
    let placedFigures=false;
    async function figures(){
      if(placedFigures||!data.figures.length)return;
      placedFigures=true;
      text('Figuras de apoio',{size:14,bold:true});
      for(const fig of data.figures){
        const image=fig.image?await loadImage(fig.image):null;
        if(image&&image.naturalWidth>0){
          const imageW=Math.min(available,425),imageH=imageW*(image.naturalHeight/image.naturalWidth);
          if(y+imageH+55>data.height-bottom)newPage();
          p.push({image,x:left+(available-imageW)/2,y,w:imageW,h:imageH});y+=imageH+8;
        }
        text(fig.title+'. '+fig.caption,{center:true,after:12});
      }
    }
    for(const section of data.sections){
      if(/^refer[eê]ncias/i.test(section.heading))await figures();
      if(y+45>data.height-bottom)newPage();
      text(section.heading,{size:Math.min(16,data.fontSize+(section.level===2?0:2)),bold:true});
      for(const line of section.lines)text(line);
    }
    await figures();
    for(let i=0;i<pages.length;i++){
      if(data.watermark)pages[i].push({line:'MONOFY',x:left,y:data.height-28,size:8,bold:true,dim:true});
      if(i>0||!data.front.length)pages[i].push({line:String(i+1-(data.front.length?1:0)),x:data.width-right-18,y:data.height-28,size:9,dim:true});
    }
    return pages;
  }
  const encoder=new TextEncoder();
  async function pdfBlob(data){
    const pages=await pdfPlan(data), objects=['','<< /Type /Catalog /Pages 2 0 R >>',''];
    objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Times-Roman /Encoding /WinAnsiEncoding >>');
    objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Times-Bold /Encoding /WinAnsiEncoding >>');
    const kids=[], outNum=n=>Number(n).toFixed(2);
    const push=o=>objects.push(o)-1;
    function jpeg(img){
      const canvas=document.createElement('canvas');canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
      const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0);
      return {w:canvas.width,h:canvas.height,data:dataBytes(canvas.toDataURL('image/jpeg',.9)).data};
    }
    const imageObject=im=>push({head:'<< /Type /XObject /Subtype /Image /Width '+im.w+' /Height '+im.h+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+im.data.length+' >>',data:im.data});
    for(const page of pages){
      const imageRefs=[];let content='';
      if(page.some(e=>e.line&&winAnsi(e.line).includes(-1))){
        const ca=document.createElement('canvas');ca.width=Math.round(data.width*2);ca.height=Math.round(data.height*2);
        const ctx=ca.getContext('2d');ctx.scale(2,2);ctx.fillStyle='white';ctx.fillRect(0,0,data.width,data.height);
        for(const e of page){
          if(e.image){ctx.drawImage(e.image,e.x,e.y,e.w,e.h);continue;}
          ctx.font=(e.bold?'bold ':'')+e.size+'px "Times New Roman", serif';
          ctx.fillStyle=e.dim?'#686868':'#161616';ctx.fillText(e.line,e.x,e.y);
        }
        const jpg=dataBytes(ca.toDataURL('image/jpeg',.9));const obj=imageObject({w:ca.width,h:ca.height,data:jpg.data});
        imageRefs.push('/I1 '+obj+' 0 R');content='q '+outNum(data.width)+' 0 0 '+outNum(data.height)+' 0 0 cm /I1 Do Q\n';
      }else{
        for(const e of page){
          if(e.image){
            const obj=imageObject(jpeg(e.image)),tag='/I'+(imageRefs.length+1);
            imageRefs.push(tag+' '+obj+' 0 R');content+='q '+outNum(e.w)+' 0 0 '+outNum(e.h)+' '+outNum(e.x)+' '+outNum(data.height-e.y-e.h)+' cm '+tag+' Do Q\n';
          }else{
            const hex=winAnsi(e.line).map(v=>v.toString(16).padStart(2,'0')).join('');
            content+='BT '+(e.dim?'0.4':'0.08')+' g /F'+(e.bold?2:1)+' '+e.size+' Tf '+outNum(e.x)+' '+outNum(data.height-e.y)+' Td <'+hex+'> Tj ET\n';
          }
        }
      }
      const stream=encoder.encode(content), body=push({head:'<< /Length '+stream.length+' >>',data:stream});
      const resources='<< /Font << /F1 3 0 R /F2 4 0 R >> /XObject << '+imageRefs.join(' ')+' >> >>';
      kids.push(push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+outNum(data.width)+' '+outNum(data.height)+'] /Resources '+resources+' /Contents '+body+' 0 R >>'));
    }
    objects[2]='<< /Type /Pages /Kids ['+kids.map(n=>n+' 0 R').join(' ')+'] /Count '+kids.length+' >>';
    const parts=[], offsets=[0];let cursor=0;
    const append=part=>{const p=typeof part==='string'?encoder.encode(part):part;parts.push(p);cursor+=p.byteLength;};
    append('%PDF-1.4\n');append(Uint8Array.of(37,226,227,207,211,10));
    for(let i=1;i<objects.length;i++){offsets.push(cursor);append(i+' 0 obj\n');const obj=objects[i];if(typeof obj==='string')append(obj);else{append(obj.head+'\nstream\n');append(obj.data);append('\nendstream');}append('\nendobj\n');}
    const start=cursor;append('xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join(''));
    append('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n');
    return new Blob(parts,{type:'application/pdf'});
  }
  window.monofyUiFileBlob=async(kind,draft,opts={})=>{
    if(!Array.isArray(draft?.sections)||!draft.sections.length)throw Error('Empty document');
    const data=layout(draft,opts);
    return kind==='pdf'?pdfBlob(data):kind==='docx'?docxBlob(data):Promise.reject(Error('Unknown file format'));
  };
  window.monofyUiExport=async(kind,draft,opts)=>output(await window.monofyUiFileBlob(kind,draft,opts),fileName(draft.title)+'.'+kind);
})();
