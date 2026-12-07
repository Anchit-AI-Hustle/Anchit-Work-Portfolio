import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {handleEpochDemo} from '../epoch-demo/handler.mjs';
const send=async body=>handleEpochDemo(new Request('https://demo.invalid/api/epoch-demo',{method:'POST',body:JSON.stringify(body)}));
const cases=[
 [{demo:'flow',action:'offer:annual',step:'survey',reason:'price'},200],
 [{demo:'flow',action:'offer:annual',step:'survey',reason:'use'},409],
 [{demo:'flow',action:'accept',step:'offer',offer:'pause',agreed:true,duration:'2'},200],
 [{demo:'flow',action:'accept',step:'offer',offer:'pause',agreed:true,duration:'3'},422],
 [{demo:'flow',action:'cancel',step:'survey'},409],
 [{demo:'flow',action:'cancel',step:'offers'},200],
 [{demo:'flow',action:'reactivate',step:'cancelled'},200],
 [{demo:'support',action:'stay',step:'topic'},200],
 [{demo:'seat',action:'invite',eligible:'no'},409],
 [{demo:'seat',action:'activate',eligible:'yes',step:'invited'},200],
 [{demo:'ai',action:'open',profile:'access',mode:'ai'},200],
 [{demo:'metrics',n:1000,r:210,v:15000,c:12,d:800,p:160},200],
 [{demo:'metrics',n:100,r:101,v:100,c:0,d:1,p:0},422],
 [{demo:'play',action:'accept-offer',step:'offer',offer:'pause',duration:'2 months'},200],
 [{demo:'warning',action:'return'},200]
];
for(const [body,status] of cases)assert.equal((await send(body)).status,status,JSON.stringify(body));
const overview=await readFile('epoch-times/index.html','utf8');assert.ok(overview.includes('Executive brief'));assert.ok(!overview.includes('How this assignment was built'));
const q1=await readFile('epoch-times/q1.html','utf8');assert.equal((q1.match(/class="journey-stage"/g)||[]).length,3);
console.log('All sandbox API and static content tests passed');

const labCases=[
 [{demo:'lab',test:'support',arm:'A',event:'stay'},200],
 [{demo:'lab',test:'playbook',arm:'B',event:'benefit'},200],
 [{demo:'lab',test:'warning',arm:'C',event:'exit'},200],
 [{demo:'lab',test:'shared',arm:'C',event:'invite'},200],
 [{demo:'lab',test:'presentation',arm:'A',event:'offer'},200],
 [{demo:'lab',test:'personalization',arm:'B',event:'help'},200],
 [{demo:'lab',test:'support',arm:'A',event:'readout',counts:[{n:100,s:20},{n:100,s:25},{n:0,s:0}]},200],
 [{demo:'lab',test:'support',arm:'A',event:'readout',counts:[{n:100,s:101},{n:0,s:0},{n:0,s:0}]},422],
 [{demo:'lab',test:'unknown',arm:'A',event:'stay'},422],
 [{demo:'lab',test:'support',arm:'D',event:'stay'},422]
];
for(const [body,status] of labCases)assert.equal((await send(body)).status,status,JSON.stringify(body));
const rates=await (await send(labCases[6][0])).json();assert.deepEqual(rates.rates,[.2,.25,null]);
const source=await readFile('epoch-times/assignment.js','utf8');assert.ok(source.includes('experiment-studio'));assert.ok(source.includes('functional-lab'));console.log('Experiment studio sandbox tests passed');

const {experiments,visit}=await import('../epoch-times/experiment-model.mjs');
let views=0, transitions=0;
for(const [test,t] of Object.entries(experiments)){
 for(const scenario of t.scenarios){
  const actions=['A','B','C'].map(arm=>visit(test,arm,scenario).actions.map(a=>a.id).join(','));
  // Ineligible seat users must not be exposed to a new entitlement; equal B/C is intentional.
  if(!(test==='shared'&&scenario==='ineligible'))assert.equal(new Set(actions).size,3,test+' '+scenario+' needs distinct functional actions');
  for(const arm of ['A','B','C']){
   const queue=[[]],seen=new Set();
   while(queue.length){
    const h=queue.shift(),v=visit(test,arm,scenario,h),key=JSON.stringify([v.title,v.body,v.actions]);
    if(seen.has(key))continue;seen.add(key);views++;
    for(const a of v.actions){const next=visit(test,arm,scenario,[...h,a.id]);assert.ok(next.title);transitions++;if(h.length<15)queue.push([...h,a.id]);}
   }
  }
 }
}
const functional=(test,arm,scenario,history,action)=>send({demo:'functional-lab',test,arm,scenario,history,action});
assert.equal((await functional('support','C','access',[],'diagnose')).status,200);
assert.equal((await functional('support','A','access',[],'diagnose')).status,422);
assert.equal((await functional('shared','C','ineligible',[],'invite')).status,422);
assert.equal((await functional('shared','C','eligible',[],'activate')).status,422);
assert.equal((await functional('shared','C','eligible',['invite'],'activate')).status,200);
assert.equal((await functional('warning','C','price',['summary'],'exit')).status,200);
assert.equal((await functional('presentation','C','price',['need:cost'],'offer:rate')).status,200);
assert.equal((await functional('personalization','B','access',[],'diagnose')).status,422);
console.log('Functional journey coverage:',views,'distinct views;',transitions,'valid transitions');

const stats=(await import('../epoch-times/experiment-statistics.mjs')).compareRenewals;
const example=stats([{n:1000,s:200},{n:1000,s:230},{n:1000,s:250}],.2,.02);
assert.ok(example.sample>6000);assert.ok(example.comparisons[1].lower<.03&&example.comparisons[1].upper>.03);
assert.throws(()=>stats([{n:100,s:101},{n:0,s:0},{n:0,s:0}],.2,.02));
assert.equal((await send({demo:'experiment-statistics',counts:[{n:100,s:20},{n:100,s:25},{n:0,s:0}],baseline:.2,mde:.02})).status,200);
assert.equal(visit('presentation','A','price',['reason:price','offers','cancel']).outcome,'cancel');
assert.equal(visit('presentation','A','price',['reason:price','offers','cancel','reactivate','confirm-reactivate']).outcome,'reactivated');
assert.throws(()=>visit('presentation','A','price',['reactivate']));
assert.equal(visit('playbook','C','health',['benefit:health','article:health']).stage,'article');
console.log('Statistics, complete survey and reactivation checks passed');

for(const [test,t] of Object.entries(experiments)){
 for(const scenario of t.scenarios){
  const queue=[[]],seen=new Set();
  while(queue.length){
   const h=queue.shift(),v=visit(test,'C',scenario,h,'alternate'),key=JSON.stringify([v.title,v.body,v.actions]);if(seen.has(key))continue;seen.add(key);
   for(const a of v.actions){assert.ok(visit(test,'C',scenario,[...h,a.id],'alternate').title);if(h.length<15)queue.push([...h,a.id]);}
  }
 }
}
assert.throws(()=>visit('support','A','access',[],'alternate'));
assert.throws(()=>visit('shared','C','eligible',['invite'],'alternate'));
assert.equal(visit('shared','C','eligible',['seat-info','invite'],'alternate').stage,'invitation');
assert.equal((await send({demo:'functional-lab',test:'shared',arm:'C',scenario:'eligible',history:[],action:'invite',iteration:'alternate'})).status,422);
assert.equal((await send({demo:'functional-lab',test:'shared',arm:'C',scenario:'eligible',history:['seat-info'],action:'invite',iteration:'alternate'})).status,200);
console.log('Alternative functional iterations validated');
