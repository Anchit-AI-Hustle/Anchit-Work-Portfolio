import {test} from 'node:test';
import assert from 'node:assert/strict';
import {handleMyra,MyraTrip} from '../myra/worker.mjs';
const objects=new Map();
const env={MYRA_TRIP:{idFromName:t=>t,get:t=>{if(!objects.has(t)){const m=new Map();const storage={get:async k=>structuredClone(m.get(k)),put:async(k,v)=>m.set(k,structuredClone(v)),setAlarm:async()=>{},deleteAll:async()=>m.clear(),transaction:async fn=>fn(storage)};objects.set(t,new MyraTrip({storage}));}return {fetch:(url,init)=>objects.get(t).fetch(new Request(url,init))};}}};
const post=async a=>{const r=await handleMyra(new Request('https://example.test/api/myra-autopilot',{method:'POST',body:JSON.stringify(a)}),env);assert.match(r.headers.get('content-type'),/application\/json/);return {status:r.status,...await r.json()};};
test('Exact screenshot: Udaipur 5 days 2 travellers INR 35000 relaxed concierge, full recovery lifecycle',async()=>{
const p=await post({action:'plan',destination:'Udaipur',days:5,people:2,budget:35000,mood:'relax',mode:'concierge'});
assert.equal(p.status,200);assert.equal(p.options.length,1);const {token,trip}=p.options[0];assert.equal(trip.destination,'Udaipur');assert.equal(trip.itinerary.length,5);assert.equal(trip.total,17650);assert.ok(trip.total<=35000);
const act=async(action,more={})=>post({token,action,...more});
assert.equal((await act('disrupt',{hours:3})).status,409);
assert.equal((await act('approve')).trip.status,'booked');
assert.equal((await act('disrupt',{hours:3})).trip.pending.type,'recovery');
assert.equal((await act('accept')).trip.delay,0);
assert.equal((await act('adapt',{day:2,mood:'culture'})).status,200);
assert.equal((await act('accept')).trip.itinerary[1].tag,'culture');
assert.equal((await act('expense',{amount:500,label:'Lunch'})).trip.expenses.length,1);
assert.equal((await act('check',{item:'Packing'})).trip.checklist[0],'Packing');
assert.equal((await act('group',{name:'Friend',budget:25000})).trip.group.length,1);
assert.equal((await act('memory',{note:'Loved the lake'})).trip.memories[0],'Loved the lake');
assert.equal((await act('load')).trip.expenses[0].amount,500);
assert.equal((await act('cancel')).trip.status,'cancelled');
assert.equal((await act('approve')).status,409);
assert.equal((await post({token:'a'.repeat(64),action:'load'})).status,401);
});
test('malformed JSON and unavailable binding return JSON rather than HTML',async()=>{const r=await handleMyra(new Request('https://example.test/api/myra-autopilot',{method:'POST',body:'oops'}),env);assert.equal(r.status,400);assert.match(r.headers.get('content-type'),/application\/json/);const m=await handleMyra(new Request('https://example.test/api/myra-autopilot',{method:'POST',body:'{}'}),{});assert.equal(m.status,503);});

test('Care journey: start, gentle day, adventure, finish, reflection and reload',async()=>{
const p=await post({action:'plan',destination:'Goa',days:5,people:2,budget:35000,mood:'adventure',mode:'concierge'});
const {token}=p.options[0];const act=(action,more={})=>post({token,action,...more});
assert.equal((await act('care',{day:1,energy:1,wish:'adventure'})).status,409);
await act('approve');assert.equal((await act('startTrip')).trip.phase,'during');
let care=await act('care',{day:1,energy:1,wish:'adventure',weather:'rain'});assert.equal(care.trip.care.suggested,'Unhurried rest at your accommodation');assert.equal(care.trip.pending.type,'adapt');
assert.equal((await act('finishTrip')).status,409);await act('accept');
care=await act('care',{day:2,energy:5,wish:'adventure',weather:'clear'});assert.equal(care.trip.care.suggested,'Kayaking');assert.ok(care.trip.care.advice.some(x=>x.includes('credentials')));await act('accept');
await act('expense',{amount:500,label:'Lunch'});await act('memory',{note:'Beach sunset'});
assert.equal((await act('finishTrip')).trip.phase,'after');assert.equal((await act('care',{day:3,energy:5,wish:'relax'})).status,409);
const a=await act('aftercare',{rating:5,favourite:'Kayaking',followup:'receipt'});assert.equal(a.trip.aftercare.recordedExpenses,500);assert.equal(a.trip.aftercare.favourite,'Kayaking');assert.equal((await act('load')).trip.aftercare.followup,'receipt');
});

