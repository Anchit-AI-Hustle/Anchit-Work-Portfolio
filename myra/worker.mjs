const catalogue=[
{name:'Goa',travel:6500,hotel:2200,food:650,local:450,activities:[['Beach sunset',0,'relax'],['Old Goa heritage walk',500,'culture'],['Kayaking',900,'adventure'],['Spice plantation',650,'nature'],['Live music evening',700,'nightlife']]},
{name:'Udaipur',travel:4500,hotel:1900,food:550,local:350,activities:[['Lake sunset',0,'relax'],['City Palace',450,'culture'],['Boat ride',700,'nature'],['Old city walk',250,'culture'],['Rooftop dinner',650,'nightlife']]},
{name:'Jaipur',travel:2600,hotel:1600,food:500,local:350,activities:[['Amber Fort',300,'culture'],['Heritage market',0,'relax'],['Jhalana safari',1800,'nature'],['Cycling tour',600,'adventure'],['Folk performance',450,'nightlife']]},
{name:'Manali',travel:3500,hotel:1800,food:550,local:550,activities:[['Riverside walk',0,'relax'],['Forest trail',300,'nature'],['Adventure park',1100,'adventure'],['Old Manali cafes',500,'nightlife'],['Temple visit',0,'culture']]}
];
function fail(message,status=400){throw Object.assign(new Error(message),{status});}
function number(v,min,max){if(!Number.isInteger(v)||v<min||v>max)fail('Invalid numeric input');return v;}
const sum=p=>Object.values(p.cost).reduce((a,b)=>a+b,0);
function plan(input){
const days=number(input.days,2,10),people=number(input.people,1,8),budget=number(input.budget,5000,300000);
const mood=['relax','culture','adventure','nature','nightlife'].includes(input.mood)?input.mood:'relax';
const options=catalogue.filter(c=>input.destination==='Any'||c.name===input.destination).map(c=>{
const acts=[...c.activities].sort((a,b)=>Number(b[2]===mood)-Number(a[2]===mood));
const itinerary=Array.from({length:days},(_,i)=>{const a=acts[i%acts.length];return {day:i+1,title:a[0],price:a[1],tag:a[2],time:i===0?'16:00':i===days-1?'09:00':'10:00'}});
const cost={travel:c.travel,stay:Math.ceil(c.hotel*(days-1)/Math.min(people,2)),food:c.food*days,local:c.local*days,experiences:itinerary.reduce((a,b)=>a+b.price,0),reserve:Math.ceil(budget*.08)};
const p={destination:c.name,days,people,budget,mood,mode:['copilot','concierge','autopilot'].includes(input.mode)?input.mode:'concierge',itinerary,cost,status:'draft',delay:0,pending:null,expenses:[],checklist:[],group:[],memories:[],log:[]};
p.total=sum(p);return p;}).filter(p=>p.total<=budget).sort((a,b)=>a.total-b.total);
if(!options.length)fail('No sample inventory fits this budget. Increase budget, shorten the trip or choose another destination.',422);return options;
}
function event(s,message){s.log.unshift({message,at:new Date().toISOString()});s.log=s.log.slice(0,15);}
function mutate(s,a){
const booked=s.status==='booked'; const c=catalogue.find(x=>x.name===s.destination);
switch(a.action){
case 'approve':if(s.status!=='draft')fail('Only a draft can be approved',409);s.status='booked';s.ref='DEMO-'+crypto.randomUUID().slice(0,8).toUpperCase();event(s,'Sandbox booking approved; no payment or supplier reservation.');break;
case 'adapt':{if(s.pending)fail('Resolve the current proposal first',409);const day=number(a.day,1,s.days);const tag=['relax','culture','adventure','nature','nightlife'].includes(a.mood)?a.mood:'relax';const next=c.activities.find(x=>x[2]===tag)||c.activities[0];const prev=s.itinerary[day-1];const delta=next[1]-prev.price;if(sum(s)+delta>s.budget)fail('Change exceeds your budget',422);s.pending={type:'adapt',day,next,delta};event(s,'Itinerary change proposed for day '+day);break;}
case 'disrupt':if(!booked)fail('Approve sandbox booking first',409);if(s.pending)fail('Resolve the current proposal first',409);s.delay=number(a.hours,1,12);s.pending={type:'recovery',delta:0,hours:s.delay};event(s,'Simulated delay detected; late check-in, pickup shift and activity reschedule proposed.');break;
case 'accept':if(!s.pending)fail('No pending action',409);if(s.pending.type==='adapt'){const {day,next,delta}=s.pending;s.itinerary[day-1]={...s.itinerary[day-1],title:next[0],price:next[1],tag:next[2]};s.cost.experiences+=delta;}else{s.itinerary[0].time='18:00';s.delay=0;}event(s,'Proposal accepted in sandbox.');s.pending=null;break;
case 'reject':if(!s.pending)fail('No pending action',409);s.pending=null;event(s,'Proposal declined.');break;
case 'expense':{const amount=number(a.amount,1,300000);if(s.expenses.length>=30)fail('Expense limit reached');s.expenses.push({label:String(a.label||'Other').slice(0,60),amount});event(s,'Expense recorded.');break;}
case 'check':{const k=String(a.item);if(!['ID documents','Packing','Flight check-in','Hotel confirmation','Emergency contacts'].includes(k))fail('Unknown checklist item');s.checklist=s.checklist.includes(k)?s.checklist.filter(x=>x!==k):[...s.checklist,k];break;}
case 'group':{if(s.group.length>=7)fail('Group limit reached');const budget=number(a.budget,5000,300000);s.group.push({name:String(a.name||'Guest').slice(0,40),budget});event(s,'Group preference added; shared budget '+Math.min(s.budget,...s.group.map(x=>x.budget)));break;}
case 'memory':if(s.memories.length>=10)fail('Memory limit reached');s.memories.push(String(a.note||'').slice(0,200));break;
case 'cancel':if(!booked)fail('No active booking',409);s.status='cancelled';s.pending=null;event(s,'Sandbox cancellation recorded; no real refund or payment.');break;
default:fail('Unsupported action');
} s.total=sum(s);return s;}

