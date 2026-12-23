import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { handleMyra, MyraTrip } from '../myra/worker.mjs';
const objects=new Map();
const env={MYRA_TRIP:{idFromName:t=>t,get:t=>{if(!objects.has(t)){const m=new Map();const storage={get:async k=>structuredClone(m.get(k)),put:async(k,v)=>m.set(k,structuredClone(v)),setAlarm:async()=>{},deleteAll:async()=>m.clear(),transaction:async fn=>fn(storage)};objects.set(t,new MyraTrip({storage}));}return {fetch:(url,init)=>objects.get(t).fetch(new Request(url,init))};}}};
const html=await readFile(new URL('../building-next/mmt.html',import.meta.url),'utf8');
const study=await readFile(new URL('../building-next/mmt-case-study.html',import.meta.url),'utf8');
const server=createServer(async(req,res)=>{try{if(req.url==='/api/myra-autopilot'){const chunks=[];for await(const c of req)chunks.push(c);const r=await handleMyra(new Request('http://localhost'+req.url,{method:req.method,body:Buffer.concat(chunks)}),env);res.writeHead(r.status,Object.fromEntries(r.headers));res.end(await r.text());}else{res.writeHead(200,{'content-type':'text/html'});res.end(req.url.startsWith('/building-next/mmt-case-study')?study:html);}}catch(e){res.writeHead(500);res.end(String(e));}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;try{
browser=await chromium.launch({headless:true});
for(const width of [390,820,1440]){
const page=await browser.newPage({viewport:{width,height:900}});const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto((process.env.MYRA_LIVE_ORIGIN||('http://127.0.0.1:'+server.address().port))+'/building-next/mmt');
await page.getByRole('heading',{name:'Your vacation should feel like a vacation.'}).waitFor();

assert.ok(await page.locator('.hero-art svg').isVisible());
// The demo a first-time visitor is sent to: one bad day, one plan, one approval.
assert.match(await page.locator('.concept-bar').innerText(),/not affiliated with MakeMyTrip/);
await page.locator('#openRescue').click();await page.locator('#approveRescue').waitFor({state:'visible'});
assert.match(await page.locator('#rescueResult').innerText(),/One plan for 4 problems[\s\S]*₹1,800[\s\S]*₹700[\s\S]*\+₹200/);
assert.ok(await page.evaluate(()=>document.querySelector('#rescueResult').getBoundingClientRect().top<document.querySelector('#rescueAdjust').getBoundingClientRect().top),'Plan must come before its inputs');
assert.ok(await page.locator('#decision').isHidden(),'One place to approve the rescue plan');
await page.locator('#rescueAdjust summary').click();await page.locator('#rMealQuote').fill('100');await page.locator('#makeRescue').click();await page.locator('#rescueResult').getByText('Keep the meal you were quoted',{exact:true}).waitFor();
await page.locator('#approveRescue').click();await page.locator('#rescueResult').getByText('Plan approved. 0 of 3 confirmed.',{exact:true}).waitFor();
for(let i=1;i<=3;i++){await page.locator('#rescueResult').getByRole('button',{name:'I confirm this is done'}).first().click();await page.locator('#rescueResult').getByText(i<3?'Plan approved. '+i+' of 3 confirmed.':'Your day is back on track.',{exact:true}).waitFor();}
await page.locator('#openBuddy').click();await page.locator('#buddyPanel').waitFor({state:'visible'});
await page.locator('#buddyShortcuts [data-request="I am tired, help me relax"]').click();
await page.locator('#buddyResult').getByText('Unhurried rest at your accommodation',{exact:true}).waitFor();
await page.locator('#buddyResult').getByRole('button',{name:'Choose experience'}).first().click();await page.locator('#buddyApprove').waitFor({state:'visible'});await page.locator('#buddyApprove').click();await page.locator('#buddyApproval').waitFor({state:'hidden'});
assert.match(await page.locator('#itinerary').innerText(),/Unhurried rest/);
await page.locator('#buddyShortcuts [data-request="Find me an adventure"]').click();await page.locator('#buddyResult').getByText('Kayaking',{exact:true}).waitFor();
await page.locator('#buddyShortcuts [data-request="Find local food for lunch"]').click();await page.locator('#buddyResult').getByText('Local cuisine lunch stop',{exact:true}).waitFor();
await page.locator('#realQuote').fill('800');await page.locator('[data-problem="taxi"]').click();await page.locator('#buddyResult').getByText('Compare local cab (sample)',{exact:true}).waitFor();await page.locator('#buddyResult').getByText('Illustrative difference below your quote: ₹350',{exact:true}).waitFor();const oldItinerary=await page.locator('#itinerary').innerText();await page.locator('#buddyResult .option').filter({hasText:'Compare local cab (sample)'}).getByRole('button',{name:'Choose response'}).click();await page.locator('#buddyApprove').waitFor({state:'visible'});await page.locator('#buddyApprove').click();await page.locator('#buddyApproval').waitFor({state:'hidden'});assert.equal(await page.locator('#itinerary').innerText(),oldItinerary);assert.match(await page.locator('#servicePlans').innerText(),/planned, not booked/);
for(const [problem,expected] of [['hotel','Request room change or repair'],['food','Local set meal (sample)'],['bored','Beach sunset'],['tired','Unhurried rest at your accommodation']]){await page.locator('[data-problem="'+problem+'"]').click();await page.locator('#buddyResult').getByText(expected,{exact:true}).waitFor();}
await page.reload();await page.locator('#resume').click();await page.locator('#buddyPanel').waitFor({state:'visible'});
await page.locator('#finishTrip').click();await page.locator('#afterCare').waitFor({state:'visible'});await page.locator('#aftercare').click();await page.locator('#afterResult').getByText(/Reflection saved/).waitFor();
await page.goto((process.env.MYRA_LIVE_ORIGIN||('http://127.0.0.1:'+server.address().port))+'/building-next/mmt-case-study');await page.getByRole('heading',{name:'From booking a trip to owning the vacation experience.'}).waitFor();assert.equal(await page.locator('#gmv').innerText(),'$12,500');assert.equal(await page.locator('#rev').innerText(),'$1,000');assert.equal(await page.locator('#cm').innerText(),'−$1,500');// The scenario table is static copy, so recompute every row from the model it describes.
const model=(attach,order,take,cost)=>{const per=attach/100*order*take/100-cost,f=(n,d)=>(n<0?'−':'')+'$'+Math.abs(n).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});return [f(per,2),f(per*5000,0)];};
const rows=await page.locator('#scenarios tbody tr').evaluateAll(t=>t.map(x=>[...x.children].slice(2).map(c=>c.textContent)));assert.deepEqual(rows,[model(10,25,8,.5),model(10,25,8,.15),model(30,25,8,.5),model(20,40,10,.5)]);
assert.equal(Math.ceil(1500/(476.802/43.528*3)),46);
const cited=await page.evaluate(()=>[...document.querySelectorAll('main section:not(#sources) a[href^="#s"]')].map(a=>a.getAttribute('href')).filter(h=>/^#s\d+$/.test(h)));for(let i=1;i<=10;i++)assert.ok(cited.includes('#s'+i),'Source listed but never cited: '+i);
if(width===390)assert.equal(await page.locator('td').first().evaluate(e=>getComputedStyle(e).display),'block','Tables must stack on phones');
await page.locator('#a').fill('10');assert.equal(await page.locator('#cm').innerText(),'−$3,000');assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Case-study horizontal overflow');assert.ok(await page.locator('#sources a').count()>=6);await page.getByRole('link',{name:'Try prototype',exact:true}).click();await page.locator('#openBuddy').waitFor({state:'visible'});assert.equal(errors.length,0,errors.join(';'));assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Horizontal overflow');await page.close();
}
console.log('PASS: real API handler + mobile and desktop Trip Buddy direct entry, recommendations, approval, resume and aftercare.');
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
