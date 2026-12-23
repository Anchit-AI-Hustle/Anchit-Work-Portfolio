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
const p={destination:c.name,days,people,budget,mood,mode:['copilot','concierge','autopilot'].includes(input.mode)?input.mode:'concierge',itinerary,cost,status:'draft',phase:'before',currentDay:0,care:null,aftercare:null,delay:0,pending:null,expenses:[],checklist:[],group:[],memories:[],log:[]};
p.total=sum(p);return p;}).filter(p=>p.total<=budget).sort((a,b)=>a.total-b.total);
if(!options.length)fail('No sample inventory fits this budget. Increase budget, shorten the trip or choose another destination.',422);return options;
}
function event(s,message){s.log.unshift({message,at:new Date().toISOString()});s.log=s.log.slice(0,15);}
function mutate(s,a){
const booked=s.status==='booked'; if(s.phase==='after'&&['approve','adapt','disrupt','accept','reject','cancel','startTrip','care'].includes(a.action))fail('This trip is completed',409); const c=catalogue.find(x=>x.name===s.destination);
switch(a.action){




case 'rescueDay':{
if(s.phase!=='during'||s.pending)fail('Start your trip and resolve any outstanding proposal first',409);
if(s.destination!=='Goa')fail('The day-rescue showcase is a Goa sample',422);
if(s.rescue&&s.rescue.state==='approved')fail('You already approved a recovery plan for this trip. Open a fresh sample to try another.',409);
const day=number(a.day||2,1,s.days),hotel=Boolean(a.hotel),food=Boolean(a.food),taxi=Boolean(a.taxi),bored=Boolean(a.bored),tired=Boolean(a.tired);
if(!hotel&&!food&&!taxi&&!bored&&!tired)fail('Select at least one problem');
const mealQuote=number(a.mealQuote??800,0,100000),taxiQuote=number(a.taxiQuote??1000,0,100000),limit=number(a.limit??1000,0,100000);
const prior=s.itinerary[day-1],cap=Math.min(s.budget,...s.group.map(g=>g.budget));
const alternative=(name,cost,task)=>({name,cost,task,status:'awaiting traveller / supplier confirmation'});
const services=[];
if(hotel)services.push(alternative('Ask for a quieter room or repair',0,'Request room change at reception; confirm before unpacking. If declined, compare a replacement and refund terms.'));
if(food)services.push(mealQuote<=250?alternative('Keep the meal you were quoted',mealQuote,'Your quote is no dearer than the sample alternative. Confirm the full bill before ordering.'):alternative('Local set meal',250,'Check menu, hygiene, dietary fit and total price before ordering.'));
if(taxi)services.push(taxiQuote<=450?alternative('Keep the taxi you were quoted',taxiQuote,'Your quote is no dearer than the sample alternative. Agree the total fare before you leave.'):alternative('Compare a pre-agreed local cab fare',450,'Confirm pickup, route, total fare and operator before booking.'));
const activity=bored||tired?(tired?['Rest and a slow evening',0,'relax']:['Beach sunset',0,'relax']):null;
const extra=services.reduce((n,x)=>n+x.cost,0),activityDelta=activity?activity[1]-prior.price:0,delta=extra+activityDelta;
if(extra>limit||s.total+delta>cap)fail('The sample plan exceeds your extra-spend limit or trip budget. Reduce selected services or adjust your limit.',422);
const originalQuote=(food?mealQuote:0)+(taxi?taxiQuote:0),comparable=extra;
s.currentDay=day;s.rescue={day,services,activity,replaced:activity?{title:prior.title,price:prior.price}:null,extra,delta,originalQuote,comparable,comparison:originalQuote-comparable,limit,state:'proposed',summary:'A calmer day, one approval. Sample options only; no supplier has confirmed anything.'};
s.pending={type:'dayRescue',day,delta,next:['Rescue today',extra,'care'],services,activity};event(s,'Proposed combined vacation rescue');break;}
case 'rescueConfirm':{
if(s.phase!=='during'||!s.rescue||s.rescue.state!=='approved')fail('Approve the rescue plan first',409);
const index=number(a.index,0,s.rescue.services.length-1);const service=s.rescue.services[index];if(service.status==='traveller confirmed')fail('Already confirmed',409);
service.status='traveller confirmed';event(s,'Traveller confirmed: '+service.name);break;}
case 'realLife':{
if(s.phase!=='during')fail('Open Trip Buddy first',409);
const problem=a.problem;if(!['hotel','food','taxi','bored','tired'].includes(problem))fail('Choose a travel problem');
const quote=a.quote===undefined?null:number(a.quote,0,100000);
const day=number(a.day||s.currentDay||1,1,s.days);
const prev=s.itinerary[day-1],cap=Math.min(s.budget,...s.group.map(g=>g.budget)),available=cap-s.total+prev.price;
const scenarios={
hotel:{summary:'Your stay should be comfortable. First try to fix the room; if that fails, compare an alternative.',steps:['If you feel unsafe, move to a safe place and contact local help.','Document the issue without sharing sensitive information.','Ask the hotel for a room change or repair; check cancellation/refund terms before moving.'],choices:[['Request room change or repair',0,'hotel'],['Compare alternative accommodation (sample extra cost)',1800,'hotel']]},
food:{summary:'Find a better meal without overspending.',steps:['Check menu and full bill before ordering.','Confirm dietary needs and recent reviews with the venue.'],choices:[['Local set meal (sample)',250,'food'],['Casual restaurant meal (sample)',450,'food'],['Return to included hotel meal if available',0,'food']]},
taxi:{summary:'Compare transport by total fare, comfort and travel time, not just the first quote.',steps:['Confirm pickup and destination, total fare, tolls and luggage fees.','Use verified operators; avoid unsafe or unlicensed transport.'],choices:[['Compare shared transport (sample)',150,'transport'],['Compare local cab (sample)',450,'transport'],['Ask accommodation for a written transfer quote',0,'transport']]},
bored:{summary:'Make the next few hours count without committing to an expensive tour.',steps:['Confirm opening hours, local conditions and travel time.','Choose an experience you actually enjoy, or take a break.'],choices:[...c.activities.filter(x=>x[1]<=1000),['Unhurried local walk (sample)',0,'relax']]},
tired:{summary:'You do not have to follow a packed itinerary.',steps:['Leave time to rest, eat and hydrate.','If you have concerning symptoms, seek qualified medical help.'],choices:[['Unhurried rest at your accommodation',0,'relax'],['Quiet café break (sample)',350,'relax']]}
};
const x=scenarios[problem];const isService=['hotel','food','taxi'].includes(problem);const options=x.choices.filter(y=>y[1]<=(isService?cap-s.total:available)).slice(0,5).map((y,i)=>({id:i,title:y[0],price:y[1],tag:y[2],quoteDifference:quote!==null&&['food','taxi'].includes(problem)&&y[1]>0?quote-y[1]:null}));
s.currentDay=day;s.buddy={message:problem,category:problem,day,weather:'clear',explanation:x.summary,options,steps:x.steps,quote,scenario:true,isService};
event(s,'Trip Buddy scenario: '+problem);break;}
case 'buddy':{
if(s.phase!=='during')fail('Start your trip first',409);
const message=String(a.message||'').trim().slice(0,240);
if(!message)fail('Tell Myra what you need');
const q=message.toLowerCase();
const urgent=/\b(emergency|injur\w*|unsafe|chest pain|trouble breathing|can'?t breathe|medical|doctor|hospital|ambulance|police|assault\w*|harass\w*|robbed|stolen|theft|fever|vomit\w*|bleeding|accident|poisoning|sick)\b/.test(q);
const dear=/\b(expensive|overpriced|overcharg\w*|costly|pricey|too much|rip[- ]?off|scam\w*)\b/.test(q);
const problem=urgent?null:/\b(room|hotel|ac|bed|bathroom)\b/.test(q)&&/\b(dirty|unclean|noisy|noise|smell\w*|broken|uncomfortable|bad|awful|terrible|unhygienic|not working|change)\b/.test(q)?'hotel':dear&&/\b(cab|taxi|auto|ride|driver)\b/.test(q)?'taxi':dear&&/\b(food|meal|restaurant|lunch|dinner|breakfast|menu)\b/.test(q)?'food':/\b(bored|boring|nothing to do)\b/.test(q)?'bored':null;
if(problem)return mutate(s,{action:'realLife',problem,day:a.day});
const day=number(a.day||s.currentDay||1,1,s.days);
const weather=['clear','rain','heat'].includes(a.weather)?a.weather:'clear';
const category=urgent?'safety':/\b(lost|refund|complain\w*|hotel problem|stranded|delay\w*|missed|cancel\w*)\b/.test(q)?'help':/\b(cabs?|taxis?|transport|rides?|pickup)\b/.test(q)?'transport':/\b(food|eat|hungry|restaurants?|dinner|lunch|breakfast|cafes?|café)\b/.test(q)?'food':/\b(tired|exhaust\w*|spa|rest|resting|relax\w*|peace\w*|quiet|calm|slow|sleep\w*|rain\w*)\b/.test(q)?'relax':/\b(adventur\w*|kayak\w*|trek\w*|cycling|thrill\w*)\b/.test(q)?'adventure':/\b(nature|scenic|forests?|lakes?|wildlife)\b/.test(q)?'nature':/\b(nightlife|music|party)\b/.test(q)?'nightlife':/\b(cultur\w*|museums?|heritage|explor\w*|sightsee\w*|temples?|markets?|shopping)\b/.test(q)?'culture':'unknown';
const prev=s.itinerary[day-1];const cap=Math.min(s.budget,...s.group.map(g=>g.budget));const remaining=cap-s.total+prev.price;
const entries={
food:[['Leisurely breakfast at your accommodation',0,'food'],['Local cuisine lunch stop',500,'food'],['Scenic dinner experience',800,'food']],
transport:[['Rest at accommodation; arrange transport when ready',0,'transport'],['Local cab transfer (sample)',450,'transport']],
relax:[['Unhurried rest at your accommodation',0,'relax'],['Quiet café break',350,'relax'],['Spa relaxation session (sample)',1500,'relax']],
};
const activity=c.activities.filter(x=>x[2]===category);
let candidates=category==='relax'?[...entries.relax,...activity]:(entries[category]||activity);
let explanation='Here are sample experiences that fit your remaining trip budget. Pick one to propose a change.';
if(weather!=='clear'&&['adventure','nature','culture'].includes(category)){candidates=entries.relax;explanation='Conditions are set to '+weather+'. A gentler indoor plan is suggested; verify local conditions before going out.';}
if(category==='safety'){candidates=[];explanation='If you are in immediate danger or have urgent symptoms, contact local emergency services or seek qualified help now. Myra cannot monitor your safety or contact emergency responders.';}
if(category==='help'){candidates=[];explanation='I can record a travel issue for you. Contact the relevant supplier or official support channel; this prototype does not submit requests.';}
if(category==='unknown'){candidates=[];explanation='I can help with food, relaxation, adventure, sightseeing, nature, transport and travel issues. Try "my room is noisy", "the taxi is too expensive" or "find me an adventure".';}
const options=candidates.filter(x=>x[1]<=remaining).slice(0,5).map((x,i)=>({id:i,title:x[0],price:x[1],tag:x[2]}));
s.currentDay=day;s.buddy={message,category,day,weather,explanation,options};
event(s,'Trip Buddy request: '+category);break;}
case 'buddyChoose':{
if(s.phase!=='during'||!s.buddy)fail('Ask Trip Buddy first',409);if(s.pending)fail('Resolve the current proposal first',409);
const i=number(a.index,0,s.buddy.options.length-1);const item=s.buddy.options[i];const day=s.buddy.day;const service=s.buddy.isService===true;const delta=service?item.price:item.price-s.itinerary[day-1].price;
if(sum(s)+delta>Math.min(s.budget,...s.group.map(g=>g.budget)))fail('Change exceeds the group budget',422);
s.pending={type:service?'careService':'adapt',day,next:[item.title,item.price,item.tag],delta};event(s,'Trip Buddy change proposed');break;}
case 'buddyIssue':{
if(s.phase!=='during')fail('Start your trip first',409);
const note=String(a.note||'').trim().slice(0,160);if(!note)fail('Describe the issue');
s.issues=s.issues||[];if(s.issues.length>=12)fail('Issue limit reached');
s.issues.push({id:s.issues.length+1,note,status:'open',at:new Date().toISOString()});event(s,'Travel issue recorded; not submitted to a supplier.');break;}
case 'buddyResolve':{
if(!['during','after'].includes(s.phase))fail('No active trip',409);const issue=(s.issues||[]).find(x=>x.id===a.id);if(!issue)fail('Issue not found',404);issue.status='resolved';event(s,'Traveller marked issue resolved.');break;}
case 'startTrip':if(!booked||s.phase==='during'||s.phase==='after')fail('Approve a trip before starting it',409);s.phase='during';s.currentDay=1;event(s,'Your trip has started.');break;
case 'care':{
if(s.phase!=='during')fail('Start your trip first',409);
if(s.pending)fail('Resolve the current proposal first',409);
const day=number(a.day,1,s.days),energy=number(a.energy,1,5),weather=['clear','rain','heat'].includes(a.weather)?a.weather:'clear';
const wish=['relax','culture','adventure','nature','nightlife'].includes(a.wish)?a.wish:'relax';
const gentle=energy<=2||weather==='heat'||weather==='rain';
const tag=gentle?'relax':wish;
const alternatives=c.activities.filter(x=>x[2]===tag);
const prev=s.itinerary[day-1];
const rest=['Unhurried rest at your accommodation',0,'relax'];
const candidates=(gentle?[rest,...alternatives]:alternatives).filter(x=>sum(s)-prev.price+x[1]<=Math.min(s.budget,...s.group.map(g=>g.budget)));
const next=candidates[0]||rest;
s.currentDay=day;
s.care={day,energy,weather,wish,advice:gentle?['Keep the schedule flexible and allow a rest break.','Consider water, meals and comfortable transport.','Check local conditions before going out.']:['Leave buffer time for meals and transfers.','Confirm opening hours and availability before leaving.'],options:candidates.slice(0,3).map(x=>({title:x[0],price:x[1],tag:x[2]})),suggested:next[0],delta:next[1]-prev.price};
if(tag==='adventure')s.care.advice.push('Verify operator credentials, equipment, weather and your comfort with the activity before booking.');
if(sum(s)+s.care.delta<=Math.min(s.budget,...s.group.map(g=>g.budget))){s.pending={type:'adapt',day,next,delta:s.care.delta};}
event(s,'Care check-in: a '+(gentle?'gentler':wish)+' day suggested.');break;}
case 'finishTrip':if(s.phase!=='during'||s.pending)fail('Start your trip and resolve outstanding proposals first',409);s.phase='after';s.completedAt=new Date().toISOString();event(s,'Trip completed; post-trip care is available.');break;
case 'aftercare':{
if(s.phase!=='after')fail('Complete your trip first',409);
const rating=number(a.rating,1,5);const favourite=String(a.favourite||'').trim().slice(0,160);const followup=['none','receipt','refund','lost-item','feedback'].includes(a.followup)?a.followup:'none';
s.aftercare={rating,favourite,followup,recordedExpenses:s.expenses.reduce((n,e)=>n+e.amount,0),plannedPerPerson:s.total,memories:s.memories.length,completedAt:s.completedAt};
event(s,'Post-trip reflection saved; '+(followup==='none'?'no follow-up requested':followup+' follow-up noted (not submitted to supplier)')+'.');break;}
case 'approve':if(s.status!=='draft')fail('Only a draft can be approved',409);s.status='booked';s.ref='DEMO-'+crypto.randomUUID().slice(0,8).toUpperCase();event(s,'Sandbox booking approved; no payment or supplier reservation.');break;
case 'adapt':{if(s.pending)fail('Resolve the current proposal first',409);const day=number(a.day,1,s.days);const tag=['relax','culture','adventure','nature','nightlife'].includes(a.mood)?a.mood:'relax';const next=c.activities.find(x=>x[2]===tag)||c.activities[0];const prev=s.itinerary[day-1];const delta=next[1]-prev.price;if(sum(s)+delta>Math.min(s.budget,...s.group.map(g=>g.budget)))fail('Change exceeds your budget',422);s.pending={type:'adapt',day,next,delta};event(s,'Itinerary change proposed for day '+day);break;}
case 'disrupt':if(!booked)fail('Approve sandbox booking first',409);if(s.pending)fail('Resolve the current proposal first',409);s.delay=number(a.hours,1,12);s.pending={type:'recovery',delta:0,hours:s.delay};event(s,'Simulated delay detected; late check-in, pickup shift and activity reschedule proposed.');break;
case 'accept':if(!s.pending)fail('No pending action',409);if(s.pending.type==='dayRescue'){const p=s.pending;if(s.total+p.delta>Math.min(s.budget,...s.group.map(g=>g.budget)))fail('Plan exceeds current group budget',422);s.servicePlans=s.servicePlans||[];if(s.servicePlans.length+p.services.length>30)fail('Service plan limit reached');for(const x of p.services)s.servicePlans.push({day:p.day,title:x.name,estimatedCost:x.cost,status:'planned, not booked'});s.cost.careServices=(s.cost.careServices||0)+p.services.reduce((n,x)=>n+x.cost,0);if(p.activity){const prev=s.itinerary[p.day-1];s.itinerary[p.day-1]={...prev,title:p.activity[0],price:p.activity[1],tag:p.activity[2]};s.cost.experiences+=p.activity[1]-prev.price;}s.rescue.state='approved';}else if(s.pending.type==='careService'){const {day,next,delta}=s.pending;s.servicePlans=s.servicePlans||[];if(s.servicePlans.length>=30)fail('Service plan limit reached');s.servicePlans.push({day,title:next[0],estimatedCost:delta,status:'planned, not booked'});s.cost.careServices=(s.cost.careServices||0)+delta;}else if(s.pending.type==='adapt'){const {day,next,delta}=s.pending;s.itinerary[day-1]={...s.itinerary[day-1],title:next[0],price:next[1],tag:next[2]};s.cost.experiences+=delta;}else{s.itinerary[0].time='18:00';s.delay=0;}event(s,'Proposal accepted in sandbox.');s.pending=null;break;
case 'reject':if(!s.pending)fail('No pending action',409);if(s.pending.type==='dayRescue'&&s.rescue)s.rescue.state='declined';s.pending=null;event(s,'Proposal declined.');break;
case 'expense':{const amount=number(a.amount,1,300000);if(s.expenses.length>=30)fail('Expense limit reached');s.expenses.push({label:String(a.label||'Other').slice(0,60),amount});event(s,'Expense recorded.');break;}
case 'check':{const k=String(a.item);if(!['ID documents','Packing','Flight check-in','Hotel confirmation','Emergency contacts'].includes(k))fail('Unknown checklist item');s.checklist=s.checklist.includes(k)?s.checklist.filter(x=>x!==k):[...s.checklist,k];break;}
case 'group':{if(s.group.length>=7)fail('Group limit reached');const budget=number(a.budget,5000,300000);s.group.push({name:String(a.name||'Guest').slice(0,40),budget});event(s,'Group preference added; shared budget '+Math.min(s.budget,...s.group.map(x=>x.budget)));break;}
case 'memory':if(s.memories.length>=10)fail('Memory limit reached');s.memories.push(String(a.note||'').slice(0,200));break;
case 'cancel':if(!booked)fail('No active booking',409);s.status='cancelled';s.phase='cancelled';s.pending=null;event(s,'Sandbox cancellation recorded; no real refund or payment.');break;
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
 if(a.action==='plan'||a.action==='buddyDemo'){
 const options=a.action==='buddyDemo'?[plan({destination:a.destination||'Goa',days:5,people:2,budget:35000,mood:'relax',mode:'concierge'})[0]]:plan(a);if(a.action==='buddyDemo'){const demo=options[0];mutate(demo,{action:'approve'});mutate(demo,{action:'startTrip'});demo.sample=true;}const result=await Promise.all(options.map(async trip=>{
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
 await this.ctx.storage.put('trip',{...a,expires:Date.now()+30*86400000});
 await this.ctx.storage.setAlarm(Date.now()+30*86400000);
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
