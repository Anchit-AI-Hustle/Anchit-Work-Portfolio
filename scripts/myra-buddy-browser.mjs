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
for(const width of [390,1440]){
const page=await browser.newPage({viewport:{width,height:900}});const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto((process.env.MYRA_LIVE_ORIGIN||('http://127.0.0.1:'+server.address().port))+'/building-next/mmt');
await page.getByRole('heading',{name:'Your vacation should feel like a vacation.'}).waitFor();
assert.equal(await page.locator('#mGMV').innerText(),'₹100.0 Cr');assert.equal(await page.locator('#mRevenue').innerText(),'₹12.0 Cr');await page.locator('#mAdopt').fill('40');assert.equal(await page.locator('#mRevenue').innerText(),'₹24.0 Cr');
assert.ok(await page.locator('.hero-art svg').isVisible());
await page.locator('#openBuddy').click();await page.locator('#buddyPanel').waitFor({state:'visible'});
await page.locator('#buddyShortcuts [data-request="I am tired, help me relax"]').click();
await page.locator('#buddyResult').getByText('Unhurried rest at your accommodation',{exact:true}).waitFor();
await page.locator('#buddyResult').getByRole('button',{name:'Choose experience'}).first().click();await page.locator('#buddyApprove').waitFor({state:'visible'});await page.locator('#buddyApprove').click();await page.locator('#buddyApproval').waitFor({state:'hidden'});
assert.match(await page.locator('#itinerary').innerText(),/Unhurried rest/);
await page.locator('#buddyShortcuts [data-request="Find me an adventure"]').click();await page.locator('#buddyResult').getByText('Kayaking',{exact:true}).waitFor();
await page.locator('#buddyShortcuts [data-request="Find local food for lunch"]').click();await page.locator('#buddyResult').getByText('Local cuisine lunch stop',{exact:true}).waitFor();
await page.reload();await page.locator('#resume').click();await page.locator('#buddyPanel').waitFor({state:'visible'});
await page.locator('#finishTrip').click();await page.locator('#afterCare').waitFor({state:'visible'});await page.locator('#aftercare').click();await page.locator('#afterResult').getByText(/Reflection saved/).waitFor();
await page.goto((process.env.MYRA_LIVE_ORIGIN||('http://127.0.0.1:'+server.address().port))+'/building-next/mmt-case-study');await page.getByRole('heading',{name:'From booking a trip to owning the vacation experience.'}).waitFor();assert.equal(await page.locator('#gmv').innerText(),'₹100.0 Cr');assert.equal(await page.locator('#rev').innerText(),'₹12.0 Cr');assert.equal(await page.locator('#cm').innerText(),'₹7.0 Cr');await page.locator('#a').fill('40');assert.equal(await page.locator('#cm').innerText(),'₹14.0 Cr');assert.ok(await page.locator('#sources a').count()>=6);await page.getByRole('link',{name:'Try prototype',exact:true}).click();await page.locator('#openBuddy').waitFor({state:'visible'});assert.equal(errors.length,0,errors.join(';'));assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Horizontal overflow');await page.close();
}
console.log('PASS: real API handler + mobile and desktop Trip Buddy direct entry, recommendations, approval, resume and aftercare.');
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
