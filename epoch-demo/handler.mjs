import { compareRenewals } from '../epoch-times/experiment-statistics.mjs';
import { visit } from '../epoch-times/experiment-model.mjs';
// Independent interview sandbox. No real customer data, billing, emails or live support.
const actions={
 flow:new Set(['next','surveyback','back','offerback','help','phone','management','accept','cancel','reactivate','keep','news','restart','offer:free','offer:rate','offer:annual','offer:pause','topic:access','topic:billing','topic:app','topic:benefits']),
 support:new Set(['start','chat','help','topic:access','topic:billing','topic:app','topic:benefits','stay','cancel','confirm-cancel']),
 play:new Set(['control','variant','stay','continue','again','confirm-cancel','offer:free','offer:rate','offer:annual','offer:pause','accept-offer','offers-back']),
 warning:new Set(['control','variant','stay','continue','return','again','confirm-cancel','offer:free','offer:rate','offer:annual','offer:pause','accept-offer','offers-back']),
 ai:new Set(['simple','ai','question','pref:briefing','pref:topics','pref:access','pref:skip','close-preview','open','benefit','cancel']),
 seat:new Set(['invite','activate','cancel'])
};
const offers={free:'Two free months',rate:'$1/week for eight more weeks',annual:'$60 first year, then $99 annually',pause:'Pause'};
const reply=(status,body)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});
export async function handleEpochDemo(request){
 if(request.method==='GET')return reply(200,{service:'epoch-times-demo',version:6,mode:'sandbox'});
 if(request.method!=='POST')return reply(405,{error:'POST required'});
 let data;try{const raw=await request.text();if(raw.length>4000)return reply(413,{error:'Request too large'});data=JSON.parse(raw)}catch{return reply(400,{error:'Invalid JSON'})}
 if(!data||typeof data!=='object')return reply(400,{error:'Invalid payload'});
 const {demo,action,step,reason,offer,agreed,duration,eligible,profile,mode}=data;
 if(demo==='functional-lab'){
   const {test,arm,scenario,history,action,iteration='standard'}=data;
   try{
     if(!Array.isArray(history)||typeof action!=='string')throw Error('Invalid visit');
     const before=visit(test,arm,scenario,history,iteration);
     if(!before.actions.some(a=>a.id===action))throw Error('Action unavailable in this variant or step');
     const nextHistory=[...history,action],view=visit(test,arm,scenario,nextHistory,iteration);
     return reply(200,{mode:'sandbox',view,history:nextHistory,source:'synthetic account scenario'});
   }catch(error){return reply(422,{error:error.message})}
 }
 if(demo==='experiment-statistics'){
  try{return reply(200,{mode:'sandbox',...compareRenewals(data.counts,data.baseline,data.mde)})}
  catch(error){return reply(422,{error:error.message})}
 }
 if(demo==='lab'){
   const {test,arm,event,counts}=data;
   if(!['presentation','support','playbook','warning','personalization','shared'].includes(test)||!['A','B','C'].includes(arm)||!['preview','stay','cancel','exit','help','benefit','invite','offer','readout'].includes(event))return reply(422,{error:'Invalid experiment action'});
   if(event==='readout'){
     if(!Array.isArray(counts)||counts.length!==3||counts.some(x=>!x||!Number.isInteger(x.n)||!Number.isInteger(x.s)||x.n<0||x.s<0||x.s>x.n||x.n>1000000))return reply(422,{error:'Invalid counts'});
     return reply(200,{mode:'sandbox',rates:counts.map(x=>x.n?x.s/x.n:null),source:'visitor-entered demo counts; not measured paid retention'});
   }
   return reply(200,{mode:'sandbox',outcome:'Demo event validated: '+event,source:'synthetic interaction'});
 }
 if(demo==='metrics'){
   const {n,r,v,c,d,p}=data;const whole=x=>Number.isInteger(x)&&x>=0;
   if(![n,r,c,d,p].every(whole)||n===0||d===0||r>n||c>n||p>d||!Number.isFinite(v))return reply(422,{error:'Invalid cohort counts'});
   return reply(200,{retention:r/n,revenue:v/n,complaints:c/n,renewal:p/d,mode:'sandbox'})
 }
 if(typeof demo!=='string'||typeof action!=='string'||!Object.hasOwn(actions,demo)||!actions[demo].has(action))return reply(422,{error:'Unsupported demo action'});
 let outcome='Action validated';
 if(demo==='flow'){
  if(action.startsWith('offer:')){
   const k=action.slice(6),allowed=step==='offers'?Object.keys(offers):step==='survey'?(reason==='price'?['free','annual','pause','rate']:reason==='use'?['free','pause','rate']:['free']):[];
   if(!allowed.includes(k))return reply(409,{error:'Offer is not available in this branch'});
   outcome=offers[k];
  }else if(action==='accept'){
   if(!agreed||!['offer','reactivation'].includes(step))return reply(422,{error:'Confirm the displayed terms'});
   if(step==='offer'&&!Object.hasOwn(offers,offer))return reply(422,{error:'Unknown offer'});
   if(step==='offer'&&offer==='pause'&&!['1','2'].includes(duration))return reply(422,{error:'Choose one or two months'});
   outcome=step==='reactivation'?'Demo reactivation confirmed':offer==='pause'?'Demo pause for '+duration+' month(s)':'Demo offer accepted: '+offers[offer];
  }else if(action==='cancel'){if(step!=='offers')return reply(409,{error:'Continue to the offer screen first'});outcome='Demo cancellation confirmed'}
  else if(action==='reactivate'&&step!=='cancelled')return reply(409,{error:'Cancel before reactivation'});
 }else if(demo==='support'){
  if(action==='stay'&&step!=='topic')return reply(409,{error:'Review a help topic first'});
  if(action==='confirm-cancel'&&step!=='cancel')return reply(409,{error:'Continue cancellation first'});
  outcome=action==='stay'?'Demo issue resolved':action==='confirm-cancel'?'Demo cancellation confirmed':'Demo support action validated';
 }else if(demo==='seat'){
  if(['invite','activate'].includes(action)&&eligible!=='yes')return reply(409,{error:'No unused eligible seat'});
  if(action==='activate'&&step!=='invited')return reply(409,{error:'Create the demo invitation first'});
  outcome=action==='invite'?'Demo invitation validated; no email sent':action==='activate'?'Demo separate-account activation validated':'Continue cancellation';
 }else if(demo==='ai'){
  if(!['busy','access','unknown'].includes(profile)||!['ai','simple'].includes(mode))return reply(422,{error:'Invalid sample profile'});
  const rec={busy:'Short editorial briefing and eligible unused video benefit',access:'Optional sign-in and access assistance',unknown:'Generic eligible benefits or one optional preference question'};
  outcome=action==='open'?(mode==='simple'?'Existing newsletter discovery':rec[profile]):'Demo recommendation action validated';
 }else if(demo==='warning'||demo==='play'){if(action==='accept-offer'&&(step!=='offer'||!Object.hasOwn(offers,offer)))return reply(409,{error:'Select an eligible offer first'});if(action==='accept-offer'&&offer==='pause'&&!['1 month','2 months'].includes(duration))return reply(422,{error:'Choose a pause duration'});outcome=action==='stay'?'Explicit choice to stay; renewal not established':action==='return'?'Unresolved intent, not a save':'Demo comparison action validated'}
 return reply(200,{mode:'sandbox',outcome,action})
}
