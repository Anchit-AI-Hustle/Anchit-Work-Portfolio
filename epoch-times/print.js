(()=>{'use strict';
const answers=document.getElementById('print-answers'), status=document.getElementById('print-status'), button=document.getElementById('print-pdf'), retry=document.getElementById('print-retry');
const allowed=new Set(['DIV','P','H2','H3','H4','B','STRONG','EM','I','OL','UL','LI','SECTION','ARTICLE','SPAN','FIGURE','FIGCAPTION','A','IMG','BR']);
function clean(node){
 if(node.nodeType===Node.TEXT_NODE)return document.createTextNode(node.nodeValue);
 if(node.nodeType!==Node.ELEMENT_NODE||!allowed.has(node.tagName))return null;
 if(node.matches('.interactive,.reader-guide,.print-only,.nav-bottom,.route-top'))return null;
 const el=document.createElement(node.tagName.toLowerCase());
 for(const k of ['class','alt','title'])if(node.hasAttribute(k))el.setAttribute(k,node.getAttribute(k));
 if(node.tagName==='A'||node.tagName==='IMG'){const k=node.tagName==='A'?'href':'src',raw=node.getAttribute(k);if(raw){const u=new URL(raw,location.origin);if(u.origin===location.origin&&u.pathname.startsWith('/epoch-times/'))el.setAttribute(k,u.pathname);}}
 if(node.tagName==='IMG'){el.loading='eager';el.decoding='async';}
 for(const child of node.childNodes){const c=clean(child);if(c)el.append(c)}
 return el;
}
async function load(){
 button.disabled=true;retry.hidden=true;status.hidden=false;status.textContent='Loading all six answers and evidence…';answers.replaceChildren();
 try{
 const pages=await Promise.all(Array.from({length:6},async(_,i)=>{
  const n=i+1,res=await fetch('/epoch-times/q'+n+'.html',{cache:'no-cache'});if(!res.ok)throw Error('Question '+n+' could not load');
  const doc=new DOMParser().parseFromString(await res.text(),'text/html'),source=doc.querySelector('section.page#q'+n);
  if(!source||!source.querySelector('.answer'))throw Error('Question '+n+' is incomplete');
  const section=document.createElement('section');section.className='print-question';section.id='q'+n;
  const blocks=[source.querySelector('h2'),source.querySelector('.question'),...source.querySelectorAll('.answer,.journey-explainer,figure.single'),...(n===1?[source.querySelector(':scope > p.note')]:[])].filter(Boolean);
  for(const block of blocks){const c=clean(block);if(c)section.append(c)}
  return section;
 }));
 answers.append(...pages);
 await Promise.all([...answers.querySelectorAll('img')].map(async img=>{if(typeof img.decode==='function')await img.decode();else if(!img.complete)await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject});if(!img.naturalWidth)throw Error('An evidence image could not load')}));
 status.hidden=true;button.disabled=false;
 }catch(error){answers.replaceChildren();status.textContent='Unable to load the complete assignment and its evidence. Retry, or return to the HTML assignment.';retry.hidden=false;console.warn(error)}
}
button.addEventListener('click',()=>window.print());retry.addEventListener('click',load);load();
})();