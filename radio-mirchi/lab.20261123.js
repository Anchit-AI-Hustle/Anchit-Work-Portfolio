import {eventModel,subscriberModel,radioModel} from './models.mjs';
const map={subscribers:{form:'subscriber-model',calc:subscriberModel},inventory:{form:'radio-model',calc:radioModel},events:{form:'event-model',calc:eventModel}};
const scenario={
'subscriber-model':{friction:{people:10000,price:600,retention:40,costshare:55,service:30,cac:260},base:{people:10000,price:600,retention:50,costshare:55,service:30,cac:180},post:{people:10000,price:600,retention:60,costshare:55,service:30,cac:130}},
'radio-model':{pressure:{seconds:100000,utilisation:65,yield:100,newutil:75,discount:15},base:{seconds:100000,utilisation:70,yield:100,newutil:80,discount:10},protect:{seconds:100000,utilisation:75,yield:100,newutil:82,discount:2}},
'event-model':{weak:{capacity:5000,occupancy:40,ticket:800,sponsor:600000,ancillary:100000,fixed:3000000,variable:150},base:{capacity:5000,occupancy:60,ticket:800,sponsor:1500000,ancillary:100000,fixed:3000000,variable:150},strong:{capacity:5000,occupancy:85,ticket:850,sponsor:1600000,ancillary:100000,fixed:3000000,variable:150}}};
const money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(n);
function syncRangeOutputs(){for(const range of document.querySelectorAll('.lab-range')){const output=document.getElementById(range.id+'-value');if(!output)continue;output.textContent=(range.id==='cac'?'₹':'')+range.value+(['retention','utilisation','discount','occupancy'].includes(range.id)?'%':'')}}
function updateTakeaways(){syncRangeOutputs();for(const [id,settings] of Object.entries(map)){const form=document.getElementById(settings.form),target=document.getElementById(id+'-takeaway');if(!form||!target)continue;const inputs=[...form.querySelectorAll('input')];if(inputs.some(el=>!el.checkValidity()||el.value==='')){target.textContent='Enter valid assumptions to see the decision.';continue}const v=Object.fromEntries(inputs.map(el=>[el.name,Number(el.value)]));const result=settings.calc(v);if(id==='subscribers')target.textContent='Illustrative Year-one contribution: '+money(result.firstYear)+'. Next-year renewal contribution: '+money(result.renewalContribution)+'. Renewal does not change prepaid Year-one revenue.';else if(id==='inventory')target.textContent=(result.delta>=0?'Illustrative revenue increases by ':'Illustrative revenue decreases by ')+money(Math.abs(result.delta))+'. '+(result.required===null||result.required>100?'Matching the starting revenue would exceed available airtime.':'Verify incremental costs and listener ad load before discounting.');else target.textContent='Illustrative event contribution: '+money(result.contribution)+'. '+(result.breakEven===null?'Break-even cannot be reached through extra tickets at this ticket margin.':result.withinCapacity?'Break-even needs '+result.breakEven.toLocaleString('en-IN')+' paid attendees.':'Break-even exceeds ticket capacity.')} }
for(const v of Object.values(map))document.getElementById(v.form)?.addEventListener('input',()=>{document.querySelectorAll('.lab-preset[data-model="'+v.form+'"]').forEach(b=>b.classList.remove('active'));updateTakeaways()});
document.querySelectorAll('.lab-preset').forEach(b=>b.addEventListener('click',()=>{const form=document.getElementById(b.dataset.model),values=scenario[b.dataset.model]?.[b.dataset.preset];if(!form||!values)return;for(const [name,value] of Object.entries(values)){const i=form.elements.namedItem(name);if(i)i.value=value;}form.dispatchEvent(new Event('input',{bubbles:true}));document.querySelectorAll('.lab-preset[data-model="'+b.dataset.model+'"]').forEach(el=>el.classList.toggle('active',el===b));updateTakeaways()}));
document.querySelectorAll('.lab-model').forEach(form=>form.addEventListener('reset',()=>setTimeout(updateTakeaways,0)));
const tabs=[...document.querySelectorAll('[role="tab"][data-tab]')];function activate(id,focus=false){for(const tab of tabs){const on=tab.dataset.tab===id;tab.setAttribute('aria-selected',String(on));tab.tabIndex=on?0:-1;document.getElementById(tab.dataset.tab).hidden=!on;if(on&&focus)tab.focus();}}
tabs.forEach((tab,index)=>{tab.addEventListener('click',()=>{activate(tab.dataset.tab);history.replaceState(null,'','#'+tab.dataset.tab)});tab.addEventListener('keydown',event=>{let next=index;if(event.key==='ArrowRight')next=(index+1)%tabs.length;else if(event.key==='ArrowLeft')next=(index+tabs.length-1)%tabs.length;else if(event.key==='Home')next=0;else if(event.key==='End')next=tabs.length-1;else return;event.preventDefault();activate(tabs[next].dataset.tab,true);history.replaceState(null,'','#'+tabs[next].dataset.tab)})});
function selectHash(){const id=location.hash.slice(1);if(map[id]){activate(id);document.getElementById(id)?.scrollIntoView({block:'start'})}}window.addEventListener('hashchange',selectHash);selectHash();updateTakeaways();

