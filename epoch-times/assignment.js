const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function demoRequest(payload){const response=await fetch('/api/epoch-demo',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload)});const data=await response.json();if(!response.ok||data.mode!=='sandbox')throw new Error(data.error||'Demo service unavailable');return data}
/* One experiment component, one state, two display sizes. */
(async()=>{
const mounts=[...document.querySelectorAll('[data-experiment]')];if(!mounts.length)return;
const {experiments,labels,visit}=await import('/epoch-times/experiment-model.mjs?v=5');
const arms=['A','B','C'],safe=esc;
const emptyCounts=()=>arms.map(()=>({n:0,s:0,revenue:0,cost:0,complaints:0,saves:0}));
let activeFull=null;
for(const [index,lab] of mounts.entries()){
 const isMetrics=lab.dataset.experiment==='metrics',choices=isMetrics?Object.keys(experiments):[lab.dataset.experiment];
 let test=choices[0],arm='A',scenario=experiments[test].scenarios[0],history=[],device='desktop',full=false,busy=false,logs=[],counts=emptyCounts(),readout='',query='';
 lab.classList.add('experiment-lab');lab.id=index===0?'experiment-studio':'experiment-studio-'+test;const find=r=>lab.querySelector('[data-role="'+r+'"]');
 const eb=(label,id,primary=false)=>'<button type="button" data-lab="'+safe(id)+'" class="'+(primary?'primary':'')+'">'+safe(label)+'</button>';
 const select=(role,values,value,format)=>'<select data-role="'+role+'">'+values.map(x=>'<option value="'+safe(x)+'" '+(x===value?'selected':'')+'>'+safe(format(x))+'</option>').join('')+'</select>';
 const placeholder=document.createComment('experiment position');let oldFocus=null,blocked=[];
 function renderPreview(){
  const view=visit(test,arm,scenario,history);
  return '<div class="lab-preview" data-size="'+device+'"><div class="brand">THE EPOCH TIMES</div><p class="tiny">Synthetic scenario · '+arm+' · '+safe(labels[scenario])+'</p><h3 tabindex="-1">'+safe(view.title)+'</h3><div class="'+(view.warning?'lab-warning':'')+'"><p>'+safe(view.body)+'</p></div>'+(view.facts?'<ul>'+view.facts.map(x=>'<li>'+safe(x)+'</li>').join('')+'</ul>':'')+(view.search?'<label>Search help topics<input data-role="search" type="search" value="'+safe(query)+'" placeholder="Access, billing, reading…"></label>':'')+'<div class="lab-offers">'+view.actions.map((a,i)=>eb(a.label,a.id,i===0)).join('')+'</div>'+(view.outcome?eb('Start another visit','restart',true):'')+'<p class="tiny">Actions taken: '+view.steps+' · No production account affected</p></div>';
 }
 function render(){
  const t=experiments[test],comparison=arms.map((a,i)=>'<button type="button" data-lab="arm:'+a+'" aria-pressed="'+(arm===a)+'"><b>'+a+' · '+safe(t.arms[i])+'</b><span>'+safe(t.hypotheses[i])+'</span></button>').join('');
  const table='<div class="lab-table-wrap"><table><thead><tr><th>Arm</th><th>Assigned</th><th>Immediate saves</th><th>Paid renewals</th><th>Net revenue $</th><th>Extra cost $</th><th>Complaints</th></tr></thead><tbody>'+counts.map((c,i)=>'<tr><th>'+arms[i]+'</th>'+['n','saves','s','revenue','cost','complaints'].map(k=>'<td><input aria-label="'+k+' '+arms[i]+'" type="number" min="0" step="'+(['revenue','cost'].includes(k)?'0.01':'1')+'" data-count="'+i+':'+k+'" value="'+(Number.isFinite(c[k])?c[k]:'')+'"></td>').join('')+'</tr>').join('')+'</tbody></table></div>';
  lab.innerHTML='<div class="lab-heading"><div><div class="tag">'+(isMetrics?'Measurement workbench':'Interactive A/B/C experiment')+' · simulated</div><h3>'+safe(isMetrics?'Compare measurement outcomes':t.title)+'</h3></div>'+eb(full?'Exit full page':'Open full page','fullscreen')+'</div><p class="note">'+(isMetrics?'Compare the same hypothetical cohorts; this is not a subscriber-facing experiment.':'Choose a variant and sample scenario, then try its actual actions. The full-page view is this same prototype, enlarged.')+'</p>'+(isMetrics?'<label>Experiment '+select('test',choices,test,x=>experiments[x].title)+'</label>':'')+'<p class="tiny"><b>Primary outcome:</b> '+safe(t.metric)+'<br><b>Guardrail:</b> '+safe(t.guardrail)+'</p>'+(!isMetrics?'<div class="lab-compare">'+comparison+'</div><div class="lab-layout"><div class="lab-builder"><label>Sample scenario '+select('scenario',t.scenarios,scenario,x=>labels[x])+'</label><label>Device '+select('device',['desktop','phone'],device,x=>x==='phone'?'Phone':'Desktop')+'</label>'+eb('Randomly assign a demo visit','random')+eb('Reset current visit','restart')+'</div><div class="lab-stage"><div data-role="live">'+renderPreview()+'</div><p data-role="status" class="status" role="status"></p></div></div><details class="lab-details"><summary>Demo visit history ('+logs.length+')</summary><p class="tiny">Explicit decisions and unresolved exits are separate. These are not paid renewals.</p><div class="lab-table-wrap"><table><thead><tr><th>Variant</th><th>Scenario</th><th>Outcome</th><th>Actions</th></tr></thead><tbody>'+logs.slice(-10).map(x=>'<tr><td>'+x.arm+'</td><td>'+safe(labels[x.scenario])+'</td><td>'+safe(x.outcome)+'</td><td>'+x.steps+'</td></tr>').join('')+'</tbody></table></div></details>':'')+'<div class="lab-measurements"><h4>Illustrative measurement comparison</h4><p class="tiny">Enter hypothetical values for equally mature cohorts. Revenue is net of refunds; extra costs cover incremental intervention costs. Not actual company results.</p>'+table+eb('Calculate comparison','readout',true)+'<div data-role="readout" role="status">'+readout+'</div><p class="tiny">Before shipping, require a meaningful effect, confidence intervals, mature renewals and acceptable guardrails.</p></div>';
  if(query)filterTopics();
 }
 function filterTopics(){lab.querySelectorAll('[data-lab^="topic:"]').forEach(b=>b.hidden=!b.textContent.toLowerCase().includes(query.toLowerCase()))}
 function resetVisit(){history=[];query=''}
 function closeFull(){
  if(!full)return;full=false;activeFull=null;lab.classList.remove('lab-expanded');lab.removeAttribute('aria-modal');lab.removeAttribute('role');placeholder.replaceWith(lab);blocked.forEach(([el,was])=>el.inert=was);blocked=[];document.body.classList.remove('prototype-open');lab.querySelector('[data-lab="fullscreen"]').textContent='Open full page';oldFocus?.focus();
 }
 function toggleFull(){
  if(full){closeFull();return}if(activeFull)return;
  oldFocus=lab.querySelector('[data-lab="fullscreen"]');lab.before(placeholder);document.body.append(lab);full=true;activeFull=lab;lab.classList.add('lab-expanded');lab.setAttribute('role','dialog');lab.setAttribute('aria-modal','true');blocked=[...document.body.children].filter(x=>x!==lab&&!['SCRIPT','STYLE','LINK'].includes(x.tagName)).map(x=>[x,x.inert]);blocked.forEach(([el])=>el.inert=true);document.body.classList.add('prototype-open');oldFocus.textContent='Exit full page';oldFocus.focus();
 }
 lab.addEventListener('change',e=>{if(busy)return;const el=e.target;if(el.dataset.role==='test'){test=el.value;scenario=experiments[test].scenarios[0];arm='A';logs=[];counts=emptyCounts();readout='';resetVisit()}else if(el.dataset.role==='scenario'){scenario=el.value;resetVisit()}else if(el.dataset.role==='device'){device=el.value}else return;render()});
 lab.addEventListener('input',e=>{const el=e.target;if(el.dataset.count){const [i,k]=el.dataset.count.split(':');counts[+i][k]=el.value===''?NaN:Number(el.value);readout='Inputs changed. Calculate again.';find('readout').textContent=readout}else if(el.dataset.role==='search'){query=el.value;filterTopics()}});
 lab.addEventListener('click',async e=>{
  const b=e.target.closest('button[data-lab]');if(!b||busy)return;const action=b.dataset.lab;
  if(action==='fullscreen'){toggleFull();return}
  if(action.startsWith('arm:')){arm=action.slice(4);resetVisit();render();return}
  if(action==='random'){arm=arms[Math.floor(Math.random()*3)];resetVisit();render();return}
  if(action==='restart'){resetVisit();render();return}
  const status=find(action==='readout'?'readout':'status');busy=true;const controls=[...lab.querySelectorAll('button,select,input')];controls.forEach(c=>c.disabled=true);
  try{
   if(action==='readout'){
    if(counts.some(x=>!['n','s','saves','complaints'].every(k=>Number.isInteger(x[k])&&x[k]>=0&&x[k]<=1000000)||x.s>x.n||x.saves>x.n||x.complaints>x.n||!['revenue','cost'].every(k=>Number.isFinite(x[k])&&x[k]>=0)))throw Error('Enter valid non-negative counts and amounts; outcomes cannot exceed assigned entrants.');
    const res=await demoRequest({demo:'lab',test,arm,event:'readout',counts:counts.map(x=>({n:x.n,s:x.s}))});
    const pct=(x,n)=>n?(100*x/n).toFixed(1)+'%':'—',cash=(x,n)=>n?'$'+(x/n).toFixed(2):'—';
    readout='<div class="lab-table-wrap"><table><thead><tr><th>Arm</th><th>Immediate save rate</th><th>Paid renewal rate</th><th>Renewal lift vs A</th><th>Contribution / entrant</th><th>Complaint rate</th></tr></thead><tbody>'+counts.map((x,i)=>'<tr><td>'+arms[i]+'</td><td>'+pct(x.saves,x.n)+'</td><td>'+pct(x.s,x.n)+'</td><td>'+(i&&res.rates[i]!==null&&res.rates[0]!==null?((res.rates[i]-res.rates[0])*100).toFixed(1)+' pp':'—')+'</td><td>'+cash(x.revenue-x.cost,x.n)+'</td><td>'+pct(x.complaints,x.n)+'</td></tr>').join('')+'</tbody></table></div><p class="tiny">Revenue less entered incremental costs, not full margin. Hypothetical data only.</p>';status.innerHTML=readout;return
   }
   const response=await demoRequest({demo:'functional-lab',test,arm,scenario,history,action});
   history=response.history;query='';
   if(response.view.outcome)logs.push({arm,scenario,outcome:response.view.outcome,steps:response.view.steps});
   render();find('live')?.querySelector('h3')?.focus({preventScroll:true});
  }catch(err){status.textContent='Unable to complete action: '+err.message}finally{busy=false;controls.forEach(c=>c.disabled=false)}
 });
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&full&&!busy){e.preventDefault();closeFull()}});
 render();
}
})().catch(err=>{document.querySelectorAll('[data-experiment]').forEach(el=>{if(!el.classList.contains('experiment-lab'))el.innerHTML='<p role="alert">Prototype unavailable. Reload to retry.</p>'});console.error(err)});
