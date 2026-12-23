import assert from 'node:assert/strict';
import {readFile,stat} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const ROOT=fileURLToPath(new URL('../',import.meta.url));
const read=(p)=>readFile(join(ROOT,p),'utf8');
const html=await read('index.html');
const hub=(html.match(/<section class="view" id="view-case-studies"[\s\S]*?<\/section>/)||[])[0];
assert(hub,'Dedicated Case Studies view missing');
assert(html.includes('href="#case-studies" data-view="case-studies" aria-label="Case Studies"'),'Sidebar navigation missing');
assert(html.includes("'experience','case-studies','projects'"),'SPA route is not registered');
assert(html.includes("case-studies': 'Case Studies'"),'Narration/view label missing');
assert(!html.includes('href="/radio-mirchi-interview-prep"'),'Interview prep must stay out of main portfolio links');
const routes=[
  ['MakeMyTrip','/building-next/mmt-case-study','building-next/mmt-case-study.html'],
  ['Radio Mirchi','/radio-mirchi/','radio-mirchi/index.html'],
  ['Gaana','/gaana-study/','gaana-study/index.html'],
  ['Emergence AI','/emergence-ai-study/','emergence-ai-study/index.html'],
  ['The Economic Times','/ET_Study','ET_Study/index.html'],
  ['Times Health+','/TimesHealth_Study','TimesHealth_Study/index.html'],
  ['PhysicsWallah','/pw-study','pw-study/index.html'],
  ['Lenskart','/lenskart-study','lenskart-study/index.html'],
  ['Amar Ujala','/amar-ujala/study','amar-ujala/study.html'],
  ['Medanta Digital','/medanta-study','medanta-study/index.html'],
  ['Careers360','/careers360-study/','careers360-study/index.html']
];
assert.equal((hub.match(/class="case-studies-card"/g)||[]).length,routes.length,'One card per listed study');
for(const [brand,route,file] of routes){
 assert(hub.includes(brand),'Brand missing: '+brand);
 assert(hub.includes('href="'+route+'"'),'Route missing: '+route);
 assert((await stat(join(ROOT,file))).isFile(),'Study entry missing: '+file);
}
for(const url of ['/radio-mirchi/platforms#gaana-ios-audit','/radio-mirchi/digital#india-own-app','/radio-mirchi/plan#gaana-90','/radio-mirchi/lab'])
 assert(hub.includes('href="'+url+'"'),'Related Mirchi chapter link missing: '+url);
const medanta=await read('medanta-study/index.html');
for(const id of ['presentation-deck','physical-demo','ai-consultation','leadership-plan']){
 assert(hub.includes('href="/medanta-study#'+id+'"'),'Medanta deep link missing: '+id);
 assert(medanta.includes('id="'+id+'"'),'Medanta destination missing: '+id);
}
assert(medanta.includes('href="#presentation-deck"'),'Presentation deck navigation missing');
assert(hub.includes('independent research and product proposals'),'Studies must be clearly independent');
const prep=await read('radio-mirchi-interview-prep.html');
for(const id of ['executive-pitch','walkthrough','bar-raiser','metric-tree'])assert(prep.includes('id="'+id+'"'),'Interview prep missing '+id);
const study=await read('radio-mirchi/plan.html');
assert(study.includes('id="gaana-90"')&&study.includes('What I would do in the first 90 days'),'Case study plan needs the four-stage work');
console.log('PASS: '+routes.length+' brand studies, independent-research disclaimer, sidebar routing, deep links and interview guide.');

// Both independent studies must ship the evidence, branded slide deck and source links.
const cfg=JSON.parse(await read('vercel.json'));
for(const [slug,brand,host] of [['gaana-study','Gaana','https://play-lh.googleusercontent.com'],['emergence-ai-study','Emergence AI','https://images.squarespace-cdn.com']]){
 const page=await read(slug+'/index.html'), deck=await read(slug+'/presentation.html');
 for(const h of [page,deck]){
  assert.equal((h.match(/<article class="slide /g)||[]).length,10,brand+' slide count');
  assert.equal((h.match(/class="slide-logo/g)||[]).length,10,brand+' slide logos');
  assert(h.includes('rel="icon"')&&h.includes('requestFullscreen')&&h.includes('window.print()'),brand+' presentation controls and icon');
  assert(h.includes('class="slide-visual"')&&h.includes('class="slide-video-link"'),brand+' evidence in slides');
 }
 assert(page.includes('id="product-media"')&&page.includes('class="chapter-icon"'),brand+' media gallery and navigation icons');
 assert.equal((page.match(/<button type="button" data-video=/g)||[]).length,2,brand+' videos');
 const csp=cfg.headers.find(r=>r.source==='/'+slug+'/(.*)').headers.find(h=>h.key==='Content-Security-Policy').value;
 assert(csp.includes(host)&&csp.includes('https://www.youtube-nocookie.com'),brand+' media CSP');
}
for(const f of ['img_3380.webp','img_3381.webp','img_3382.webp']){
 const s=await read('gaana-study/'+f); assert(s.startsWith('RIFF')&&s.slice(0,40).includes('WEBPVP8'),'Audit image '+f);
}
console.log('PASS: both independent branded presentations, evidence, media permissions and recovered screenshots.');

// Interview workbooks are unlisted, independently reachable, and never advertised.
const interviews=['gaana','emergence-ai','careers360','medanta','pw','lenskart','amar-ujala','et','times-health','radio-mirchi'];
const manifest=await read('scripts/build-www.mjs');
for(const slug of interviews){
 const route=slug+'-interview',page=await read(route+'.html');
 assert(manifest.includes("'"+route+".html',"),route+' not in build');
 assert(page.includes('name="robots" content="noindex,nofollow,noarchive"'),route+' indexing');
 assert(!/<nav\\b/i.test(page),route+' must be standalone');
 for(const id of ['orientation','case-pitch','questions','stories','first-90','mock','ask','sources'])assert(page.includes('id="'+id+'"'),route+' missing '+id);
 for(const f of ['index.html','sitemap.xml','llms.txt','robots.txt'])assert(!(await read(f)).includes('/'+route+'"')&&!(await read(f)).includes('/'+route+'</loc>'),route+' advertised from '+f);
}
const emergenceInterview=await read('emergence-ai-interview.html');
for(const phrase of ['Bernd Schoner','Product Owner, India','id="work-sample"','No independently verified prior Product Owner candidate questions found'])assert(emergenceInterview.includes(phrase),'Emergence interview missing '+phrase);
console.log('PASS: ten unlisted interview workbooks and role-specific Emergence preparation.');
