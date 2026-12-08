import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve,extname } from 'node:path';
import { chromium } from 'playwright';
import {handleEpochDemo} from '../epoch-demo/handler.mjs';
const base=resolve('epoch-times');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.pdf':'application/pdf'};
const server=createServer(async(req,res)=>{
 try{
  const path=new URL(req.url,'http://localhost').pathname;
  if(path==='/api/epoch-demo'){const chunks=[];for await(const c of req)chunks.push(c);const r=await handleEpochDemo(new Request('http://localhost/api/epoch-demo',{method:req.method,...(req.method==='GET'?{}:{body:Buffer.concat(chunks)})}));res.writeHead(r.status,{'content-type':'application/json'});res.end(await r.text());return}
  if(!path.startsWith('/epoch-times')){res.writeHead(404);res.end();return}
  const rel=path.slice('/epoch-times'.length).replace(/^\/+/,'')||'index.html';
  const file=resolve(base,extname(rel)?rel:rel+'.html');if(!file.startsWith(base+'/'))throw Error('Invalid path');
  const data=await readFile(file);res.writeHead(200,{'content-type':types[extname(file)]||'application/octet-stream'});res.end(data);
 }catch{res.writeHead(404);res.end()}
});
const production=process.env.EPOCH_PRODUCTION==='1';
const productionOrigin='https://anchit-tandon.com';
if(production){
 const expected=await readFile(resolve(base,'q6.html'),'utf8');
 const asset=expected.match(/src="(\/epoch-times\/assignment\.js\?v=\d+)"/)?.[1];
 assert.ok(asset,'Expected versioned prototype script in checked-out Q6');
 let ready=false,lastError='';
 // Cloudflare deploys asynchronously from the same main branch. Do not test an older release.
 for(let attempt=0;attempt<20;attempt++){
  try{
   const page=await fetch(productionOrigin+'/epoch-times/q6',{cache:'no-store',signal:AbortSignal.timeout(10000)});
   const html=await page.text();
   const api=await fetch(productionOrigin+'/api/epoch-demo',{cache:'no-store',signal:AbortSignal.timeout(10000)});
   const status=await api.json();
   if(page.ok&&new URL(page.url).origin===productionOrigin&&html.includes(asset)&&html.includes('id="q6-prototypes"')&&api.ok&&status.mode==='sandbox'){
    ready=true;break;
   }
   lastError='Unexpected route, script version or sandbox status: '+page.status+' / '+api.status;
  }catch(error){lastError=String(error)}
  if(attempt<19)await new Promise(r=>setTimeout(r,15000));
 }
 assert.ok(ready,'Production release not ready: '+lastError);
}else await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin=production?productionOrigin:'http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true});
try{
 for(const viewport of [{width:390,height:844},{width:768,height:1024},{width:1440,height:900}]){
  const page=await browser.newPage({viewport});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const load=async n=>{const response=await page.goto(origin+'/epoch-times/q'+n);assert.ok(response?.ok(),'HTTP status for Q'+n);assert.equal(new URL(page.url()).origin,origin,'Canonical host for Q'+n);if(n===6)await page.locator('#experiment-studio .lab-heading').waitFor();assert.equal(await page.locator('[data-experiment]').count(),n===6?3:0,'Only Q6 contains prototypes');assert.equal(await page.locator('.lab-measurements').count(),0);assert.equal(await page.locator('.answer-boundary').count(),1);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'No page overflow Q'+n);};
  const assertPaired=async()=>{assert.deepEqual(await page.locator('#q6 .answer-prototype').evaluateAll(els=>els.map(el=>[el.previousElementSibling?.querySelector('h3')?.textContent,el.querySelector('[data-experiment]')?.dataset.experiment])),[['Experiment 1: Customer assistance (Low effort)','support'],['Experiment 2: Walter, personal AI newsreader (High effort)','personalization'],['Experiment 3: Seats for Friends (Medium effort)','shared']]);};
  const assertClean=async()=>{const labs=page.locator('[data-experiment]');assert.equal(await labs.count(),3);for(const lab of await labs.all()){await lab.locator('.lab-heading').waitFor();assert.equal(await lab.locator('[data-role="scenario"],[data-role="iteration"],.advanced-review,.lab-details,.lab-measure-link,[data-lab="random"]').count(),0);assert.doesNotMatch(await lab.innerText(),/Sample account context|Advanced demo controls|Demo visit history|Randomly assign a demo visit|Reset current visit|Functional iteration|Read measurement definitions in Q3/i);}};
  let host='#experiment-studio';const click=async a=>{await page.locator(host+' [data-lab="'+a+'"]').click();};
  const title=async s=>{await page.locator(host+' [data-role="live"] h3').filter({hasText:s}).waitFor()};
  for(let n=1;n<=5;n++)await load(n);
  await load(6);await assertClean();await assertPaired();assert.ok(await page.locator(host+' .subscriber-help').isVisible());assert.equal(await page.locator(host+' .subscriber-reasons button').count(),5);assert.equal(await page.locator(host+' [data-lab="arm:B"]').getAttribute('aria-pressed'),'true');assert.ok(await page.evaluate(()=>document.querySelector('.subscriber-help').compareDocumentPosition(document.querySelector('.subscriber-reasons'))&Node.DOCUMENT_POSITION_FOLLOWING));await click('subscriber-only');assert.equal(await page.locator(host+' .lab-builder').isVisible(),false);await click('subscriber-only');await click('reset-current');assert.equal(await page.locator(host+' .subscriber-help').count(),0);await click('arm:B');await click('chat');await title('Support handoff');await page.locator(host+' [data-role="search"]').fill('billing');assert.equal(await page.locator('#experiment-studio [data-lab="topic:access"]').isVisible(),false);await click('topic:billing');await title('Help guidance');await click('cancel');await title('Cancellation confirmed');
  await click('arm:C');await click('diagnose');await title('Subscription access');await click('recover');await title('Help with your subscription');await click('stay');await title('Subscription kept');
  const stateBefore=await page.locator(host+' [data-role="live"]').innerHTML();await click('fullscreen');assert.equal(await page.locator('.lab-expanded').count(),1);assert.equal(await page.locator(host+' [data-role="live"]').innerHTML(),stateBefore);await page.keyboard.press('Escape');assert.equal(await page.locator('.lab-expanded').count(),0);assert.equal(await page.locator(host+' [data-role="live"]').innerHTML(),stateBefore);
  await load(6);assert.equal(await page.locator('[data-experiment]').count(),3);
  host='[data-experiment="personalization"]';
  assert.ok(await page.locator(host+' .walter-prompt').isVisible(),'Walter upfront by default');
  const prompt=await page.locator(host+' .walter-prompt').innerText();
  await click('benefit:briefing');await title('Walter · Your daily briefing');await click('article:briefing');await title('Your reading list');
  assert.match(await page.locator(host+' .newsreader-list').innerText(),/ILLUSTRATIVE TOP STORY/);
  await click('arm:C');assert.equal(await page.locator(host+' .walter-prompt').count(),0);
  await click('reason:time');await page.locator(host+' .walter-prompt').waitFor();assert.equal(await page.locator(host+' .walter-prompt').innerText(),prompt);
  await click('benefit:briefing');await title('Walter · Your daily briefing');
  await click('arm:C');await click('reason:coverage');await page.locator(host+' .walter-prompt').waitFor();assert.equal(await page.locator(host+' .walter-prompt').innerText(),prompt);
  await click('arm:A');await click('reason:time');await page.locator(host+' [data-lab="reason:time"][aria-pressed="true"]').waitFor();assert.equal(await page.locator(host+' .walter-prompt').count(),0);
  host='[data-experiment="shared"]';assert.ok(await page.locator(host+' .sharing-prompt').isVisible());
  const sharePrompt=await page.locator(host+' .sharing-prompt').innerText();
  await click('arm:C');assert.equal(await page.locator(host+' .sharing-prompt').count(),0);await click('reason:price');await page.locator(host+' .sharing-prompt').waitFor();assert.equal(await page.locator(host+' .sharing-prompt').innerText(),sharePrompt);
  await click('invite');await title('Invitation ready');await click('fullscreen');await title('Invitation ready');await click('activate');await title('Invitation accepted');await click('fullscreen');await title('Invitation accepted');await click('stay');await title('Subscription kept');
  await assertClean();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'No horizontal page overflow');
  assert.equal(await page.locator('[data-experiment="support"] [data-lab="arm:B"]').getAttribute('aria-pressed'),'true');assert.equal(await page.locator('[data-experiment="personalization"] [data-lab="arm:A"]').getAttribute('aria-pressed'),'true');  // User controls the actual reason independently of sample account context.
  host='#experiment-studio';
  for(const n of [6]){
   await load(n);host='#experiment-studio';
   for(const arm of ['A','B','C']){
    await click('arm:'+arm);
    if((n===2||n===6)&&arm!=='A'){assert.ok(await page.locator(host+' .subscriber-help').isVisible());}
    assert.equal(await page.locator(host+' [data-lab^="reason:"]').count(),5);
    assert.equal(await page.locator(host+' [data-lab="skip-reason"]').count(),1);
    await click('reason:coverage');await page.locator(host+' [data-lab="reason:coverage"][aria-pressed="true"]').waitFor();
    assert.ok(await page.locator(host+' [data-role="feedback"]').isVisible());
    await page.locator(host+' [data-role="feedback"]').fill('Optional sample feedback');
    await click('fullscreen');assert.match(await page.locator(host+' .lab-selected-reason').innerText(),/coverage/);
    assert.equal(await page.locator(host+' [data-role="feedback"]').inputValue(),'Optional sample feedback');
    await click('fullscreen');await page.locator(host+' [data-lab="reason:other"]').waitFor({state:'visible'});await click('reason:other');
    await page.locator(host+' [data-lab="reason:other"][aria-pressed="true"]').waitFor();assert.equal(await page.locator(host+' [data-role="feedback"]').inputValue(),'');
   }
  }
  await load(6);host='[data-experiment="personalization"]';await click('arm:C');await click('reason:price');await click('offers');await title('Existing retention offers');assert.equal(await page.locator(host+' [data-lab="diagnose"]').count(),0);
  host='[data-experiment="shared"]';await click('arm:C');await click('reason:access');await click('offers');await title('Existing retention offers');assert.equal(await page.locator(host+' [data-lab="invite"]').count(),0);
  // Consolidated print view must preserve every written answer, every original evidence image,
  // the existing authorship disclosure, with interactive prototypes paired with each answer.
  const sourceAnswers=[];
  for(let n=1;n<=6;n++){
    await load(n);
    assert.equal(await page.locator('a.pdf-cta[href="/epoch-times/print.html"]').count(),1);
    sourceAnswers.push((await page.locator('section.page#q'+n+' .answer').allTextContents()).map(s=>s.replace(/\s+/g,' ').trim()));
  }
  await page.goto(origin+'/epoch-times');
  await page.waitForURL(url=>url.origin===origin&&/^\/epoch-times\/print(?:\.html)?$/.test(url.pathname));
  await page.locator('a.download-pdf').waitFor({state:'visible'});assert.equal(await page.locator('a.download-pdf').count(),1);assert.equal(await page.locator('#print-pdf').count(),0);assert.equal(await page.locator('.print-instruction').count(),0);
  assert.equal(await page.locator('.print-question').count(),6);
  assert.match(await page.locator('.print-authorship').innerText(),/Prepared with AI assistance/);
  assert.equal(await page.locator('[data-experiment]').count(),3);
  assert.equal(await page.locator('.answer-prototype').count(),3);await assertClean();await assertPaired();
  assert.equal(await page.locator('.reading-appendix,#customer-evidence,#industry-practices').count(),0);
  for(let n=1;n<=6;n++){const section=page.locator('#q'+n);assert.equal(await section.locator('.answer-prototype').count(),n===6?3:0);if(n===6)await section.locator('.lab-heading').first().waitFor();assert.equal(await section.locator('[data-experiment]').count(),n===6?3:0);}
  assert.equal(await page.locator('[data-experiment]').evaluateAll(els=>new Set(els.map(el=>el.id)).size),3,'Unique embedded experiment IDs');
  await page.locator('#q6 [data-experiment="support"] [data-lab="reason:price"]').click();await page.locator('#q6 [data-experiment="support"] [data-lab="reason:price"][aria-pressed="true"]').waitFor();
  assert.equal(await page.locator('#q6 [data-experiment="shared"] [data-lab="reason:price"][aria-pressed="true"]').count(),0,'Prototype state is independent');await assertClean();
  assert.ok(await page.evaluate(()=>Array.from(document.querySelectorAll('#print-answers img')).every(i=>i.complete&&i.naturalWidth>0)));
  for(let n=1;n<=6;n++)assert.deepEqual((await page.locator('#q'+n+' .answer').allTextContents()).map(s=>s.replace(/\s+/g,' ').trim()),sourceAnswers[n-1],'Print answer text '+n);
  assert.equal(await page.locator('a.download-pdf').getAttribute('href'),'/epoch-times/assignment-review.pdf');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'No print-view page overflow');
  const staticResponse=await page.request.get(origin+'/epoch-times/assignment-review.pdf');
  assert.ok(staticResponse.ok(),'Static PDF HTTP status');
  assert.match(staticResponse.headers()['content-type']||'',/application\/pdf/);
  const staticPdf=await staticResponse.body();assert.equal(staticPdf.subarray(0,5).toString(),'%PDF-');assert.ok(staticPdf.length>10000);
  const noJs=await browser.newContext({viewport,javaScriptEnabled:false});const reader=await noJs.newPage();await reader.goto(origin+'/epoch-times/print.html');assert.equal(await reader.locator('.print-question').count(),6,'All answers available without JavaScript');for(const legacy of ['index.html','reference.html','gemini-code-1796681763939.html']){await reader.goto(origin+'/epoch-times/'+legacy);await reader.waitForURL(url=>url.origin===origin&&/^\/epoch-times\/print(?:\.html)?$/.test(url.pathname));assert.equal(await reader.locator('.print-question').count(),6);for(let n=1;n<=6;n++)assert.deepEqual((await reader.locator('#q'+n+' .answer').allTextContents()).map(s=>s.replace(/\s+/g,' ').trim()),sourceAnswers[n-1]);}await noJs.close();
  const refPdf=await page.request.get(origin+'/epoch-times/reference.pdf');assert.ok(refPdf.ok());assert.deepEqual(await refPdf.body(),staticPdf,'Legacy PDF equals canonical PDF');
  const pdf=await page.pdf({format:'A4',preferCSSPageSize:true,printBackground:true});
  assert.equal(pdf.subarray(0,5).toString(),'%PDF-');
assert.deepEqual(errors,[]);await page.close();console.log('Functional experiments browser pass',viewport);
 }
}finally{await browser.close();if(server.listening)await new Promise(r=>server.close(r))}