test('Direct Trip Buddy entry, actionable choices, help and after-trip lifecycle',async()=>{
const p=await post({action:'buddyDemo',destination:'Goa'});assert.equal(p.status,200);const {token,trip}=p.options[0];assert.equal(trip.phase,'during');assert.equal(trip.sample,true);
const act=(action,more={})=>post({token,action,...more});
let r=await act('buddy',{message:'I want a spa and rest',day:2,weather:'clear'});assert.equal(r.trip.buddy.category,'relax');assert.ok(r.trip.buddy.options.some(x=>x.title.includes('Spa')));
r=await act('buddyChoose',{index:0});assert.equal(r.trip.pending.type,'adapt');assert.equal((await act('accept')).trip.itinerary[1].title,'Unhurried rest at your accommodation');
r=await act('buddy',{message:'Find an adventure',day:3,weather:'rain'});assert.ok(r.trip.buddy.options.every(x=>x.tag==='relax'));
r=await act('buddy',{message:'Find an adventure',day:3,weather:'clear'});assert.equal(r.trip.buddy.options[0].title,'Kayaking');await act('buddyChoose',{index:0});await act('reject');
r=await act('buddy',{message:'Find food',day:3});assert.ok(r.trip.buddy.options.length);
r=await act('buddy',{message:'Find a cab',day:3});assert.equal(r.trip.buddy.category,'transport');
r=await act('buddy',{message:'medical emergency',day:3});assert.equal(r.trip.buddy.options.length,0);assert.match(r.trip.buddy.explanation,/emergency services/);
await act('buddyIssue',{note:'Hotel room not ready'});assert.equal((await act('load')).trip.issues[0].status,'open');await act('buddyResolve',{id:1});
assert.equal((await act('finishTrip')).trip.phase,'after');assert.equal((await act('aftercare',{rating:4,favourite:'Beach',followup:'none'})).trip.aftercare.rating,4);
});

test('Everyday scenarios: separate service plan, quote differences, budget protection and preserved itinerary',async()=>{
const p=await post({action:'buddyDemo',destination:'Goa'});const {token,trip}=p.options[0];const act=(action,more={})=>post({token,action,...more});
const original=structuredClone(trip.itinerary);
let r=await act('realLife',{problem:'taxi',day:2,quote:800});assert.equal(r.status,200);const cab=r.trip.buddy.options.find(x=>x.title==='Compare local cab (sample)');assert.equal(cab.quoteDifference,350);
await act('buddyChoose',{index:cab.id});r=await act('accept');assert.deepEqual(r.trip.itinerary,original);assert.equal(r.trip.total,trip.total+450);assert.equal(r.trip.servicePlans[0].status,'planned, not booked');
for(const problem of ['hotel','food','bored','tired']){r=await act('realLife',{problem,day:2});assert.equal(r.status,200);assert.ok(r.trip.buddy.steps.length);assert.ok(r.trip.buddy.options.length);}
r=await act('realLife',{problem:'hotel',day:2});await act('buddyChoose',{index:0});r=await act('accept');assert.deepEqual(r.trip.itinerary,original);
assert.equal((await act('realLife',{problem:'taxi',quote:-1})).status,400);
assert.equal((await act('realLife',{problem:'unknown'})).status,400);
assert.equal((await act('load')).trip.servicePlans.length,2);
});

test('Day rescue: never dearer than the quote, one approval, no double charge',async()=>{
const p=await post({action:'buddyDemo',destination:'Goa'});const {token,trip}=p.options[0];const act=(action,more={})=>post({token,action,...more});
const all={day:2,hotel:true,food:true,taxi:true,bored:true,tired:false,limit:1000};
let r=await act('rescueDay',{...all,mealQuote:800,taxiQuote:1000});assert.equal(r.trip.rescue.extra,700);assert.equal(r.trip.rescue.delta,200);assert.equal(r.trip.rescue.replaced.price,500);
await act('reject');r=await act('rescueDay',{...all,mealQuote:100,taxiQuote:300});assert.equal(r.trip.rescue.extra,400);assert.ok(r.trip.rescue.comparable<=r.trip.rescue.originalQuote);
r=await act('accept');assert.equal(r.trip.total,trip.total+400-500);
assert.equal((await act('rescueDay',{...all,mealQuote:800,taxiQuote:1000})).status,409);assert.equal((await act('load')).trip.total,trip.total-100);
});

test('Free text reaches the right help',async()=>{
const p=await post({action:'buddyDemo',destination:'Goa'});const {token}=p.options[0];
const ask=async message=>(await post({token,action:'buddy',message,day:2})).trip.buddy;
for(const [message,category] of [['My room is noisy','hotel'],['the taxi is too expensive','taxi'],['lunch is overpriced','food'],['I am bored','bored'],['it is raining','relax'],['show me something interesting','unknown'],['my flight is delayed','help'],['I feel sick and have a fever','safety'],['my bag was stolen','safety'],['hotel room is unsafe','safety'],['find a restaurant','food'],['I want a quiet evening','relax']])assert.equal((await ask(message)).category,category,message);
});
