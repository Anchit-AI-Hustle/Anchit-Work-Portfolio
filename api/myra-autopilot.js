const crypto = require('node:crypto');
const catalogue=[
{name:'Goa',travel:6500,hotel:2200,food:650,local:450,activities:[['Beach sunset',0,'relax'],['Old Goa heritage walk',500,'culture'],['Kayaking',900,'adventure'],['Spice plantation',650,'nature'],['Live music evening',700,'nightlife']]},
{name:'Udaipur',travel:4500,hotel:1900,food:550,local:350,activities:[['Lake sunset',0,'relax'],['City Palace',450,'culture'],['Boat ride',700,'nature'],['Old city walk',250,'culture'],['Rooftop dinner',650,'nightlife']]},
{name:'Jaipur',travel:2600,hotel:1600,food:500,local:350,activities:[['Amber Fort',300,'culture'],['Heritage market',0,'relax'],['Jhalana safari',1800,'nature'],['Cycling tour',600,'adventure'],['Folk performance',450,'nightlife']]},
{name:'Manali',travel:3500,hotel:1800,food:550,local:550,activities:[['Riverside walk',0,'relax'],['Forest trail',300,'nature'],['Adventure park',1100,'adventure'],['Old Manali cafes',500,'nightlife'],['Temple visit',0,'culture']]}
];
function fail(message,status=400){throw Object.assign(new Error(message),{status});}
function number(v,min,max){if(!Number.isInteger(v)||v<min||v>max)fail('Invalid numeric input');return v;}
function key(){const s=process.env.MYRA_SESSION_SECRET;if(!s||s.length<32)fail('Server session configuration missing',503);return crypto.createHash('sha256').update(s).digest();}
function seal(state){const iv=crypto.randomBytes(12),c=crypto.createCipheriv('aes-256-gcm',key(),iv);const b=Buffer.concat([c.update(JSON.stringify(state)),c.final()]);return Buffer.concat([iv,c.getAuthTag(),b]).toString('base64url');}
function open(token){if(typeof token!=='string'||token.length>30000)fail('Invalid session');try{const b=Buffer.from(token,'base64url'),d=crypto.createDecipheriv('aes-256-gcm',key(),b.subarray(0,12));d.setAuthTag(b.subarray(12,28));const s=JSON.parse(Buffer.concat([d.update(b.subarray(28)),d.final()]));if(Date.now()>s.expires)fail('Session expired');return s;}catch(e){fail('Invalid or expired session',401);}}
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
case 'approve':if(s.status!=='draft')fail('Only a draft can be approved',409);s.status='booked';s.ref='DEMO-'+crypto.randomBytes(4).toString('hex').toUpperCase();event(s,'Sandbox booking approved; no payment or supplier reservation.');break;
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
async function handler(req,res){
res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','application/json');
if(req.method!=='POST')return res.status(405).json({error:'POST required'});
try{const a=typeof req.body==='string'?JSON.parse(req.body):req.body;if(!a||JSON.stringify(a).length>40000)fail('Invalid request');
if(a.action==='plan'){const options=plan(a);return res.status(200).json({options:options.map(p=>({trip:p,token:seal({...p,expires:Date.now()+7*86400000})})),source:'sample inventory'});}
let s=open(a.token);if(a.action!=='load')s=mutate(s,a);return res.status(200).json({trip:s,token:seal(s),source:'sample inventory'});
}catch(e){return res.status(e.status||500).json({error:e.status?e.message:'Unable to complete request'});}
}
module.exports=handler;module.exports.plan=plan;module.exports.mutate=mutate;module.exports.seal=seal;module.exports.open=open;
