import assert from 'node:assert/strict';
import {mkdtemp,readFile,readdir,rm,stat,mkdir,copyFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
import {buildInterviewBooks} from './build-interview-books.mjs';
import {buildProblemFirstStudies} from './build-problem-first-studies.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const out=await mkdtemp(join(tmpdir(),'interview-books-'));
try{
 const data=JSON.parse(await readFile(join(root,'scripts/interview-prep-content.json'),'utf8'));
 const curriculum=JSON.parse(await readFile(join(root,'scripts/interview-case-curriculum.json'),'utf8'));
 assert.equal(await buildInterviewBooks(out,root),82);
 const problemFirst=JSON.parse(await readFile(join(root,'scripts/interview-problem-first.json'),'utf8'));
 const studies={'gaana':'gaana-study/index.html','emergence-ai':'emergence-ai-study/index.html','careers360':'careers360-study/index.html','medanta':'medanta-study/index.html','pw':'pw-study/index.html','lenskart':'lenskart-study/index.html','amar-ujala':'amar-ujala/study.html','et':'ET_Study/index.html','times-health':'TimesHealth_Study/index.html','radio-mirchi':'radio-mirchi/index.html'};
 for(const path of Object.values(studies)){await mkdir(dirname(join(out,path)),{recursive:true});await copyFile(join(root,path),join(out,path));}
 assert.equal(await buildProblemFirstStudies(out,root),10);
 for(const [slug,path] of Object.entries(studies)){
  const h=await readFile(join(out,path),'utf8');
  assert(h.includes('id="pm-diagnosis"')&&h.includes(problemFirst[slug][0].replace(/&/g,'&amp;')),slug+' public source and problem diagnosis');
  assert.equal((h.match(/class="pm-case"/g)||[]).length,problemFirst[slug][2].length,slug+' public case count');
  assert(h.indexOf('id="pm-diagnosis"')<h.indexOf('</main>'),slug+' diagnosis inside main');
 }

 const advertised=await Promise.all(['index.html','sitemap.xml','robots.txt','llms.txt'].map(f=>readFile(join(root,f),'utf8')));
 for(const slug of Object.keys(data.problems)){
  const name=slug+'-interview',dir=join(out,name),files=[name+'.html',...(await readdir(dir)).map(f=>name+'/'+f)];
  assert.equal(files.length,slug==='emergence-ai'?12:10);
  for(const path of files){
   const h=await readFile(join(out,path),'utf8');
   if(path===name+'/mock.html'){assert(h.includes('content="0;url=/'+name+'/questions"')&&!h.includes('class="question-card"'),path+' redirect only');continue;}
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
  assert.equal(n,slug==='emergence-ai'?70:39);
  assert.equal((q.match(/data-resume="true"/g)||[]).length,22,slug+' resume questions');
  if(slug==='emergence-ai'){assert.equal(q.split('Emergence: verified autonomy and semiconductor strategy').length-1,12,'Emergence focus coverage');for(const term of ['Neuroformal AI','LongMemEval','specification','Agent-E','semiconductor lifecycle','Bengaluru'])assert(q.includes(term),'Emergence missing '+term);}
  assert(q.includes('Resume &amp; metrics')&&q.includes('₹15 lakh')&&q.includes('400%+')&&q.includes('₹3 crore'),slug+' resume metric coverage');for(const cls of ['plain-lesson','concept-lesson','worked-example','spoken-answer','answer-structure','follow-up','adapt-answer','avoid','deeper-lesson'])assert.equal((q.match(new RegExp('class="'+cls+'"','g'))||[]).length,n);
  const mock=await readFile(join(dir,'mock.html'),'utf8');
  for(const page of [q]){
   assert.equal((page.match(/class="spoken-answer"/g)||[]).length,n,slug+' complete answer coverage');
   assert.equal((page.match(/class="plain-lesson"/g)||[]).length,n,slug+' explanation coverage');
   assert.equal((page.match(/class="side-item"/g)||[]).length,n,slug+' answer navigation coverage');
   assert(!/<textarea\b|id="mock-notes"|id="mock-reveal"|id="toggle-answers"|id="mock-data"|class="answer-content" hidden/i.test(page),slug+' no answer entry or reveal required');
   assert.equal((page.match(/Complete answer to say in the interview/g)||[]).length,n,slug+' spoken answers immediately visible');
   for(const m of page.matchAll(/<div class="spoken-answer"><strong>[^<]+<\/strong><p>([\s\S]*?)<\/p>/g))assert(m[1].trim().length>40,slug+' incomplete spoken answer');
  }
  assert.equal((q.match(/class="side-item"/g)||[]).length,n,slug+' question sidebar coverage');
  assert(q.includes('id="side-filter"')&&q.includes('class="side-question-list"'),slug+' persistent question navigator');
  for(const id of ['question-search','question-topic','single-question','question-prev','question-next','print-book'])assert(!q.includes('id="'+id+'"'),slug+' redundant control '+id);
  assert(!q.includes('/mock"'),slug+' duplicate chapter link');
  const orientation=await readFile(join(dir,'orientation.html'),'utf8');
  assert(orientation.includes('What the company does')&&orientation.includes('A concrete customer example')&&orientation.includes('Why this company and this role?'),slug+' company understanding');
  const pitch=await readFile(join(dir,'case-pitch.html'),'utf8');assert(pitch.includes('Two-minute answer you can say aloud'),slug+' case defence');
  const stories=await readFile(join(dir,'stories.html'),'utf8');assert.equal((stories.match(/class="spoken-answer"/g)||[]).length,4,slug+' career answers');
  const plan=await readFile(join(dir,'first-90.html'),'utf8');assert.equal((plan.match(/class="phase-card"/g)||[]).length,3,slug+' tailored plan');
  assert.equal((plan.match(/Evidence I would present/g)||[]).length,3,slug+' evidence deliverables');
  const ask=await readFile(join(dir,'ask.html'),'utf8');assert.equal((ask.match(/Why ask:/g)||[]).length,slug==='emergence-ai'?7:4,slug+' interviewer question reasoning');
  const notes=await readFile(join(dir,'sources.html'),'utf8');assert(notes.includes('How to interpret the research'),slug+' research interpretation');
  assert(mock.includes('url=/'+name+'/questions')&&!mock.includes('class="spoken-answer"'),slug+' redirect only');
  const cfg=JSON.parse(await readFile(join(root,'vercel.json'),'utf8'));assert(cfg.redirects.some(x=>x.source==='/'+name+'/mock'&&x.destination==='/'+name+'/questions'),slug+' host redirect');
  const home=await readFile(join(out,name+'.html'),'utf8');assert(home.includes('What you need to know')&&home.includes('Your case study in two minutes')&&home.includes('Tell me about yourself'),slug+' direct landing content');assert(!home.includes('class="priority-reading"')&&!home.includes('class="book-chapters"'),slug+' avoid duplicate directories');assert(!q.includes('class="question-directory"')&&!q.includes('class="question-index"'),slug+' avoid duplicate question directories');
  const problems=await readFile(join(dir,'problem-solving.html'),'utf8');assert.equal((problems.match(/class="case-solution"/g)||[]).length,data.problems[slug].length+curriculum.common.length);
  assert.equal((problems.match(/class="side-item"/g)||[]).length,data.problems[slug].length+curriculum.common.length,slug+' case sidebar coverage');
  assert.equal(curriculum.common.length,24,'expanded familiar-brand curriculum');
  assert(problems.includes('Enterprise B2B and B2B2C cases')&&problems.includes('Consumer B2C and marketplace cases'),slug+' case group navigation');
  assert.equal(problems.split('4. Select a solution and validate the original business outcome').length-1,curriculum.common.length,slug+' business outcome coverage');
  const caseCount=problemFirst[slug][2].length;
  assert.equal((problems.match(/class="leader-decision"/g)||[]).length,caseCount+curriculum.common.length,slug+' leadership decisions');
  assert(pitch.includes('class="leader-decision"'),slug+' leadership case defence');
  assert(pitch.includes('How would you set product strategy and allocate resources?'),slug+' strategic answer');
  for(const h of ['Who to serve and why we could win','Discovery: what I would ask and observe','Competing problems and resource allocation','Worked financial model and downside sensitivity','Experiment design, sample and decision criteria','Go-to-market, adoption and expansion'])assert(pitch.includes(h),slug+' '+h);
  assert(!pitch.includes('Priority 1'),slug+' remove conflicting legacy priorities');
  assert(plan.includes('not commit to a feature before discovery')&&plan.includes('scaling, changing direction or stopping'),slug+' conditional execution');

  assert.equal(problems.split('How to present your reasoning aloud').length-1,caseCount,slug+' spoken case coverage');
  for(const label of ['Prioritise / defer','Commercial value','Decision owners','Scale / stop criteria'])assert.equal(problems.split('<dt>'+label+'</dt>').length-1,caseCount+curriculum.common.length,slug+' '+label);

  for(const heading of ['1. Identify the user problem','2. Identify impact and quantify the scale','3. Root-cause analysis: establish why','4. Compare solutions and choose only after validation','5. Verify that the solution resolves the original problem']){
   assert.equal(problems.split(heading).length-1,caseCount,slug+' problem-first step '+heading);
   assert(pitch.includes(heading),slug+' pitch step '+heading);
  }
  assert(problems.includes(problemFirst[slug][0].replace(/&/g,'&amp;'))&&pitch.includes(problemFirst[slug][0].replace(/&/g,'&amp;')),slug+' official evidence source');
  assert(home.includes('Primary problem and business impact'),slug+' landing diagnosis');

  for(const a of advertised)assert(!a.includes('/'+name+'"')&&!a.includes('/'+name+'</loc>'));
 }
 console.log('PASS: 92 content pages and 10 compatibility redirects; sticky sidebar navigation, 421 plain-language Q&A lessons including 220 resume and role-specific instances, 261 case instances, read-only answer coverage, icons and unlisted routes.');
}finally{await rm(out,{recursive:true,force:true});}
