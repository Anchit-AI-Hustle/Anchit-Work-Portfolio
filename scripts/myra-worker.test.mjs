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
