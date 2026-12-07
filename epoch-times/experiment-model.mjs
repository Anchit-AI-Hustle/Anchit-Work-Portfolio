// Deterministic, synthetic account journeys; no production account, email, payment or AI access.
export const experiments={
 presentation:{title:'Offer relevance',hypotheses:['Existing offer list: baseline.','Reason-based recommendation reduces decision effort.','Guided comparison may improve informed offer selection.'],arms:['Existing offer list','Recommended offer','Guided comparison'],metric:'Paid renewal; net contribution',guardrail:'Cancellation completion / complaints',scenarios:['price','time','value']},
 support:{title:'Resolve subscriber problems',hypotheses:['Existing reason-specific support: baseline.','Earlier human help increases issue resolution.','Context-aware diagnosis reduces subscriber effort and resolves more issues.'],arms:['Reason-specific support','Early searchable help','Context-aware recovery'],metric:'Paid renewal; issue resolution',guardrail:'Cancellation complaints and support cost',scenarios:['access','billing','reading','unknown']},
 playbook:{title:'Relevance of benefit reminders',hypotheses:['No added page: baseline.','A fixed healthcare reminder may improve explicit saves.','Relevant eligible benefit preview may increase usage and renewal.'],arms:['Original offers','Historical healthcare page','Contextual benefit preview'],metric:'Paid renewal; benefit usage',guardrail:'Cancellation complaints',scenarios:['health','time','unknown']},
 warning:{title:'Informed cancellation decisions',hypotheses:['No additional warning: baseline.','Loss framing may prompt reconsideration.','An account summary may improve comprehension and trust.'],arms:['Original offers','Historical warning','Interactive account summary'],metric:'Paid renewal; comprehension',guardrail:'Repeat cancellation attempts / complaints',scenarios:['price','value']},
 personalization:{title:'Content and benefit discovery',hypotheses:['Generic content discovery: baseline.','Reading-based recommendations may increase relevance.','Context-aware issue recovery and unused-benefit actions may improve retention.'],arms:['Generic discovery','Reading-based recommendations','Subscription assistant'],metric:'Paid renewal; meaningful engagement',guardrail:'Cancellation complaints / recommendation accuracy',scenarios:['time','access','unused','unknown']},
 shared:{title:'Existing shared access',hypotheses:['No reminder: baseline.','Benefit reminder may increase discovery.','Guided invitation and activation may increase use of existing seats.'],arms:['No additional reminder','Discover existing seats','Guided activation'],metric:'Paid renewal; eligible seat activation',guardrail:'Cannibalisation / complaints',scenarios:['eligible','ineligible']}
};
export const labels={price:'Affordability concern',time:'Limited reading time',value:'Uncertain subscription value',access:'Recent paid-access failure',billing:'Confusing billing channel',reading:'App reading issue',unknown:'Insufficient history',health:'Health content interest',unused:'Unused eligible benefits',eligible:'One unused eligible seat',ineligible:'No unused eligible seat'};
const offers={free:['Two free months','Two free months of unlimited access; subsequent billing follows existing rules.'],rate:['Keep $1/week for eight weeks','Existing discounted rate continues for eight weeks.'],annual:['Switch to annual',' $60 first year, then $99 annually.'],pause:['Pause subscription','Choose one or two months under the existing pause terms.']};
const btn=(id,label)=>({id,label});
const allOffers=()=>Object.keys(offers).map(k=>btn('offer:'+k,offers[k][0]));
const continuation=()=>[btn('offers','Continue to existing offers'),btn('cancel','Cancel subscription')];
const context={
 access:['Paid subscription active; sample article access failed.','Check account and entitlement','Sample sign-in mismatch identified.','Open requested article'],
 billing:['Sample purchase channel: Apple.','Check purchase channel','Sample account is managed through Apple subscriptions. No change has been made.','Review billing channel instructions'],
 reading:['Sample dark-mode rendering issue.','Check reading settings','Sample device issue identified.','Preview readable article'],
 unknown:['No reliable issue signal available.','Choose one optional help topic','No issue inferred without evidence.','Review help guidance']
};
function screen(title,body,actions,extra={}){return {title,body,actions,...extra}}
function start(test,arm,scenario){
 if(test==='presentation'){
  if(arm==='A')return screen('Consider keeping your subscription','Review the existing eligible offers.',[...allOffers(),btn('cancel','Confirm cancellation')]);
  if(arm==='B'){const k=scenario==='price'?'rate':scenario==='time'?'pause':'free';return screen('An option relevant to your reason','Based on the sample reason, this existing option is highlighted. All offers remain available.',[btn('offer:'+k,offers[k][0]),btn('offers','Compare all existing offers'),btn('cancel','Confirm cancellation')],{facts:[offers[k][1]]});}
  return screen('Compare options that suit your needs','Choose what matters most. One optional selection, no new offer.',[btn('need:cost','Keep current cost'),btn('need:time','Take a break'),btn('need:annual','Longer billing commitment'),...continuation()]);
 }
 if(test==='support'){
  if(arm==='A')return screen('Why are you leaving?','Support is shown after selecting the access-related reason.',[btn('reason:access','Difficulty accessing features'),btn('offers','Choose another reason / skip'),btn('cancel','Cancel subscription')]);
  if(arm==='B')return screen('Having trouble with your subscription?','Optional help before the survey.',[btn('help','Search Help Center'),btn('chat','Chat with support (demo)'),...continuation()]);
  return screen('Your subscription assistant',context[scenario][0],[scenario==='unknown'?btn('topic:unknown','Review general subscription guidance'):btn('diagnose',context[scenario][1]),btn('chat','Contact support (demo)'),...continuation()],{facts:['Sample account context only','No real account checked']});
 }
 if(test==='playbook'){
  if(arm==='A')return screen('Consider keeping your subscription','No extra benefit page.',[...allOffers(),btn('cancel','Confirm cancellation')]);
  if(arm==='B')return screen('You will lose access to the healthcare playbook','Historical extra-page test before offers.',[btn('benefit:health','View healthcare playbook'),btn('stay','Keep my subscription'),...continuation()]);
  const k=scenario==='health'?'health':scenario==='time'?'briefing':'general';
  return screen('Explore a benefit relevant to you','Optional preview of a sample eligible benefit. No mandatory extra page.',[btn('benefit:'+k,k==='health'?'Open healthcare guide':k==='briefing'?'Open short briefing':'Explore included benefits'),...continuation()]);
 }
 if(test==='warning'){
  if(arm==='A')return screen('Consider keeping your subscription','Original offers without additional warning.',[...allOffers(),btn('cancel','Confirm cancellation')]);
  if(arm==='B')return screen('Warning','Your current preferential rate cannot be restored after cancellation in the supplied warning test.',[btn('exit','Return to subscription management'),...allOffers(),btn('cancel','Confirm cancellation')],{warning:true});
  return screen('Review your subscription before deciding','Understand the existing rate, access expiry and what cancellation changes.',[btn('summary','View account summary'),btn('offers','Review eligible offers'),btn('cancel','Confirm cancellation')],{facts:['Sample four-week plan','Existing $1/week rate','No change to pricing']});
 }
 if(test==='personalization'){
  if(arm==='A')return screen('Explore our content','Generic content discovery for all sample profiles.',[btn('benefit:general','Browse existing newsletters'),...continuation()]);
  if(arm==='B')return screen('Recommended reading','Reading-based recommendation using sample history; no account diagnosis.',[btn('benefit:'+ (scenario==='unknown'?'general':'briefing'),'Open recommended reading'),btn('benefit:topics','Browse topics'),...continuation()]);
  const actions=scenario==='access'?[btn('diagnose','Check paid access')]:scenario==='unknown'?[btn('help','Choose an optional preference')]:scenario==='unused'?[btn('benefit:unused','Explore unused eligible benefits')]:[btn('benefit:briefing','Open five-minute briefing'),btn('benefit:unused','Explore unused eligible benefits')];
  return screen('Your subscription assistant','Sample context drives the next useful action, with no required form.',[...actions,btn('chat','Get support (demo)'),...continuation()]);
 }
 if(test==='shared'){
  if(arm==='A')return screen('Existing offers','No additional shared-access reminder.',[...allOffers(),btn('cancel','Confirm cancellation')]);
  if(scenario==='ineligible')return screen('Existing subscription benefits','No unused eligible seat; no invitation can be created.',continuation());
  if(arm==='B')return screen('Seats for Friends','Discover an unused seat already included in the sample plan.',[btn('seat-info','Learn about existing shared access'),...continuation()]);
  return screen('Invite a reader','One unused eligible seat in this sample account. No new entitlement or discount.',[btn('seat-info','Review eligibility'),btn('invite','Create fictional invitation'),...continuation()]);
 }
 throw Error('Unknown experiment');
}
function detail(test,arm,scenario,stage,selected){
 if(stage==='start')return start(test,arm,scenario);
 if(stage==='offers')return screen('Existing retention offers','All sample eligible offers remain available.',[...allOffers(),btn('cancel','Confirm cancellation')]);
 if(stage==='offer'){const [title,body]=offers[selected];return screen(title,body,selected==='pause'?[btn('pause:1','Confirm one-month pause'),btn('pause:2','Confirm two-month pause'),btn('offers','Back to offers'),btn('cancel','Cancel')]:[btn('accept','Accept existing offer'),btn('offers','Back to offers'),btn('cancel','Cancel')]);}
 if(stage==='compare'){const k=selected==='cost'?'rate':selected==='time'?'pause':'annual';return screen('Your comparison','Highlighted option matches the optional preference; you can compare all existing offers.',[btn('offer:'+k,offers[k][0]),...allOffers().filter(a=>a.id!=='offer:'+k),btn('cancel','Cancel')],{facts:[offers[k][1]]});}
 if(stage==='help'||stage==='chat')return screen(stage==='chat'?'Support handoff (demo)':'Searchable Help Center','Select a topic or search within the available help topics. No real case is opened.',[btn('topic:access','Access and login'),btn('topic:billing','Billing and renewals'),btn('topic:reading','App and reading'),btn('topic:unknown','Subscription benefits'),...continuation()],{search:true});
 if(stage==='topic')return screen('Help guidance',context[selected][2],[btn('stay','Issue resolved: choose to stay'),btn('chat','Contact support (demo)'),...continuation()]);
 if(stage==='diagnosis'){const k=context[scenario]?scenario:'access';return screen('Sample diagnosis',context[k][2],[btn('recover',context[k][3]),btn('chat','Contact support (demo)'),...continuation()]);}
 if(stage==='recovered')return screen('Assistance preview','The sample recovery or guidance was completed. Actual entitlement or billing was not changed.',[btn('stay','Choose to keep subscription'),...continuation()],{facts:[scenario==='access'?'Requested article preview is accessible in the sample.':scenario==='billing'?'Correct channel instructions shown.':'Sample troubleshooting guidance shown.']});
 if(stage==='benefit')return screen(selected==='health'?'Healthcare playbook':selected==='briefing'?'Five-minute reading briefing':selected==='unused'?'Unused eligible benefits':'Content discovery',selected==='health'?'Preview of the supplied health benefit; not medical advice.':selected==='briefing'?'Sample reading slots: top story (2 min), analysis (2 min), lifestyle (1 min).':selected==='unused'?'Sample account: one eligible video benefit not yet used.':'Sample approved content categories: news, culture, health.',[btn('stay','Choose to keep subscription'),...continuation()]);
 if(stage==='summary')return screen('Account summary','Existing preferential rate is not guaranteed after cancellation. Access ends on the applicable expiry date. The sample cannot determine a real billing date.',[btn('stay','Keep existing subscription'),btn('offers','Compare existing options'),btn('exit','Return to management'),btn('cancel','Confirm cancellation')],{facts:['Current sample rate: $1/week','Expiry: account-specific','Renewal terms: existing policy']});
 if(stage==='seat-info')return screen('Existing shared access','Sample plan has one unused eligible seat. Invited-reader eligibility depends on existing policy.',[...(arm==='C'?[btn('invite','Create fictional invitation')]:[]),btn('stay','Choose to keep subscription'),...continuation()]);
 if(stage==='invitation')return screen('Fictional invitation created','Sample invitation code generated. No email sent.',[btn('activate','Simulate separate-account activation'),...continuation()],{facts:['Demo code: EPOCH-SAMPLE','One existing seat reserved in this visit']});
 if(stage==='activated')return screen('Sample separate account activated','Existing unused seat is now used in the sample journey. No real account or entitlement was created.',[btn('stay','Choose to keep subscription'),...continuation()]);
 if(stage==='done')return screen(selected==='cancel'?'Cancellation confirmed (demo)':selected==='exit'?'Returned to management':selected.startsWith('pause:')?'Pause selected (demo)':'Explicit decision to stay',selected==='exit'?'Unresolved intent; do not count as a save.':'Synthetic outcome only; paid renewal has not been measured.',[],{outcome:selected==='cancel'?'cancel':selected==='exit'?'exit':selected.startsWith('pause:')?'pause':'stay'});
 throw Error('Invalid stage');
}
export function visit(test,arm,scenario,history=[]){
 if(!Object.hasOwn(experiments,test)||!['A','B','C'].includes(arm)||!experiments[test].scenarios.includes(scenario)||!Array.isArray(history)||history.length>40||history.some(x=>typeof x!=='string'))throw Error('Invalid experiment visit');
 let stage='start',selected='';
 for(const a of history){const view=detail(test,arm,scenario,stage,selected);if(!view.actions.some(x=>x.id===a))throw Error('Action unavailable in this variant or step');
 if(a.startsWith('offer:')){stage='offer';selected=a.slice(6)}
 else if(a.startsWith('need:')){stage='compare';selected=a.slice(5)}
 else if(a.startsWith('topic:')){stage='topic';selected=a.slice(6)}
 else if(a.startsWith('benefit:')){stage='benefit';selected=a.slice(8)}
 else if(['stay','cancel','exit','accept'].includes(a)||a.startsWith('pause:')){stage='done';selected=a}
 else stage=({diagnose:'diagnosis',recover:'recovered',invite:'invitation',activate:'activated','reason:access':'help'})[a]||a;
 }
 return {...detail(test,arm,scenario,stage,selected),stage,steps:history.length};
}