// Interactive product, community and 6-KPI prototypes (simulated demonstrations)
const protoButtons=[...document.querySelectorAll('.proto-btn')];
const protoPanels=['proto-plans','proto-mirchi','proto-kpis','proto-sponsor'];
protoButtons.forEach(btn=>btn.addEventListener('click',()=>{
  const target=btn.dataset.proto;
  protoButtons.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
  protoPanels.forEach(id=>{const el=document.getElementById(id);if(el)el.hidden=id!==target;});
}));
const planData={
  'annual-auto':'<strong>₹709 due today</strong> · True monthly equivalent: <strong>₹59.08/mo</strong> (12m) or <strong>₹54.54/mo</strong> (13m if 1 month bonus verified). Auto-renews at disclosed renewal price; cancel anytime in iOS Subscriptions. Fixes observed ₹58.27/mo mismatch.',
  'annual-once':'<strong>₹899 one-time payment</strong> · True monthly equivalent: <strong>₹74.92/mo</strong>. No auto-debit mandate. Clearly differentiated from ₹709 auto-renewing annual plan.',
  'monthly':'<strong>₹129/month</strong> · Auto-renews monthly. Positioned cleanly above the mini-player and bottom tab bar with 150pt scroll clearance so Subscribe Now is never blocked.',
  'noise':'<strong>₹1,399 bundle (Hardware + 1 Year Gaana Plus)</strong> · Effective ₹116.58/mo (fixes ₹114.99/mo display). Explicitly discloses post-year-1 renewal price and redemption steps before checkout.'
};
const planDetail=document.getElementById('proto-plan-detail');
const planBtns=[...document.querySelectorAll('[data-plan]')];
function renderPlan(key){if(planDetail)planDetail.innerHTML=planData[key]||planData['annual-auto'];planBtns.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.plan===key)));}
planBtns.forEach(b=>b.addEventListener('click',()=>renderPlan(b.dataset.plan)));
renderPlan('annual-auto');

const triggerData={
  browse:'<strong>DECISION: SUPPRESS PROMPT.</strong> User is actively browsing Home feed. Zero forced timer popups; preserve D1/D7 listening habit.',
  download:'<strong>DECISION: SHOW CONTEXTUAL PROMPT.</strong> High-intent moment (offline commute). Show compact sheet with instant Close (X) and exact ₹709 / ₹129 terms.',
  lossless:'<strong>DECISION: SHOW CONTEXTUAL PROMPT.</strong> Feature-gated upgrade moment. Offer 30-second lossless preview + clear plan comparison.',
  dismissed:'<strong>DECISION: SUPPRESS FOR 7 DAYS.</strong> Respect dismissal history via frequency cap to prevent rage-quits and 1-star App Store reviews.',
  party:'<strong>DECISION: OFFER HOST UPGRADE.</strong> Let free friends join via WhatsApp link; prompt host for ad-free group Mehfil session.'
};
const trigSel=document.getElementById('proto-trigger-select');
const trigOut=document.getElementById('proto-trigger-result');
function renderTrigger(){if(trigSel&&trigOut)trigOut.innerHTML=triggerData[trigSel.value]||'';}
trigSel?.addEventListener('change',renderTrigger);renderTrigger();

const pollVotes={'90s':42,punjabi:38,indie:20};
const pollOut=document.getElementById('proto-poll-result');
document.querySelectorAll('[data-poll]').forEach(b=>b.addEventListener('click',()=>{
  const k=b.dataset.poll;pollVotes[k]=(pollVotes[k]||0)+1;
  const total=pollVotes['90s']+pollVotes.punjabi+pollVotes.indie;
  if(pollOut)pollOut.innerHTML='<strong>Vote recorded (simulated):</strong> 90s '+Math.round(pollVotes['90s']/total*100)+'% · Punjabi '+Math.round(pollVotes.punjabi/total*100)+'% · Indie '+Math.round(pollVotes.indie/total*100)+'%. Event logged: <code>watchstream_poll_vote</code> + optional <code>whatsapp_reply_received</code>.';
}));

