import assert from 'node:assert/strict';
import {mkdtemp,readFile,readdir,rm,stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
import {buildInterviewBooks} from './build-interview-books.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const out=await mkdtemp(join(tmpdir(),'interview-books-'));
try{
 const data=JSON.parse(await readFile(join(root,'scripts/interview-prep-content.json'),'utf8'));
 const curriculum=JSON.parse(await readFile(join(root,'scripts/interview-case-curriculum.json'),'utf8'));
 assert.equal(await buildInterviewBooks(out,root),92);
 const advertised=await Promise.all(['index.html','sitemap.xml','robots.txt','llms.txt'].map(f=>readFile(join(root,f),'utf8')));
 for(const slug of Object.keys(data.problems)){
  const name=slug+'-interview',dir=join(out,name),files=[name+'.html',...(await readdir(dir)).map(f=>name+'/'+f)];
  assert.equal(files.length,slug==='emergence-ai'?12:10);
  for(const path of files){
   const h=await readFile(join(out,path),'utf8');
   assert(h.includes('noindex,nofollow,noarchive'),path+' robots');
   assert(h.includes('href="/icons/interview-'+slug+'.svg"'),path+' icon');
   assert((await stat(join(root,'icons/interview-'+slug+'.svg'))).isFile());
   assert.equal((h.match(/aria-current="page"/g)||[]).length,1,path+' active nav');
   const nav=h.match(/<nav class="book-nav"[\s\S]*?<\/nav>/)[0];
   for(const m of nav.matchAll(/href="([^"]+)"/g)){
    assert(m[1]==='/'+name||m[1].startsWith('/'+name+'/'),path+' external nav');
    assert((await stat(join(out,m[1].slice(1)+'.html'))).isFile(),path+' missing nav route');
   }
   const ids=[...h.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length,path+' duplicate IDs');
   const side=h.match(/<aside id="book-sidebar"[\s\S]*?<\/aside>/)?.[0];assert(side,path+' sidebar missing');
   assert(h.includes('id="book-menu"')&&h.includes('id="book-close"')&&h.includes('id="book-overlay"'),path+' responsive menu controls');
   assert(h.includes('position:sticky!important;top:0')&&h.includes('grid-template-columns:272px minmax(0,1fr)'),path+' persistent navigation layout');
   for(const m of side.matchAll(/href="([^"]+)"/g)){
    if(m[1].startsWith('#'))assert(ids.includes(m[1].slice(1)),path+' missing sidebar anchor');
    else{assert(m[1]==='/'+name||m[1].startsWith('/'+name+'/'),path+' external sidebar link');assert((await stat(join(out,m[1].slice(1)+'.html'))).isFile(),path+' missing sidebar route');}
   }
   for(const m of h.matchAll(/<script>([\s\S]*?)<\/script>/g)) new vm.Script(m[1],{filename:path});
  }
  const q=await readFile(join(dir,'questions.html'),'utf8'),n=(q.match(/class="question-card"/g)||[]).length;
  assert.equal(n,slug==='emergence-ai'?36:17);for(const cls of ['plain-lesson','concept-lesson','worked-example','spoken-answer','answer-structure','follow-up','adapt-answer','avoid','teach-back'])assert.equal((q.match(new RegExp('class="'+cls+'"','g'))||[]).length,n);
  const mock=await readFile(join(dir,'mock.html'),'utf8');
  const mockData=JSON.parse(mock.match(/<script type="application\/json" id="mock-data">([\s\S]*?)<\/script>/)[1]);
  assert.equal(mockData.length,n,slug+' mock coverage');
  assert(mockData.every(row=>row.length===12&&row.every(Boolean)),slug+' incomplete concept lesson');
  assert(mock.includes('Concept: ')&&mock.includes('In simple words: '),slug+' mock must teach the concept');
  assert.equal((q.match(/class="side-item"/g)||[]).length,n,slug+' question sidebar coverage');
  for(const id of ['question-search','question-topic','single-question','question-prev','question-next','side-filter'])assert(q.includes('id="'+id+'"'),slug+' missing '+id);
  const problems=await readFile(join(dir,'problem-solving.html'),'utf8');assert.equal((problems.match(/class="case-solution"/g)||[]).length,data.problems[slug].length+curriculum.common.length);
  assert.equal((problems.match(/class="side-item"/g)||[]).length,data.problems[slug].length+curriculum.common.length,slug+' case sidebar coverage');
  for(const a of advertised)assert(!a.includes('/'+name+'"')&&!a.includes('/'+name+'</loc>'));
 }
 console.log('PASS: 102 interview pages; sticky and sidebar navigation, 189 plain-language Q&A lessons, 121 case instances, mock coverage, icons and unlisted routes.');
}finally{await rm(out,{recursive:true,force:true});}
