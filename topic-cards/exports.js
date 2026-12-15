'use strict';
window.TopicExports = (() => {
 const encoder = new TextEncoder();
 function download(data, name) {
  const url = URL.createObjectURL(data);
  const a = Object.assign(document.createElement('a'),{href:url,download:name});
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
 }
 function crc32(bytes) {
  let crc = -1;
  for (const byte of bytes) {
   crc ^= byte;
   for (let bit=0;bit<8;bit++) crc = (crc>>>1)^((crc&1)?0xedb88320:0);
  }
  return (crc^-1)>>>0;
 }
 function zip(entries) {
  const files=[],directory=[];
  let offset=0,size=0;
  for (const [path,content] of Object.entries(entries)) {
   const name=encoder.encode(path), bytes=encoder.encode(content), crc=crc32(bytes);
   const local=new Uint8Array(30), central=new Uint8Array(46);
   const l=new DataView(local.buffer), c=new DataView(central.buffer);
   l.setUint32(0,0x04034b50,true); l.setUint16(4,20,true); l.setUint16(12,33,true);
   l.setUint32(14,crc,true); l.setUint32(18,bytes.length,true); l.setUint32(22,bytes.length,true); l.setUint16(26,name.length,true);
   c.setUint32(0,0x02014b50,true); c.setUint16(4,20,true); c.setUint16(6,20,true); c.setUint16(14,33,true);
   c.setUint32(16,crc,true); c.setUint32(20,bytes.length,true); c.setUint32(24,bytes.length,true);
   c.setUint16(28,name.length,true); c.setUint32(42,offset,true);
   files.push(local,name,bytes); directory.push(central,name);
   offset+=local.length+name.length+bytes.length;
   size+=central.length+name.length;
  }
  const end=new Uint8Array(22), view=new DataView(end.buffer);
  view.setUint32(0,0x06054b50,true);
  view.setUint16(8,directory.length/2,true); view.setUint16(10,directory.length/2,true);
  view.setUint32(12,size,true); view.setUint32(16,offset,true);
  return new Blob([...files,...directory,end],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
 }
 function xml(value) {
  return value.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
 }
 function word(d) {
  const [bg,ink,accent]=d.colors.map(x=>x.slice(1));
  function paragraph(text, size, color, rtl=false, bold=false, fill=bg, center=false) {
   const content=text.split('\n').map(line=>'<w:t xml:space="preserve">'+xml(line)+'</w:t>').join('<w:br/>');
   return '<w:p><w:pPr><w:shd w:val="clear" w:fill="'+fill+'"/>'+
    (rtl?'<w:bidi/>':'')+'<w:spacing w:after="170"/>'+(center?'<w:jc w:val="center"/>':rtl?'<w:jc w:val="right"/>':'')+
    '</w:pPr><w:r><w:rPr>'+(rtl?'<w:rFonts w:cs="Arial"/>':'')+
    (bold?'<w:b/><w:bCs/>':'')+'<w:color w:val="'+color+'"/><w:sz w:val="'+size+'"/><w:szCs w:val="'+size+'"/>'+
    (rtl?'<w:rtl/>':'')+'</w:rPr>'+content+'</w:r></w:p>';
  }
  const pre='<?xml version="1.0" encoding="UTF-8"?>';
  const ns='http://schemas.openxmlformats.org/';
  const body=paragraph(d.meta+' · '+d.credit,22,ink,false,true)+
   paragraph(d.title,58,accent,false,true,bg,true)+
   paragraph(d.refs.join('     '),22,ink)+
   d.groups.map((group,i)=>group.map(({lang,text})=>
    paragraph(text,lang==='en'?26:36,ink,lang!=='en',false,d.stripes[i%2].slice(1))).join('')).join('');
  download(zip({
   '[Content_Types].xml':pre+'<Types xmlns="'+ns+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
   '_rels/.rels':pre+'<Relationships xmlns="'+ns+'package/2006/relationships"><Relationship Id="rId1" Type="'+ns+'officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
   'word/document.xml':pre+'<w:document xmlns:w="'+ns+'wordprocessingml/2006/main"><w:body>'+body+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1080" w:right="1080" w:bottom="1080" w:left="1080"/></w:sectPr></w:body></w:document>'
  }),d.name+'.docx');
 }
 async function jpg(d) {
  if (d.groups.some(group=>group.some(line=>line.lang==='ar'))) await document.fonts.load('52px Mushaf');
  const width=1080, margin=76, canvas=document.createElement('canvas'), ctx=canvas.getContext('2d');
  function wrap(text,font) {
   ctx.font=font;
   const lines=[];
   for (const paragraph of text.split('\n')) {
    let line='';
    for (const word of paragraph.split(/\s+/)) {
     const next=line?line+' '+word:word;
     if (line && ctx.measureText(next).width>width-2*margin) {lines.push(line);line=word;}
     else line=next;
    }
    lines.push(line);
   }
   return lines;
  }
  const titleFont='bold 58px Georgia', heading=wrap(d.title,titleFont);
  const budget=Math.max(1,1600-260-heading.length*70-68);
  const pages=[];
  let page=[], used=0;
  for (const [index,group] of d.groups.entries()) {
   const segments=group.map(({text,lang})=>{
    const rtl=lang!=='en';
    const font=rtl?'52px '+(lang==='ar'?'Mushaf':'Arial'):'38px system-ui';
    return {rtl,font,lines:wrap(text,font),lineHeight:rtl?91:58};
   });
   const cost=segments.reduce((sum,s)=>sum+s.lines.length*s.lineHeight,0)+32;
   if (page.length && used+cost>budget) {pages.push(page);page=[];used=0;}
   page.push({segments,cost,ref:d.verseRefs[index]});used+=cost;
  }
  if (page.length) pages.push(page);
  for (const [i,groups] of pages.entries()) {
   const size=groups.reduce((total,g)=>total+g.cost,0);
   const from=groups[0].ref, to=groups.at(-1).ref;
   const refs=[['From',from],['To',to]];
   canvas.width=width;canvas.height=240+heading.length*70+refs.length*34+size;
   ctx.fillStyle=d.colors[0];ctx.fillRect(0,0,width,canvas.height);
   ctx.strokeStyle=d.colors[2];ctx.lineWidth=7;ctx.strokeRect(22,22,width-44,canvas.height-44);
   function labelLine(label,text,y,fontSize) {
    ctx.textAlign='left';ctx.direction='ltr';
    ctx.font='bold '+fontSize+'px system-ui';
    const labelWidth=label?ctx.measureText(label+' ').width:0;
    if (label) ctx.fillText(label,margin,y);
    ctx.font=fontSize+'px system-ui';
    ctx.fillText(text,margin+labelWidth,y,width-2*margin-labelWidth);
   }
   ctx.fillStyle=d.colors[2];
   const part=pages.length>1?' · '+(i+1)+' of '+pages.length:'';
   labelLine(d.meta+' ·',d.credit+part,78,27);
   ctx.font=titleFont;ctx.textAlign='center';
   heading.forEach((line,j)=>ctx.fillText(line,width/2,153+j*70,width-2*margin));
   const y=151+heading.length*70;
   refs.forEach(([label,text],j)=>labelLine(label,text,y+j*34,25));
   ctx.fillStyle=d.colors[1];
   let baseline=y+refs.length*34+52;
   for (const {segments} of groups) {
    for (const {rtl,font,lines,lineHeight} of segments) {
     ctx.font=font;ctx.direction=rtl?'rtl':'ltr';ctx.textAlign=rtl?'right':'left';
     for (const line of lines) {
      ctx.fillText(line,rtl?width-margin:margin,baseline,width-2*margin);
      baseline+=lineHeight;
     }
    }
    baseline+=32;
   }
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.94));
   if (!blob) throw Error('Could not render JPG.');
   download(blob,d.name+(pages.length>1?'-'+(i+1):'')+'.jpg');
  }
 }
 return {jpg,word};
})();
