import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
const root=process.argv[2]||'www';const base=join(root,'epoch-times');
const expected=[[],['presentation'],['support'],['metrics'],['playbook'],['warning'],['support','personalization','shared']];
for(let i=0;i<=6;i++){const page=i?'q'+i:'index';const html=readFileSync(join(base,page+'.html'),'utf8');assert(html.includes('Prepared with AI assistance'),page);assert(!html.includes('How this assignment was built'),page);if(i===0)assert(html.includes('Executive brief'),page);assert(html.includes('noindex,nofollow'),page);assert.equal((html.match(/class="pdf-cta" href="\/epoch-times\/print.html"/g)||[]).length,1,page);assert.equal((html.match(/aria-current="page"/g)||[]).length,1,page);assert.deepEqual([...html.matchAll(/data-experiment="([^"]+)"/g)].map(m=>m[1]),expected[i],page);assert(!/href="#q\d"/.test(html),page);for(const [,file] of html.matchAll(/src="\/epoch-times\/(evidence-[^"]+)"/g))assert(existsSync(join(base,file)),file);}
const js=readFileSync(join(base,'assignment.js'),'utf8');assert(js.includes('One experiment component, one state, two display sizes'));assert(js.includes('placeholder.replaceWith(lab)'));assert(js.includes('functional-lab'));assert(existsSync(join(base,'experiment-model.mjs')));assert(!js.includes('function renderFlow'));console.log('Epoch Times route, evidence, disclosure and widget manifest checks passed.');

for(const file of ['print.html','print.js','print.css'])assert(existsSync(join(base,file)),file);
const printHtml=readFileSync(join(base,'print.html'),'utf8');assert(printHtml.includes('Prepared with AI assistance'));assert(printHtml.includes('id="print-pdf"'));console.log('Full assignment print-view manifest passed.');
