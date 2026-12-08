// Static reading view and downloadable PDF. No browser, new dependency or live API required.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import sharp from 'sharp';
const base=join(process.argv[2]||'.','epoch-times');
const limits=[150,150,300,250,250,600];
const clean=s=>s.replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/\s+/g,' ').trim();
const reference=process.argv[3]==='reference';
const refHtml=reference?await readFile(join(base,'reference.html'),'utf8'):'';
const sections=[];
for(let i=1;i<=6;i++){
 const s=await readFile(join(base,'q'+i+'.html'),'utf8');
 const heading=s.match(/<h2>(Q\d\.[\s\S]*?)<\/h2>/)?.[1];
 const question=s.match(/<div class="question">([\s\S]*?)<\/div>/)?.[1];
 const answerSource=reference?refHtml.split('<section class="print-question" id="q'+i+'">')[1]?.split('<section class="print-question"')[0]:s;
 assert(answerSource,'Reference section '+i+' missing');
 const answers=[...answerSource.matchAll(/<div class="answer">[\s\S]*?<\/div>/g)].map(m=>m[0]);
 const count=answers.reduce((n,a)=>n+clean(a).split(/\s+/).length,0);
 const evidence=i===1?s.match(/<section class="journey-explainer">[\s\S]*?<\/section>/)?.[0]:s.match(/<figure class="single">[\s\S]*?<\/figure>/)?.[0]||'';
 const note=i===1?s.match(/<p class="note">Source: supplied[\s\S]*?<\/p>/)?.[0]||'':'';
 assert(heading&&question&&answers.length&&count<=limits[i-1], 'Question '+i+' incomplete or above word limit');
 assert(answerSource.includes(count+' / '+limits[i-1]+' words'),'Displayed word count mismatch Q'+i);
 sections.push({i,heading,question,answers,count,evidence,note});
}
const view=await readFile(join(base,'print.html'),'utf8');
const fragment=sections.map(q=>'<section class="print-question" id="q'+q.i+'"><h2>'+q.heading+'</h2><div class="question">'+q.question+'</div><p class="answer-count">'+q.count+' / '+limits[q.i-1]+' words</p>'+q.answers.join('')+q.evidence+q.note+'</section>').join('\n');
assert(view.includes('<!-- ANSWERS:START -->')&&view.includes('<!-- ANSWERS:END -->'));
if(!reference)await writeFile(join(base,'print.html'),view.replace(/<!-- ANSWERS:START -->[\s\S]*?<!-- ANSWERS:END -->/,'<!-- ANSWERS:START -->\n'+fragment+'\n<!-- ANSWERS:END -->'));
// PDF uses standard PDF fonts, a conservative text-width estimate, and high-quality
// embedded image streams. The output is a static file in the deployment directory.
const objects=[null];const add=b=>(objects.push(Buffer.isBuffer(b)?b:Buffer.from(b,'latin1')),objects.length-1);
const catalog=add(''),pages=add('');
const fonts={regular:add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'),bold:add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>')};
const info=add('<< /Title (Epoch Times - Assignment review copy) /Author (Anchit Tandon) /Subject (AI-assisted review copy) >>');
const stream=(dict,b)=>Buffer.concat([Buffer.from('<< '+dict+' /Length '+b.length+' >>\nstream\n'),b,Buffer.from('\nendstream')]);
const win={'‘':0x91,'’':0x92,'“':0x93,'”':0x94,'–':0x96,'…':0x85,'·':0xb7,'↗':0x20,'→':0x20};
const encode=s=>Array.from(s).map(c=>win[c]??(c.codePointAt(0)<=255?c.codePointAt(0):63)).map(n=>n.toString(16).padStart(2,'0')).join('');
const width=(s,size)=>Array.from(s).reduce((n,c)=>n+(/[ilI.,'!:;|]/.test(c)?0.29:/[MW@%]/.test(c)?0.96:/[A-Z0-9]/.test(c)?0.70:/\s/.test(c)?0.32:0.57),0)*size;
const W=595.28,H=841.89,L=42,R=42,usable=W-L-R;
let commands=[],images=[],y=H-48,pageNo=0,ids=[];
function text(s,x,at,size=11,bold=false,color='0.10 0.16 0.22'){
 commands.push('BT /'+(bold?'F2':'F1')+' '+size+' Tf '+color+' rg 1 0 0 1 '+x.toFixed(2)+' '+at.toFixed(2)+' Tm <'+encode(s)+'> Tj ET');
}
function finish(){
 if(!commands.length)return;
 text('AI-assisted review copy | '+(++pageNo),L,22,9,false,'0.35 0.40 0.45');
 const contents=add(stream('',Buffer.from(commands.join('\n'))));
 const resources='<< /Font << /F1 '+fonts.regular+' 0 R /F2 '+fonts.bold+' 0 R >> /XObject << '+images.map(x=>'/'+x.name+' '+x.id+' 0 R').join(' ')+' >> >>';
 ids.push(add('<< /Type /Page /Parent '+pages+' 0 R /MediaBox [0 0 '+W+' '+H+'] /Resources '+resources+' /Contents '+contents+' 0 R >>'));
 commands=[];images=[];y=H-48;
}
function lines(s,size){const result=[];let line='';for(const word of s.split(/\s+/)){if(line&&width(line+' '+word,size)>usable){result.push(line);line=word}else line+=(line?' ':'')+word}if(line)result.push(line);return result;}
function para(s,{size=11,bold=false,gap=8,color}={}){
 const ls=lines(s,size),leading=size*1.38;
 if(y-ls.length*leading<60&&ls.length*leading< H-110)finish();
 for(const line of ls){if(y<60)finish();text(line,L,y,size,bold,color);y-=leading}y-=gap;
}
async function figure(file,caption){
 const input=await readFile(join(base,file));
 const meta=await sharp(input).metadata();
 assert(meta.width&&meta.height,file+' invalid image');
 const jpg=await sharp(input).flatten({background:'#ffffff'}).toColourspace('srgb').jpeg({quality:95,chromaSubsampling:'4:4:4'}).toBuffer();
 const id=add(stream('/Type /XObject /Subtype /Image /Width '+meta.width+' /Height '+meta.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode',jpg));
 if(y<360)finish();
 const scale=Math.min(usable/meta.width,600/meta.height,(y-100)/meta.height);
 const w=meta.width*scale,h=meta.height*scale;
 const name='Im'+(images.length+1);images.push({name,id});
 commands.push('q '+w.toFixed(2)+' 0 0 '+h.toFixed(2)+' '+(L+(usable-w)/2).toFixed(2)+' '+(y-h).toFixed(2)+' cm /'+name+' Do Q');
 y-=h+14;para(caption,{size:9,gap:12,color:'0.35 0.40 0.45'});
}
for(const q of sections){
 if(q.i>1)finish();
 if(q.i===1){para('The Epoch Times | Subscription cancellation flow',{size:20,bold:true});para(reference?'AI-generated model answers. Not an independently authored assessment; not for submission.':'Anchit Tandon | Reviewer-supplied V4 recommended answers. AI-assisted formatting. Independent authorship not verified.',{size:10,gap:16});}
 para(clean(q.heading),{size:17,bold:true});
 para(clean(q.question.replace(/<li>/g,' - ')),{size:10,gap:10,color:'0.25 0.33 0.39'});
 para(q.count+' / '+limits[q.i-1]+' words',{size:9,bold:true});
 for(const block of q.answers)for(const m of block.matchAll(/<(p|h3|li)>([\s\S]*?)<\/\1>/g))para((m[1]==='li'?' - ':'')+clean(m[2]),{bold:m[1]==='h3',size:m[1]==='h3'?12:11});
 if(q.i===1){
  for(const stage of q.evidence.matchAll(/<article class="journey-stage">([\s\S]*?)<\/article>/g)){
   const s=stage[1],f=s.match(/src="\/epoch-times\/([^"]+)"/)?.[1];
   assert(f);finish();para('Q1 | '+clean(s.match(/<h3>([\s\S]*?)<\/h3>/)[1]),{size:15,bold:true});
   for(const item of s.matchAll(/<li>([\s\S]*?)<\/li>/g))para(clean(item[1]),{size:10,gap:3});
   await figure(f,'Annotated source evidence. Full resolution is available in the HTML review.');
  }
  if(q.note)para(clean(q.note),{size:9});
 }else if(q.evidence){const f=q.evidence.match(/src="\/epoch-times\/([^"]+)"/)?.[1];assert(f);finish();para('Q'+q.i+' | Annotated source evidence',{size:15,bold:true});await figure(f,clean(q.evidence.match(/<figcaption>([\s\S]*?)<\/figcaption>/)?.[1]||'Original supplied screenshot.'));}
}
if(!reference){
 finish();para('Supplementary industry research',{size:17,bold:true});
 const appendix=view.match(/<section id="industry-practices"[\s\S]*?<\/section>/)?.[0];assert(appendix,'Industry research appendix missing');
 for(const m of appendix.matchAll(/<(h3|p|a)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/g))para(clean(m[2]),{size:m[1]==='h3'?12:10,bold:m[1]==='h3',gap:7});
 para('Sources and clickable links: https://anchit-tandon.com/epoch-times/print.html#industry-practices',{size:9});
}
finish();objects[catalog]=Buffer.from('<< /Type /Catalog /Pages '+pages+' 0 R >>');objects[pages]=Buffer.from('<< /Type /Pages /Kids ['+ids.map(n=>n+' 0 R').join(' ')+'] /Count '+ids.length+' >>');
const header=Buffer.from('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n','latin1'),parts=[header],offsets=[0];let cursor=header.length;
for(let i=1;i<objects.length;i++){offsets.push(cursor);const b=Buffer.concat([Buffer.from(i+' 0 obj\n'),objects[i],Buffer.from('\nendobj\n')]);parts.push(b);cursor+=b.length}
const xref='xref\n0 '+objects.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+objects.length+' /Root '+catalog+' 0 R /Info '+info+' 0 R >>\nstartxref\n'+cursor+'\n%%EOF\n';
parts.push(Buffer.from(xref));const pdf=Buffer.concat(parts);assert(pdf.length>10000&&ids.length>=6);
await writeFile(join(base,reference?'reference.pdf':'assignment-review.pdf'),pdf);
console.log('Static assignment HTML and PDF built: '+ids.length+' pages, '+pdf.length+' bytes');
