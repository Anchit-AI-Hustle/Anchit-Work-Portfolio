import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const BASE=process.env.PORTFOLIO_TEST_ORIGIN||'http://localhost:8099';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
try{
 for(const width of [390,768,1440]){
  const page=await browser.newPage({viewport:{width,height:860}});
  const errors=[];page.on('pageerror',err=>errors.push(err.message));
  const response=await page.goto(BASE+'/',{waitUntil:'domcontentloaded',timeout:30000});
  assert(response&&response.status()===200,'Portfolio must load');
  await page.waitForFunction(()=>typeof window.switchView==='function',{timeout:12000});
  await page.evaluate(()=>window.switchView('case-studies'));
  await page.locator('#view-case-studies.active').waitFor({state:'visible',timeout:12000});
  assert.equal(await page.locator('#view-case-studies .case-studies-card').count(),11,'Eleven case study cards');
  assert(await page.locator('#view-case-studies a.case-studies-card[href="/medanta-study"]').isVisible(),'Medanta card visible');
  assert(await page.locator('#view-case-studies a.case-studies-card[href="/careers360-study/"]').isVisible(),'Careers360 card visible');
  assert(await page.locator('#view-case-studies a[href="/medanta-study#presentation-deck"]').isVisible(),'Presentation link visible');
  const css=await page.locator('.sidebar-item[data-view="case-studies"]').getAttribute('class');
  assert(css?.includes('active'),'Case Studies tab must be active');
  const shape=await page.evaluate(()=>{
   const cards=[...document.querySelectorAll('#view-case-studies .case-studies-card')].map(el=>el.getBoundingClientRect());
   const overlap=cards.some((a,i)=>cards.some((b,j)=>i<j&&Math.min(a.right,b.right)-Math.max(a.left,b.left)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2));
   return {scrollWidth:document.documentElement.scrollWidth,innerWidth,overlap};
  });
  assert(shape.scrollWidth<=shape.innerWidth+2,'Horizontal overflow at '+width+': '+JSON.stringify(shape));
  assert(!shape.overlap,'Study cards collide at '+width);
  assert.deepEqual(errors,[],'Portfolio JS page errors at '+width);
  await page.evaluate(()=>window.switchView('home'));
  await page.locator('#view-home.active').waitFor({state:'visible'});
  await page.evaluate(()=>document.querySelector('.sidebar-item[data-view="case-studies"]').click());
  await page.locator('#view-case-studies.active').waitFor({state:'visible'});
  await page.close();
 }
 const routes=[
  '/radio-mirchi/index.html','/radio-mirchi/lab.html','/radio-mirchi-interview-prep.html',
  '/ET_Study/index.html','/TimesHealth_Study/index.html','/pw-study/index.html',
  '/lenskart-study/index.html','/amar-ujala/study.html','/medanta-study/index.html',
  '/careers360-study/index.html','/building-next/mmt-case-study.html','/building-next/mmt.html',
  '/gaana-study/index.html','/gaana-study/presentation.html','/emergence-ai-study/index.html','/emergence-ai-study/presentation.html'
 ];
 const ctx=await browser.newContext();
 for(const path of routes){
  const response=await ctx.request.get(BASE+path);
  assert.equal(response.status(),200,'Built case-study route not served: '+path);
 }
 for(const slug of ['gaana-study','emergence-ai-study']){
  for(const width of [390,1440]){
   const page=await ctx.newPage({viewport:{width,height:900}});
   await page.setViewportSize({width,height:900});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   // External CDN availability is not a deterministic CI prerequisite.
   await page.route('https://**/*',route=>route.abort());
   await page.goto(BASE+'/'+slug+'/index.html',{waitUntil:'domcontentloaded'});
   assert.equal(await page.locator('.media-card').count(),slug==='gaana-study'?7:4);
   assert.equal(await page.locator('button[data-video]').count(),2);
   for(const id of ['business','comparison','experiments','interview']) assert.equal(await page.locator('#'+id).count(),1,slug+' missing '+id);
   if(slug==='gaana-study'){
    await page.locator('#discover').click();
    await page.locator('#save').click();
    assert((await page.locator('#mix').innerText()).includes('Ritual saved'));
    await page.locator('#compare').click();
    assert(await page.locator('#confirm-plan').isEnabled());
    await page.locator('#confirm-plan').click();
    assert((await page.locator('#demo-subscription-status').innerText()).includes('No payment'));
    await page.locator('#plan').selectOption('799');
    assert(await page.locator('#confirm-plan').isDisabled());
   }else{
    await page.locator('#scope').selectOption('write');
    await page.locator('#run').click();
    assert.equal(await page.locator('.workflow-stage .done').count(),3);
    assert(await page.locator('#approve').isEnabled());
    await page.locator('#approve').click();
    assert.equal(await page.locator('.workflow-stage .done').count(),4);
    await page.locator('#scenario').selectOption('inject');
    await page.locator('#run').click();
    assert((await page.locator('#demo-run-status').innerText()).includes('Blocked'));
    assert(await page.locator('#approve').isDisabled());
   }
   if(slug==='gaana-study'){
    for(const img of await page.locator('.media-card.phone img').all()){
     await img.scrollIntoViewIfNeeded();
     // Wait for the lazy load, then decode the file's own bytes. el.decode() on a
     // lazy image is rejected by Chrome 161 even when the file is valid.
     const file=await img.evaluate(async el=>{
      if(!el.complete)await new Promise((done,fail)=>{el.onload=done;el.onerror=()=>fail(new Error('Screenshot did not load: '+el.src));});
      const res=await fetch(el.src);
      const blob=await res.blob();
      try{const bmp=await createImageBitmap(blob);return {src:el.src,status:res.status,width:bmp.width};}
      catch(e){return {src:el.src,status:res.status,type:blob.type,bytes:blob.size,error:String(e)};}
     });
     assert(file.width>0,'Local audit screenshot must decode: '+JSON.stringify(file));
     assert(await img.evaluate(el=>el.naturalWidth>0),'Local audit screenshot must decode');
    }
   }
   await page.goto(BASE+'/'+slug+'/presentation.html',{waitUntil:'domcontentloaded'});
   assert.equal(await page.locator('.slide').count(),10);
   assert.equal(await page.locator('.slide.active').count(),1);
   assert(await page.locator('.slide.active').isVisible());
   await page.locator('#next').click();
   assert.equal(await page.locator('#slidecount').innerText(),'2 / 10');
   await page.keyboard.press('End');
   assert.equal(await page.locator('#slidecount').innerText(),'10 / 10');
   assert(await page.locator('#next').isDisabled());
   await page.keyboard.press('Home');
   assert.equal(await page.locator('#slidecount').innerText(),'1 / 10');
   assert(await page.locator('#prev').isDisabled());
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Deck horizontal overflow '+slug+' '+width);
   assert.deepEqual(errors,[],'JS errors '+slug+' '+width);
   await page.close();
  }
 }
 await ctx.close();
 console.log('PASS: Case Studies works at 390, 768 and 1440 px; eleven cards, navigation, linked routes and overlap.');
}finally{await browser.close();}