const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});
const error=e=>json({error:e.status?e.message:'Unable to complete trip request'},e.status||500);
async function parse(request){const body=await request.text();if(body.length>40000)fail('Request too large',413);let a;try{a=JSON.parse(body)}catch{fail('Invalid JSON request')}if(!a||typeof a!=='object'||Array.isArray(a))fail('Invalid request');return a;}
const tokenValid=t=>typeof t==='string'&&/^[a-f0-9]{64}$/.test(t);
const newToken=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');
export async function handleMyra(request,env){
 if(request.method!=='POST')return json({error:'POST required'},405);
 try{
 const a=await parse(request);
 if(!env.MYRA_TRIP)fail('Trip storage unavailable',503);
 const stub=t=>env.MYRA_TRIP.get(env.MYRA_TRIP.idFromName(t));
 if(a.action==='plan'){
 const options=plan(a);const result=await Promise.all(options.map(async trip=>{
 const token=newToken();const response=await stub(token).fetch('https://myra.internal/init',{method:'POST',body:JSON.stringify(trip)});
 if(!response.ok)fail('Trip storage unavailable',503);
 return {trip,token};
 }));return json({options:result,source:'sample inventory'});
 }
 if(!tokenValid(a.token))fail('Saved session expired or incompatible. Create a new trip.',401);
 return await stub(a.token).fetch('https://myra.internal/action',{method:'POST',body:JSON.stringify(a)});
 }catch(e){return error(e);}
}
export class MyraTrip{
 constructor(ctx){this.ctx=ctx;}
 async fetch(request){
 try{
 const a=await parse(request);
 if(new URL(request.url).pathname==='/init'){
 if(await this.ctx.storage.get('trip'))fail('Session already exists',409);
 await this.ctx.storage.put('trip',{...a,expires:Date.now()+7*86400000});
 await this.ctx.storage.setAlarm(Date.now()+7*86400000);
 return json({ok:true});
 }
 const trip=await this.ctx.storage.transaction(async txn=>{
 const s=await txn.get('trip');
 if(!s||Date.now()>s.expires)fail('Session expired. Create a new trip.',401);
 if(a.action!=='load'){mutate(s,a);await txn.put('trip',s);}
 return s;
 });
 return json({trip,token:a.token,source:'sample inventory'});
 }catch(e){return error(e);}
 }
 async alarm(){await this.ctx.storage.deleteAll();}
}
export {plan,mutate};
