import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { createHash } from 'node:crypto';

const ROOT=process.argv[2]||'www';
const stylesheet='assets/brand-responsive.css';
const hash=createHash('sha256').update(await readFile(join(ROOT,stylesheet))).digest('hex').slice(0,12);
const directories=new Map([
 ['deli-chic','cafe'],['gram-street-coffee','cafe'],['radio-mirchi','sidebar'],
 ['medanta-study','sidebar'],['epoch-times','report'],['pw-study','study'],['d2c-idea','report'],
 ['lenskart-study','study'],['amar-ujala','study'],['ET_Study','study'],
 ['TimesHealth_Study','study'],['gaana-study','report'],['emergence-ai-study','report'],['careers360-study','report']
]);
function layout(path){
 const dir=path.split('/')[0];
 if(dir==='building-next')return {kind:'travel',site:path.split('/').at(-1).replace('.html','')};
 if(path==='hotel.html')return {kind:'hotel',site:'the-residence'};
 if(directories.has(dir))return {kind:directories.get(dir),site:dir};
 if(/^ayushi-rawat\/studies\//.test(path))return {kind:'ayushi',site:path.split('/').at(-1).replace('.html','')};
 if(/^(?:toi-|et-|parwah-toi-).+\.html$/.test(path))return {kind:/life-(?:concept|live)/.test(path)?'publisher':'report',site:path.replace('.html','')};
 if(/^(?:pw|radio-mirchi|careers360|gaana|medanta|et|lenskart|amar-ujala|times-health|emergence-ai)-interview(?:-prep)?(?:\/|\.html)/.test(path))return {kind:'workbook',site:dir.replace('.html','')};
 return null;
}
let count=0;
async function walk(dir){
 for(const file of await readdir(dir,{withFileTypes:true})){
  const full=join(dir,file.name);
  if(file.isDirectory()){await walk(full);continue;}
  if(!file.name.endsWith('.html'))continue;
  const path=relative(ROOT,full).split(sep).join('/'),target=layout(path);
  if(!target)continue;
  let html=await readFile(full,'utf8');
  if(!/<body\b/i.test(html)||!/<\/head>/i.test(html))continue;
  html=html.replace(/<link[^>]+data-brand-responsive[^>]*>\s*/gi,'')
   .replace(/<body\b([^>]*)>/i,(_,attrs)=>`<body${attrs.replace(/\sdata-brand-(?:layout|site)="[^"]*"/g,'')} data-brand-layout="${target.kind}" data-brand-site="${target.site}">`)
   .replace(/<\/head>/i,`<link rel="stylesheet" href="/assets/brand-responsive.css?v=${hash}" data-brand-responsive>\n</head>`);
  await writeFile(full,html);count++;
 }
}
await walk(ROOT);
console.log(`[brand-layout] responsive geometry applied to ${count} brand pages`);
