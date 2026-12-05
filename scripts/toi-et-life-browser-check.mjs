import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const origin=process.env.PORTFOLIO_TEST_ORIGIN||'http://localhost:8099';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
try{
 for(const width of [320,390,768,1440]){
  const ctx=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});
  await ctx.route('https://**/*',r=>r.abort());
  const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  async function open(path){const r=await p.goto(origin+path,{waitUntil:'domcontentloaded'});if(r)assert.equal(r.status(),200,path);else assert.equal(new URL(p.url()).hash,new URL(origin+path).hash,path+' hash navigation');const decline=p.locator('#consentBar [data-consent="denied"]');if(await decline.isVisible()){await decline.click();await p.locator('#consentBar').waitFor({state:'detached'});}assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),path+' overflow '+width);}
  for(const [route,deck] of [['/toi-life-integration','/toi-life-deck'],['/et-life-integration','/et-life-deck']]){
   const et=route.startsWith('/et-'),work=et?'health-0':'health-4',care=et?'lifestyle-1':'lifestyle-3';await open(route+'?baseline=1#article/'+work);assert(await p.locator('.articlebody a[href^="https://"]').isVisible());assert.equal(await p.locator('.nudge').count(),0);assert.equal(await p.locator('.bottom [data-go="life"]:visible').count(),0);await open(route+'?baseline=0#article/'+work);
   await p.locator('.nudge [data-calm="work"]').click();
   assert(await p.locator('#clock').isVisible());await p.locator('[data-go="calmrate"]').click();await p.locator('[data-finish-skip]').click();await p.waitForURL('**#article/'+work);
   await p.locator('.nudge [data-dismiss]').click();assert.equal(await p.locator('.nudge').count(),0);await p.locator('.reviewerBar [data-demo-launch="calm"]').click();assert(await p.locator('.nudge [data-calm="work"]').isVisible());
   await open(route+'#article/'+(route.startsWith('/et-')?'city':'politics')+'-0');assert.equal(await p.locator('.nudge').count(),0);
   await open(route+'#article/'+care);await p.locator('.nudge [data-start="parents"]').click();await p.locator('#actionForm button[type="submit"]').click();
   assert(await p.locator('.success').isVisible());await p.locator('[data-recipient]').first().click();
   await p.locator('[data-answer]').first().click();assert(await p.locator('.success').isVisible());
   await open(route+'?replay=1#article/'+work);assert(await p.locator('.nudge [data-calm="work"]').isVisible());assert(await p.locator('.reviewerBar [data-demo-launch="care"]').isVisible());if(et){await open(route+'#recover');await p.locator('[data-recovery-case="active"]').click();await p.locator('[data-check-recovery]').click();assert(await p.getByRole('status').filter({hasText:'restore access'}).isVisible());}else{await open(route+'#article/'+care);await p.locator('[data-save-reading]').click();assert(await p.getByRole('heading',{name:'Continue reading'}).isVisible());await p.locator('[data-resume-reading]').click();await p.waitForURL('**#article/'+care);}await open(route+'#inventory');assert(await p.getByRole('heading',{name:'Discovery inventory'}).isVisible());
   await p.locator('[data-filter="none"]').click();assert.equal(await p.locator('.listitem').filter({hasText:'Action:'}).count(),0);
   await open(deck);assert(await p.locator('.slide').first().isVisible());assert(await p.locator('.slide').last().isVisible());await p.locator('.slide').last().scrollIntoViewIfNeeded();assert(await p.evaluate(()=>scrollY>0));
  }
  assert.deepEqual(errors,[],width+' page errors');
  await ctx.close();
 }
 console.log('PASS: TOI and ET prototypes, nudge dismissal, return, sample family flow, inventory, scroll decks and portal across four widths.');
}finally{await browser.close();}
