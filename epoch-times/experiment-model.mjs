// Deterministic, synthetic account journeys; no production account, email, payment or AI access.
export const experiments={
 presentation:{title:'Offer relevance',hypotheses:['Existing optional survey and offer journey: baseline.','Reason-based recommendation reduces decision effort.','Guided comparison may improve informed offer selection.'],arms:['Existing cancellation flow','Recommended offer','Guided comparison'],metric:'Paid renewal; net contribution',guardrail:'Cancellation completion / complaints',scenarios:['price','time','value','access','coverage','other','skip']},
 support:{title:'Resolve subscriber problems',hypotheses:['Existing reason-specific support: baseline.','Earlier human help increases issue resolution.','Context-aware diagnosis reduces subscriber effort and resolves more issues.'],arms:['Reason-specific support','Early searchable help','Context-aware recovery'],metric:'Paid renewal; issue resolution',guardrail:'Cancellation complaints and support cost',scenarios:['access','billing','reading','unknown']},
 playbook:{title:'Relevance of benefit reminders',hypotheses:['No added page: baseline.','A fixed healthcare reminder may improve explicit saves.','Relevant eligible benefit preview may increase usage and renewal.'],arms:['Original offers','Historical healthcare page','Contextual benefit preview'],metric:'Paid renewal; benefit usage',guardrail:'Cancellation complaints',scenarios:['health','time','unknown']},
 warning:{title:'Informed cancellation decisions',hypotheses:['No additional warning: baseline.','Loss framing may prompt reconsideration.','An account summary may improve comprehension and trust.'],arms:['Original offers','Historical warning','Interactive account summary'],metric:'Paid renewal; comprehension',guardrail:'Repeat cancellation attempts / complaints',scenarios:['price','value']},
 personalization:{title:'Walter, personal AI newsreader',hypotheses:['No additional prompt.','An upfront personal edition can reach eligible readers who skip the survey.','The same edition prompt is shown only after a relevant reason.'],arms:['Current flow','Walter upfront','Walter after low usage or coverage'],metric:'Paid renewal; meaningful engagement',guardrail:'Cancellation complaints / recommendation accuracy',scenarios:['time','access','unused','unknown']},
 shared:{title:'Seats for Friends',hypotheses:['No additional reminder.','An upfront prompt can reach eligible readers who skip the survey.','The same prompt is shown only after a relevant reason.'],arms:['Current flow','Shared access upfront','Shared access after low usage or price'],metric:'Paid renewal; eligible seat activation',guardrail:'Cannibalisation / complaints',scenarios:['eligible','ineligible']}
};
export const labels={coverage:'Editorial coverage concern',other:'Other cancellation reason',skip:'Skip optional survey',price:'Affordability concern',time:'Limited reading time',value:'Uncertain subscription value',access:'Recent paid-access failure',billing:'Confusing billing channel',reading:'App reading issue',unknown:'Insufficient history',health:'Health content interest',unused:'Unused eligible benefits',eligible:'One unused eligible seat',ineligible:'No unused eligible seat'};
export const cancellationReasons=Object.freeze({price:'My subscription is too expensive',time:'My subscription isn’t getting enough use',access:'I’m having difficulties accessing certain subscription features',coverage:'I’m not satisfied with The Epoch Times’ coverage',other:'I want to cancel for a different reason'});
const surveyScreen=()=>screen('Why are you leaving?','Step 1 of 2 · Optional cancellation survey. Select a reason or skip. The existing two-free-month offer remains available.',[btn('offer:free','Accept two free months'),...Object.entries(cancellationReasons).map(([key,label])=>btn('reason:'+key,label)),btn('skip-reason','Skip survey / continue'),btn('exit','Return to subscription management')],{survey:true});
function interventionEligible(test,arm,reason){
 if(test==='presentation')return arm!=='A'&&['price','time'].includes(reason);
 if(test==='support')return false; // B/C assistance is before the survey, A assistance is reason-specific.
 if(test==='personalization'||test==='shared')return false; // inline prompts, not another cancellation step
 if(test==='playbook')return arm==='B';
 return test==='warning'; // Supplied historical tests are shown before/on final offers.
}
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
export const iterationOptions={
 presentation:['Ask one optional preference','Compare eligible terms directly'],
 support:['Offer contextual diagnosis','Offer diagnosis or self-service help'],
 playbook:['One contextual benefit preview','Choose a contextual or general preview'],
 warning:['Account summary on demand','Show account summary immediately'],
 personalization:['Recommend one contextual action','Offer a choice of assistance or content'],
 shared:['Direct invitation or eligibility review','Review eligibility before inviting']
};
function intervention(test,arm,scenario,iteration){
 if(arm==='C'&&iteration==='alternate'){
  if(test==='presentation')return screen('Compare your existing options','No preference question. Compare the existing terms directly.',[...allOffers(),btn('cancel','Confirm cancellation')],{facts:Object.values(offers).map(x=>x[1])});
  if(test==='support')return screen('Choose how to resolve your issue',context[scenario][0],[...(scenario==='unknown'?[]:[btn('diagnose',context[scenario][1])]),btn('help','Search help topics'),btn('chat','Contact support (demo)'),...continuation()]);
  if(test==='playbook')return screen('Choose an optional benefit preview','Sample eligible content only. Continue without viewing anything.',[...(scenario==='health'?[btn('benefit:health','Open healthcare guide')]:scenario==='time'?[btn('benefit:briefing','Open short briefing')]:[]),btn('benefit:general','Explore included categories'),...continuation()]);
  if(test==='warning')return detail(test,arm,scenario,'summary','',iteration);
  if(test==='personalization')return screen('What would be useful right now?','Optional choices using sample context; no required form.',[...(scenario==='access'?[btn('diagnose','Check paid access')]:[]),btn('help','Choose optional assistance'),btn('benefit:general','Browse content'),...(scenario==='unused'||scenario==='time'?[btn('benefit:unused','Explore unused eligible benefits')]:[]),...continuation()]);
  if(test==='shared'&&scenario==='eligible')return screen('Review existing shared access','Confirm the sample eligibility before creating an invitation; cancellation remains available.',[btn('seat-info','Review eligibility'),...continuation()]);
 }

 if(test==='presentation'){
  if(arm==='A')return screen('Why are you leaving?','Step 1 of 2 · optional survey. The existing two-free-month offer is shown before choosing a reason.',[btn('offer:free','Accept two free months'),btn('reason:price','My subscription is too expensive'),btn('reason:time','My subscription isn’t getting enough use'),btn('reason:access','I’m having difficulties accessing certain subscription features'),btn('reason:coverage','I’m not satisfied with The Epoch Times’ coverage'),btn('reason:other','I want to cancel for a different reason'),btn('offers','Skip survey / continue'),btn('exit','Return to subscription management')],{survey:true});
  if(arm==='B'){if(['access','coverage','other','skip'].includes(scenario))return screen('Existing options remain available','No financial recommendation is inferred from this reason. Optional assistance is available.',[btn('help','Visit Help Center'),btn('offers','See existing offers'),btn('cancel','Confirm cancellation')]);const k=scenario==='price'?'rate':scenario==='time'?'pause':'free';return screen('An option relevant to your reason','Based on the sample reason, this existing option is highlighted. All offers remain available.',[btn('offer:'+k,offers[k][0]),btn('offers','Compare all existing offers'),btn('cancel','Confirm cancellation')],{facts:[offers[k][1]]});}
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
  return screen('Invite a reader','One unused eligible seat in this sample account. No new entitlement or discount.',[btn('seat-info','Review eligibility'),btn('invite','Share my subscription'),...continuation()]);
 }
 throw Error('Unknown experiment');
}
function detail(test,arm,scenario,stage,selected,iteration){
 if(stage==='survey')return surveyScreen();
 if(stage==='start')return intervention(test,arm,scenario,iteration);
 if(stage==='reason'){
 const common=[btn('offers','Continue'),btn('exit','Return to subscription management')];
 const branch=selected==='price'?[btn('offer:annual',offers.annual[0]),btn('offer:pause',offers.pause[0]),btn('offer:rate',offers.rate[0])]:selected==='time'?[btn('offer:pause',offers.pause[0]),btn('offer:rate',offers.rate[0])]:selected==='access'?[btn('help','Help Center'),btn('phone','Phone support (demo)')]:[];
 return screen(cancellationReasons[selected],selected==='price'?'These three options are visible on the supplied price-related survey screen.':selected==='time'?'Illustrative low-usage branch; the supplied price-path annotation does not establish every other branch.':selected==='access'?'Optional assistance; no real support case is opened.':'Optional feedback is demonstrated locally; exact non-price branch details are not verified here.',[btn('offer:free','Accept two free months'),...branch,...common,btn('survey','Change cancellation reason')],{feedback:['coverage','other'].includes(selected)});
 }
 if(stage==='phone')return screen('Phone support','The existing flow offers phone support. No call is placed in this independent prototype.',[btn('help','Help Center'),btn('offers','Continue cancellation')]);
 if(stage==='cancelled')return screen('We’re sorry to see you go','Cancellation confirmed in the sample. Access expires on the applicable date. The separate reactivation offer is shown only after cancellation.',[btn('reactivate','Review reactivation offer'),btn('leave','Return to news site (demo)')],{outcome:'cancel'});
 if(stage==='reactivate')return screen('Reactivate your subscription','$1/week for one year, billed annually, subject to existing eligibility.',[btn('confirm-reactivate','Confirm reactivation (demo)'),btn('cancelled','Back to cancellation confirmation')]);
 if(stage==='left')return screen('Returned to the news site','The sample cancellation remains complete.',[],{outcome:'cancelled-exit'});
 if(stage==='reactivated')return screen('Reactivation confirmed (demo)','A separate post-cancellation action; not counted as a save before cancellation.',[],{outcome:'reactivated'});
 if(stage==='offers')return screen('Existing retention offers','All sample eligible offers remain available.',[...allOffers(),btn('cancel','Confirm cancellation')]);
 if(stage==='offer'){const [title,body]=offers[selected];return screen(title,body,selected==='pause'?[btn('pause:1','Confirm one-month pause'),btn('pause:2','Confirm two-month pause'),btn('offers','Back to offers'),btn('cancel','Cancel')]:[btn('accept','Accept existing offer'),btn('offers','Back to offers'),btn('cancel','Cancel')]);}
 if(stage==='compare'){const k=selected==='cost'?'rate':selected==='time'?'pause':'annual';return screen('Your comparison','Highlighted option matches the optional preference; you can compare all existing offers.',[btn('offer:'+k,offers[k][0]),...allOffers().filter(a=>a.id!=='offer:'+k),btn('cancel','Cancel')],{facts:[offers[k][1]]});}
 if(stage==='help'||stage==='chat')return screen(stage==='chat'?'Support handoff (demo)':'Searchable Help Center','Select a topic or search within the available help topics. No real case is opened.',[btn('topic:access','Access and login'),btn('topic:billing','Billing and renewals'),btn('topic:reading','App and reading'),btn('topic:unknown','Subscription benefits'),...continuation()],{search:true});
 if(stage==='topic')return screen('Help guidance',context[selected][2],[btn('stay','Issue resolved: choose to stay'),btn('chat','Contact support (demo)'),...continuation()]);
 if(stage==='diagnosis'){const k=context[scenario]?scenario:'access';return screen('Sample diagnosis',context[k][2],[btn('recover',context[k][3]),btn('chat','Contact support (demo)'),...continuation()]);}
 if(stage==='recovered')return screen('Assistance preview','The sample recovery or guidance was completed. Actual entitlement or billing was not changed.',[btn('stay','Choose to keep subscription'),...continuation()],{facts:[scenario==='access'?'Requested article preview is accessible in the sample.':scenario==='billing'?'Correct channel instructions shown.':'Sample troubleshooting guidance shown.']});
 if(stage==='article'&&test==='personalization')return screen('Walter: Your daily briefing',selected==='health'?'Health and lifestyle: a short selection of practical guides and relevant articles.':selected==='general'?'News and analysis: a short selection of reporting and context.':'Your five-minute edition: top stories (2 min), analysis (2 min), lifestyle (1 min).',[btn('benefit:briefing','Back to my edition'),btn('stay','Keep my subscription'),btn('survey','Continue cancellation')],{facts:['Illustrative reading slots, not live journalism']});
 if(stage==='article')return screen('Illustrative reading preview',selected==='health'?'Healthcare guide preview: prepare a list of questions, confirm the appointment and bring relevant records. This is original sample content, not the supplied paid guide.':selected==='briefing'?'Sample briefing: review the day’s headlines, read one analysis and save a lifestyle story for later. These are illustrative content slots, not live journalism.':'Sample benefit preview: browse included categories and choose a topic to explore. Access requires verified entitlement.',[btn('stay','Choose to keep subscription'),btn('offers','Continue cancellation')]);
 if(stage==='benefit'&&test==='personalization')return screen('Walter: Your personal news edition','A short edition based on your interests and available time. Choose a topic to preview, or continue cancellation.',[btn('article:briefing','Preview my five-minute edition'),btn('article:health','Health and lifestyle'),btn('article:general','News and analysis'),btn('survey','Back to cancellation')]);
 if(stage==='benefit')return screen(selected==='health'?'Healthcare playbook':selected==='briefing'?'Five-minute reading briefing':selected==='unused'?'Unused eligible benefits':'Content discovery',selected==='health'?'Preview of the supplied health benefit; not medical advice.':selected==='briefing'?'Sample reading slots: top story (2 min), analysis (2 min), lifestyle (1 min).':selected==='unused'?'Sample account: one eligible video benefit not yet used.':'Sample approved content categories: news, culture, health.',[btn('article:'+selected,'Open sample preview'),btn('stay','Choose to keep subscription'),...continuation()]);
 if(stage==='summary')return screen('Account summary','Existing preferential rate is not guaranteed after cancellation. Access ends on the applicable expiry date. The sample cannot determine a real billing date.',[btn('stay','Keep existing subscription'),btn('offers','Compare existing options'),btn('exit','Return to management'),btn('cancel','Confirm cancellation')],{facts:['Current sample rate: $1/week','Illustrative expiry: 20 December 2026','Illustrative next payment: 21 December 2026 · $4 for four weeks at $1/week, if this rate remains eligible','Sample dates only; actual renewal terms are account-specific']});
 if(stage==='seat-info')return screen('Share your subscription','Use your existing unused seat to give a friend their own account. Your subscription price stays the same.',[...(arm==='C'?[btn('invite','Create fictional invitation')]:[]),btn('stay','Choose to keep subscription'),...continuation()]);
 if(stage==='invite-form')return screen('Share with a friend','Give a friend or family member their own digital access. Your subscription price stays the same.',[btn('prepare-invite','Prepare invitation'),btn('survey','Back to cancellation')],{inviteForm:true});
 if(stage==='invitation')return screen('Your invitation is ready','Your friend can activate access with their own account.',[btn('activate','Preview friend’s activation'),...continuation()],{facts:['Sample invitation only; no email sent']});
 if(stage==='activated')return screen('Your friend’s access is ready','Your friend has separate digital access. You remain the paying subscriber.',[btn('stay','Choose to keep subscription'),...continuation()]);
 if(stage==='done')return screen(selected==='cancel'?'Cancellation confirmed (demo)':selected==='exit'?'Returned to management':selected.startsWith('pause:')?'Pause selected (demo)':'Explicit decision to stay',selected==='exit'?'Unresolved intent; do not count as a save.':'Synthetic outcome only; paid renewal has not been measured.',[],{outcome:selected==='cancel'?'cancel':selected==='exit'?'exit':selected.startsWith('pause:')?'pause':'stay'});
 throw Error('Invalid stage');
}
export function visit(test,arm,scenario,history=[],iteration='standard'){
 if(!['standard','alternate'].includes(iteration)||(arm!=='C'&&iteration!=='standard')||!Object.hasOwn(experiments,test)||!['A','B','C'].includes(arm)||!experiments[test].scenarios.includes(scenario)||!Array.isArray(history)||history.length>40||history.some(x=>typeof x!=='string'))throw Error('Invalid experiment visit');
 const earlySupport=test==='support'&&arm!=='A';
 let stage='survey',selected='',reason=null,interventionShown=earlySupport;
 const effectiveScenario=()=>test==='presentation'&&reason?reason:scenario;
 function current(){
  const view=detail(test,arm,effectiveScenario(),stage,selected,iteration);
  let actions=view.actions;let prompt=null;
  // The same optional prompt is embedded in the existing survey, not a new gate.
  if(test==='support'&&earlySupport&&['survey','reason'].includes(stage)){
   const items=arm==='B'?[btn('chat','Chat with customer support'),btn('help','Help Center')]:[...(scenario==='unknown'?[]:[btn('diagnose','Check your subscription')]),btn('chat','Chat with customer support'),btn('help','Help Center')];
   prompt={title:'Is there a problem we can help resolve?',body:'Access, billing or other subscription issues.',items:items.map(a=>a.id),placement:'upfront'};
   actions=[...items,...actions];
  }
  const upfront=arm==='B'&&['survey','reason'].includes(stage);
  const contextual=arm==='C'&&stage==='reason';
  if(test==='personalization'&&(upfront||contextual&&['time','coverage'].includes(reason))){
   const item=btn('benefit:briefing','Create my personal news edition');
   prompt={title:'Meet Walter, your personal AI newsreader',body:'Find the news that matters to you in a short daily briefing.',items:[item.id],kind:'walter',placement:upfront?'upfront':'contextual'};
   actions=[item,...actions];
  }
  if(test==='shared'&&scenario==='eligible'&&(upfront||contextual&&['time','price'].includes(reason))){
   const item=btn(arm==='C'&&iteration==='alternate'?'seat-info':'invite','Share my subscription');
   prompt={title:'Two readers. One subscription.',body:'Give a friend or family member their own digital access using your existing unused seat. You keep paying the same price.',items:[item.id],kind:'shared',placement:upfront?'upfront':'contextual'};
   actions=[item,...actions];
  }
  if(test==='playbook'&&arm==='C'&&stage==='offers'&&scenario!=='unknown'){
   const item=btn(scenario==='health'?'benefit:health':'benefit:briefing','Preview included reading');
   prompt={title:scenario==='health'?'Explore the healthcare playbook':'Try a short briefing',body:'Explore an included benefit before you decide.',items:[item.id]};
   actions=[item,...actions];
  }
  if(earlySupport&&reason===null&&!view.outcome&&stage!=='survey'){
   actions=actions.map(a=>a.id==='offers'?btn('offers','Continue to cancellation survey'):a.id==='cancel'?btn('cancel','Skip optional survey and cancel'):a);
  }
  if(!view.outcome&&stage!=='survey'&&!['reactivate','cancelled','left','reactivated','done'].includes(stage)&&!actions.some(a=>a.id==='survey')){
   actions=[...actions,btn('survey',reason===null?'Select cancellation reason':'Change cancellation reason')];
  }
  if(stage==='reason')actions=[...Object.entries(cancellationReasons).map(([key,label])=>btn('reason:'+key,label)),...actions];
  actions=actions.filter((a,i,list)=>list.findIndex(b=>b.id===a.id)===i);
  return {...view,actions,reason,stage,prompt};
 }
 function proceed(){
  if(reason===null){stage='survey';selected='';return}
  if(!interventionShown&&interventionEligible(test,arm,reason)){stage='start';selected='';interventionShown=true;return}
  stage='offers';selected='';
 }
 for(const a of history){
  const view=current();if(!view.actions.some(x=>x.id===a))throw Error('Action unavailable in this variant or step');
  if(a==='survey'){stage='survey';selected='';reason=null;interventionShown=earlySupport}
  else if(a==='skip-reason'){reason='skip';proceed()}
  else if(a.startsWith('reason:')){
   reason=a.slice(7);selected=reason;stage='reason';
   interventionShown=earlySupport;
  }
  else if(a==='offers'){proceed()}
  else if(a.startsWith('offer:')){stage='offer';selected=a.slice(6)}
  else if(a.startsWith('article:')){stage='article';selected=a.slice(8)}
  else if(a==='cancel'&&test==='presentation'){stage='cancelled';selected=a}
  else if(a==='confirm-reactivate'){stage='reactivated';selected=a}
  else if(a==='leave'){stage='left';selected=a}
  else if(a.startsWith('need:')){stage='compare';selected=a.slice(5)}
  else if(a.startsWith('topic:')){stage='topic';selected=a.slice(6)}
  else if(a.startsWith('benefit:')){stage='benefit';selected=a.slice(8)}
  else if(['stay','cancel','exit','accept'].includes(a)||a.startsWith('pause:')){stage='done';selected=a}
  else stage=({diagnose:'diagnosis',recover:'recovered',invite:'invite-form','prepare-invite':'invitation',activate:'activated'})[a]||a;
 }
 return {...current(),steps:history.length};
}
