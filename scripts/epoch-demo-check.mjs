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

const {experiments,visit,cancellationReasons}=await import('../epoch-times/experiment-model.mjs');
let views=0, transitions=0;
for(const [test,t] of Object.entries(experiments)){
 for(const scenario of t.scenarios){
  for(const arm of ['A','B','C']){
   const queue=[[]],seen=new Set();
   while(queue.length){
    const h=queue.shift(),v=visit(test,arm,scenario,h),key=JSON.stringify([v.title,v.body,v.actions,v.reason]);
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
assert.equal((await functional('shared','C','eligible',['reason:price','invite','prepare-invite'],'activate')).status,200);
assert.equal((await functional('warning','C','price',['reason:price','offers','summary'],'exit')).status,200);
assert.equal((await functional('presentation','C','price',['reason:price','offers','need:cost'],'offer:rate')).status,200);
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
assert.equal(visit('playbook','C','health',['reason:time','offers','benefit:health','article:health']).stage,'article');
console.log('Statistics, complete survey and reactivation checks passed');

for(const [test,t] of Object.entries(experiments)){
 for(const scenario of t.scenarios){
  const queue=[[]],seen=new Set();
  while(queue.length){
   const h=queue.shift(),v=visit(test,'C',scenario,h,'alternate'),key=JSON.stringify([v.title,v.body,v.actions,v.reason]);if(seen.has(key))continue;seen.add(key);
   for(const a of v.actions){assert.ok(visit(test,'C',scenario,[...h,a.id],'alternate').title);if(h.length<15)queue.push([...h,a.id]);}
  }
 }
}
assert.throws(()=>visit('support','A','access',[],'alternate'));
assert.throws(()=>visit('shared','C','eligible',['reason:price','invite'],'alternate'));
assert.equal(visit('shared','C','eligible',['reason:price','seat-info','invite','prepare-invite'],'alternate').stage,'invitation');
assert.equal((await send({demo:'functional-lab',test:'shared',arm:'C',scenario:'eligible',history:[],action:'invite',iteration:'alternate'})).status,422);
assert.equal((await send({demo:'functional-lab',test:'shared',arm:'C',scenario:'eligible',history:['reason:price','seat-info'],action:'invite',iteration:'alternate'})).status,200);
console.log('Alternative functional iterations validated');

let reasonChecks=0;
for(const [test,t] of Object.entries(experiments))for(const scenario of t.scenarios)for(const arm of ['A','B','C'])for(const iteration of arm==='C'?['standard','alternate']:['standard']){
 const prefix=[];
 const survey=visit(test,arm,scenario,prefix,iteration);
 assert.equal(survey.survey,true,test+' '+arm+' survey');
 assert.deepEqual(survey.actions.filter(a=>a.id.startsWith('reason:')).map(a=>a.id),Object.keys(cancellationReasons).map(k=>'reason:'+k));
 for(const reason of [...Object.keys(cancellationReasons),'skip']){
  const history=[...prefix,reason==='skip'?'skip-reason':'reason:'+reason];
  let view=visit(test,arm,scenario,history,iteration);
  assert.equal(view.reason,reason);
  if(view.stage==='reason'){history.push('offers');view=visit(test,arm,scenario,history,iteration)}
  assert.equal(view.reason,reason);
  const eligible=test==='presentation'?arm!=='A'&&['price','time'].includes(reason):test==='support'||test==='personalization'||test==='shared'?false:test==='playbook'?arm==='B':true;
  assert.equal(view.stage,eligible?'start':'offers',test+' '+arm+' '+reason+' relevant intervention');
  if(!view.actions.some(a=>a.id==='cancel')){assert.ok(view.actions.some(a=>a.id==='offers'));history.push('offers');view=visit(test,arm,scenario,history,iteration)}
  const outcome=visit(test,arm,scenario,[...history,'cancel'],iteration);
  assert.equal(outcome.outcome,'cancel');assert.equal(outcome.reason,reason);
  if(test==='shared'&&scenario==='ineligible')assert.ok(!view.actions.some(a=>a.id==='invite'));
  reasonChecks++;
 }
}
assert.equal(visit('presentation','B','price',['reason:coverage']).feedback,true);
assert.equal(visit('presentation','A','price',['reason:other']).feedback,true);
assert.equal(visit('presentation','C','price',['reason:price','survey','reason:time']).reason,'time');
assert.equal(visit('support','A','access',['reason:access','help']).title,'Searchable Help Center');
assert.equal((await functional('personalization','C','access',['reason:price','offers'],'diagnose')).status,422);
assert.equal((await functional('shared','C','eligible',['reason:access','offers'],'invite')).status,422);
console.log('Complete optional reason survey and relevant routing:',reasonChecks,'reason/context/variant paths');

// V4 reviewer placement checks: exactly the same prompt, different placement, no forced interaction.
const has=(v,id)=>v.actions.some(a=>a.id===id);
for(const arm of ['A','B','C']){
 const support=visit('support',arm,'access');assert.equal(support.survey,true);assert.equal(has(support,'chat'),arm!=='A');assert.equal(has(support,'skip-reason'),true);
 for(const test of ['personalization','shared']){
  const scenario=test==='shared'?'eligible':'time',item=test==='shared'?'invite':'benefit:briefing';
  const start=visit(test,arm,scenario);assert.equal(has(start,item),arm==='B');
  const relevant=visit(test,arm,scenario,['reason:time']);assert.equal(has(relevant,item),arm!=='A');
  const skip=visit(test,arm,scenario,['skip-reason']);assert.equal(skip.stage,'offers');assert.equal(has(skip,item),false);assert.equal(visit(test,arm,scenario,['skip-reason','cancel']).outcome,'cancel');
 }
}
assert.equal(visit('personalization','C','time',['reason:coverage']).prompt.title,visit('personalization','B','time').prompt.title);
assert.equal(visit('shared','C','eligible',['reason:price']).prompt.title,visit('shared','B','eligible').prompt.title);
assert.equal(visit('shared','B','ineligible').prompt,null);
assert.equal(visit('shared','C','ineligible',['reason:price']).prompt,null);
assert.equal(visit('shared','B','eligible',['invite']).inviteForm,true);
assert.equal(visit('shared','B','eligible',['invite','prepare-invite','activate']).stage,'activated');
assert.equal(visit('personalization','B','time',['benefit:briefing','article:briefing']).stage,'article');
console.log('V4 optional inline prompts, eligibility, cancellation and independent activation passed');
