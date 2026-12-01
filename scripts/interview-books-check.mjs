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
   for(const m of h.matchAll(/<script>([\s\S]*?)<\/script>/g)) new vm.Script(m[1],{filename:path});
  }
  const q=await readFile(join(dir,'questions.html'),'utf8'),n=(q.match(/class="question-card"/g)||[]).length;
  assert.equal(n,slug==='emergence-ai'?36:17);for(const cls of ['concept-lesson','worked-example','spoken-answer','answer-structure','follow-up','adapt-answer','avoid','teach-back'])assert.equal((q.match(new RegExp('class="'+cls+'"','g'))||[]).length,n);
  const mock=await readFile(join(dir,'mock.html'),'utf8');
  const mockData=JSON.parse(mock.match(/<script type="application\/json" id="mock-data">([\s\S]*?)<\/script>/)[1]);
  assert.equal(mockData.length,n,slug+' mock coverage');
  assert(mockData.every(row=>row.length===10&&row.every(Boolean)),slug+' incomplete concept lesson');
  assert(mock.includes('Concept: '),slug+' mock must teach the concept');
  const problems=await readFile(join(dir,'problem-solving.html'),'utf8');assert.equal((problems.match(/class="case-solution"/g)||[]).length,data.problems[slug].length);
  for(const a of advertised)assert(!a.includes('/'+name+'"')&&!a.includes('/'+name+'</loc>'));
 }
 console.log('PASS: 102 interview pages; 189 complete concept-first Q&A lessons, mock coverage, cases, icons, scripts and unlisted routes.');
}finally{await rm(out,{recursive:true,force:true});}
