import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
const root=process.argv[2]||'www';const base=join(root,'epoch-times');
const expected=[[],[],[],[],[],[],['support','personalization','shared']];
const entry=readFileSync(join(base,'index.html'),'utf8');assert(entry.includes('url=/epoch-times/print.html'));assert(!entry.includes('class="answer"'));for(let i=1;i<=6;i++){const page='q'+i;const html=readFileSync(join(base,page+'.html'),'utf8');assert(html.includes('Prepared with AI assistance'),page);assert(!/Optional supplementary|Supplementary material|id="customer-evidence"|id="industry-practices"/.test(html),page);{const limit=[150,150,300,250,250,600][i-1];const words=[...html.matchAll(/<div class="answer">([\s\S]*?)<\/div>/g)].map(m=>m[1].replace(/<[^>]+>/g,' ').trim().split(/\s+/).filter(Boolean).length).reduce((a,b)=>a+b,0);assert(words<=limit,page+' word limit');assert(html.includes(words+' / '+limit+' words'),page+' displayed count');}assert(html.includes('noindex,nofollow'),page);assert.equal((html.match(/class="pdf-cta" href="\/epoch-times\/print.html"/g)||[]).length,1,page);assert.equal((html.match(/aria-current="page"/g)||[]).length,1,page);assert.deepEqual([...html.matchAll(/data-experiment="([^"]+)"/g)].map(m=>m[1]),expected[i],page);assert(!/href="#q\d"/.test(html),page);for(const [,file] of html.matchAll(/src="\/epoch-times\/(evidence-[^"]+)"/g))assert(existsSync(join(base,file)),file);}
const js=readFileSync(join(base,'assignment.js'),'utf8');assert(js.includes('One experiment component, one state, two display sizes'));assert(js.includes('placeholder.replaceWith(lab)'));assert(js.includes('functional-lab'));assert(!/Sample account context|Advanced demo controls|Demo visit history|Functional iteration|Read measurement definitions in Q3/.test(js),'Reviewer-only demo controls must not be rendered');assert(existsSync(join(base,'experiment-model.mjs')));assert(!js.includes('function renderFlow'));console.log('Epoch Times route, evidence, disclosure and widget manifest checks passed.');

for(const file of ['print.html','print.js','print.css'])assert(existsSync(join(base,file)),file);
const printHtml=readFileSync(join(base,'print.html'),'utf8');assert(printHtml.includes('Prepared with AI assistance'));assert(!printHtml.includes('Recommended answers supplied in V4'));assert(!printHtml.includes('class="print-instruction"'));assert(!/reading-appendix|Supplementary material|id="customer-evidence"|id="industry-practices"/.test(printHtml),'No supplementary sections in reading view');assert.deepEqual([...printHtml.matchAll(/data-experiment="([^"]+)"/g)].map(m=>m[1]),expected.slice(1).flat());assert.equal((printHtml.match(/class="answer-prototype"/g)||[]).length,3);assert(!printHtml.includes('id="print-pdf"'));assert.equal((printHtml.match(/class="download-pdf"/g)||[]).length,1);assert.equal((printHtml.match(/class="print-question"/g)||[]).length,6);assert(existsSync(join(base,'assignment-review.pdf')));const pdf=readFileSync(join(base,'assignment-review.pdf'));assert.equal(pdf.subarray(0,5).toString(),'%PDF-');assert(pdf.length>10000);console.log('Full assignment print-view manifest passed.');

for(const legacy of ['reference.html','gemini-code-1796681763939.html']){const html=readFileSync(join(base,legacy),'utf8');assert(html.includes('url=/epoch-times/print.html'));assert(!html.includes('class="answer"'));}assert.deepEqual(readFileSync(join(base,'reference.pdf')),pdf,'Legacy PDF must be byte-identical to canonical PDF');for(const page of ['index','q1','q2','q3','q4','q5','q6','print'])assert(!readFileSync(join(base,page+'.html'),'utf8').includes('href="/epoch-times/reference.html'),page+' legacy link');

assert(!readFileSync(join(base,'index.html'),'utf8').includes('Industry practices in subscriber retention'));assert(!readFileSync(join(base,'index.html'),'utf8').includes('>AI-authored practice reference</a>'));

// V4 supplied recommended answers: normalized against the uploaded Word source.
const v4Hashes=['62095518','2a025a7d','ae1d9688','07eaf77e','2149a078','1d8eca22'];
for(let i=1;i<=6;i++){
 const raw=readFileSync(join(base,'q'+i+'.html'),'utf8');
 const answer=[...raw.matchAll(/<div class="answer">([\s\S]*?)<\/div>/g)].map(m=>m[1].replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'")).join(' ').normalize('NFKC').toLowerCase().replace(/[^a-z0-9]/g,'');
 let hash=2166136261;for(const c of answer)hash=Math.imul(hash^c.charCodeAt(0),16777619)>>>0;
 assert.equal(hash.toString(16).padStart(8,'0'),v4Hashes[i-1],'V4 answer '+i+' text changed beyond presentation/list numbering');
}
console.log('All six recommended answer texts match uploaded V4 after presentation normalization.');

for(const file of ['q6.html','print.html']){const raw=readFileSync(join(base,file),'utf8');const matches=[...raw.matchAll(/<div class="answer">(<h3>Experiment [123]:[\s\S]*?)<\/div><section class="answer-prototype"[^>]*>[\s\S]*?data-experiment="([^"]+)"/g)];assert.deepEqual(matches.map(m=>m[2]),['support','personalization','shared'],file+' prototypes must follow their own descriptions');}
