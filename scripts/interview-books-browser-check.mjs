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
   const decline=p.locator('#consentBar [data-consent="denied"]');
   if(await decline.isVisible()){await decline.click();await p.locator('#consentBar').waitFor({state:'detached'});}
   const chapters=await p.locator('.side-chapter').evaluateAll(a=>[...new Set(a.map(x=>x.getAttribute('href')))]);
   for(const chapter of chapters)await open(chapter);
   await open(base+'/questions');
   const total=slug==='emergence-ai'?70:39;
   assert.equal(await p.locator('.question-card').count(),total);
   assert.equal(await p.locator('[data-resume="true"] .spoken-answer:visible').count(),22);
   if(slug==='emergence-ai')assert.equal(await p.locator('.question-card').filter({hasText:'Emergence: verified autonomy and semiconductor strategy'}).count(),12);
   assert.equal(await p.locator('.spoken-answer:visible').count(),total);
   assert.equal(await p.locator('textarea,#mock-reveal,#toggle-answers').count(),0);
   assert.equal(await p.locator('#question-search,#question-topic,#single-question,#question-prev,#question-next,.question-index,.question-directory').count(),0);
   if(width===390){
    await p.locator('#book-menu').click();
    assert.equal(await p.locator('#book-menu').getAttribute('aria-expanded'),'true');
   }else assert(await p.locator('#book-sidebar').isVisible());
   await p.locator('#side-filter').fill('nonexistent-qa-xyz');
   assert.equal(await p.locator('.side-item:visible').count(),0);
   assert(await p.locator('#side-empty').isVisible());
   await p.locator('#side-filter').fill('');
   await p.locator('.side-item[href="#q-3"]').click();
   await p.waitForFunction(()=>location.hash==='#q-3');
   assert(await p.locator('#q-3').isVisible());
   if(width===390){
    assert.equal(await p.locator('#book-menu').getAttribute('aria-expanded'),'false');
    await p.locator('#book-menu').click();
   }else{
    const sidebarTop=await p.locator('#book-sidebar').evaluate(x=>x.getBoundingClientRect().top);
    assert(sidebarTop>=0&&sidebarTop<=80,slug+' sticky sidebar after jump');
    assert(await p.locator('#side-filter').isVisible());
   }
   await p.locator('.side-item[href="#q-'+total+'"]').click();
   await p.waitForFunction(n=>location.hash==='#q-'+n,total);
   if(width===390)await p.locator('#book-menu').click();
   await p.locator('.side-item[href="#q-1"]').click();
   await p.waitForFunction(()=>location.hash==='#q-1');
   assert.equal(await p.locator('.spoken-answer:visible').count(),total);
   await p.goto(origin+base+'/mock',{waitUntil:'domcontentloaded'});
   await p.waitForURL(url=>url.pathname===base+'/questions');
   assert.equal(await p.locator('.question-card').count(),total);
   await open(base+'/problem-solving');
   assert.equal(await p.locator('details.case-solution[open]').count(),slug==='emergence-ai'?27:26);
   assert.deepEqual(errors,[],slug+' JS errors at '+width);
   await p.close();
  }
  await ctx.close();
 }
 console.log('PASS: all interview books and chapters at mobile and desktop; visible answers, filtering, drawer, question navigation, case solutions and no overflow.');
}finally{await browser.close();}