const astroData={
  group:'<strong>Free RJ-hosted group session:</strong> Sponsored by regional brand, moderated Q&amp;A, clear entertainment disclaimer, zero fear-based upsells.',
  tarot:'<strong>10-min vetted Tarot reading (₹199 hard cap):</strong> Verified reader rating (4.7/5 illustrative), upfront timer, auto-stops at 10 minutes with no surprise billing.',
  pandit:'<strong>15-min regional Pandit consultation (₹299 hard cap):</strong> Transparent pricing, adult 18+ consent, belief-based entertainment positioning.'
};
const astroSel=document.getElementById('proto-astro-select');
const astroOut=document.getElementById('proto-astro-result');
function renderAstro(){if(astroSel&&astroOut)astroOut.innerHTML=astroData[astroSel.value]||'';}
astroSel?.addEventListener('change',renderAstro);renderAstro();

const wellData={
  calm:'<strong>Focus playlist + peer tip:</strong> Curated Mirchi Cool Zone calm audio session. No clinical claims.',
  stressed:'<strong>2-minute guided box-breathing exercise:</strong> Inhale 4s · Hold 4s · Exhale 4s. Optional link to school counsellor directory.',
  overwhelmed:'<strong>IMMEDIATE HUMAN SUPPORT ESCALATION:</strong> This tool is not a doctor or therapist. Please speak to a trusted adult, school counsellor, or call Tele-MANAS (India 24x7 national helpline: <strong>14416</strong> or <strong>1-800-891-4416</strong>).'
};
const wellSel=document.getElementById('proto-wellbeing-select');
const wellOut=document.getElementById('proto-wellbeing-result');
function renderWell(){if(wellSel&&wellOut)wellOut.innerHTML=wellData[wellSel.value]||'';}
wellSel?.addEventListener('change',renderWell);renderWell();

const kpiSets={
  all:{listens:'1.42M',reach:'4.80M',views:'3.15M',wa:'28,400',sponsor:'46',brand:'19',events:'Events: audio_play_complete, content_impression, video_watch_30s, whatsapp_reply_received, sponsor_enquiry_submitted, brand_partnership_qualified'},
  live:{listens:'310K',reach:'1.15M',views:'890K',wa:'14,200',sponsor:'18',brand:'7',events:'Events: watchstream_join, watchstream_poll_vote, whatsapp_opt_in, sponsor_enquiry_submitted'},
  minis:{listens:'180K',reach:'1.60M',views:'1.72M',wa:'5,900',sponsor:'11',brand:'5',events:'Events: mini_ep1_complete, mini_ep2_continue, mini_share_click, sponsor_enquiry_submitted'},
  radio:{listens:'490K',reach:'1.45M',views:'420K',wa:'6,800',sponsor:'13',brand:'5',events:'Events: fm_shortlink_open, campaign_reach_unique, whatsapp_reply_received, brand_partnership_qualified'},
  gaana:{listens:'440K',reach:'600K',views:'120K',wa:'1,500',sponsor:'4',brand:'2',events:'Events: first_play_success, d7_repeat_listen, paywall_intent_trigger, subscription_converted'}
};
const kpiSel=document.getElementById('proto-kpi-channel');
const kpiCards=document.getElementById('proto-kpi-cards');
const kpiEv=document.getElementById('proto-kpi-events');
function renderKpis(){
  if(!kpiSel||!kpiCards)return;
  const d=kpiSets[kpiSel.value]||kpiSets.all;
  kpiCards.innerHTML=[
    ['Listens',d.listens,'Completed plays (illustrative)'],
    ['Reach',d.reach,'Unique audience reached'],
    ['Views',d.views,'Video &amp; short-clip views'],
    ['WhatsApp responses',d.wa,'Opt-in replies &amp; poll votes'],
    ['Sponsorship enquiries',d.sponsor,'Qualified inbound show leads'],
    ['Brand partnerships',d.brand,'Multi-platform brief enquiries']
  ].map(([t,v,s])=>'<article class="kpi"><strong>'+v+'</strong><h3>'+t+'</h3><p>'+s+'</p></article>').join('');
  if(kpiEv)kpiEv.textContent=d.events;
}
kpiSel?.addEventListener('change',renderKpis);renderKpis();

const spForm=document.getElementById('proto-sponsor-form');
const spOut=document.getElementById('proto-sponsor-output');
spForm?.addEventListener('submit',e=>{
  e.preventDefault();
  const type=document.getElementById('sp-type')?.value;
  const city=document.getElementById('sp-city')?.value;
  const budget=document.getElementById('sp-budget')?.value;
  if(spOut)spOut.innerHTML='<strong>Lead logged (simulated CRM):</strong><br>Event: <code>'+(type==='brand'?'brand_partnership_enquiry':'sponsor_enquiry_submitted')+'</code><br>Market: <strong>'+city+'</strong> · Budget: <strong>'+budget+'</strong><br>Routing: Assigned to Mirchi City Sales desk (4-hour SLA) + automated WhatsApp confirmation with media kit link.';
});