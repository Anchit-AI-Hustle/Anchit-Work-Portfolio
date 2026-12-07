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
