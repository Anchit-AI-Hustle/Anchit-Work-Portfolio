import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const origin=process.env.PORTFOLIO_TEST_ORIGIN||'http://localhost:8099';
const slugs=['gaana','emergence-ai','careers360','medanta','pw','lenskart','amar-ujala','et','times-health','radio-mirchi'];
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
try{
 for(const width of [390,1440]){
  const ctx=await browser.newContext({viewport:{width,height:900}});
  for(const slug of slugs){
   const base='/'+slug+'-interview',p=await ctx.newPage(),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.route('https://**/*',r=>r.abort());
   const open=async path=>{const r=await p.goto(origin+path,{waitUntil:'domcontentloaded'});assert.equal(r.status(),200,path);assert(await p.locator('main').isVisible(),path+' main');assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),path+' overflow '+width);};
   await open(base);
   const chapters=await p.locator('.side-chapter').evaluateAll(a=>[...new Set(a.map(x=>x.getAttribute('href')))]);
   for(const chapter of chapters)await open(chapter);
   await open(base+'/questions');
   const total=slug==='emergence-ai'?36:17;
   assert.equal(await p.locator('.question-card').count(),total);
   assert.equal(await p.locator('.spoken-answer:visible').count(),total);
   assert.equal(await p.locator('textarea,#mock-reveal,#toggle-answers').count(),0);
   await p.locator('#question-search').fill('nonexistent-qa-xyz');
   assert(await p.locator('#question-empty').isVisible());
   await p.locator('#question-search').fill('');
   await p.locator('#single-question').check();
   assert.equal(await p.locator('.question-card:visible').count(),1);
   await p.locator('#question-next').click();
   assert(await p.locator('#q-2').isVisible());
   if(width===390){
    await p.locator('#book-menu').click();
    assert.equal(await p.locator('#book-menu').getAttribute('aria-expanded'),'true');
    await p.keyboard.press('Escape');
    assert.equal(await p.locator('#book-menu').getAttribute('aria-expanded'),'false');
   }else{
    assert(await p.locator('#book-sidebar').isVisible());
    await p.locator('#side-filter').fill('nonexistent-qa-xyz');
    assert.equal(await p.locator('.side-item:visible').count(),0);
    await p.locator('#side-filter').fill('');
    await p.locator('.side-item[href="#q-3"]').click();
    assert(await p.locator('#q-3').isVisible());
   }
   await open(base+'/mock');
   assert.equal(await p.locator('.spoken-answer:visible').count(),total);
   assert.equal(await p.locator('.worked-example:visible').count(),total);
   assert.equal(await p.locator('textarea,#mock-reveal,#toggle-answers').count(),0);
   await open(base+'/problem-solving');
   assert.equal(await p.locator('details.case-solution[open]').count(),slug==='emergence-ai'?13:12);
   assert.deepEqual(errors,[],slug+' JS errors at '+width);
   await p.close();
  }
  await ctx.close();
 }
 console.log('PASS: all interview books and chapters at mobile and desktop; visible answers, filtering, drawer, question navigation, case solutions and no overflow.');
}finally{await browser.close();}
