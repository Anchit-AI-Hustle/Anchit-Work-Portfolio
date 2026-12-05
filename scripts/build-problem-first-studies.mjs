import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
const paths={'gaana':'gaana-study/index.html','emergence-ai':'emergence-ai-study/index.html','careers360':'careers360-study/index.html','medanta':'medanta-study/index.html','pw':'pw-study/index.html','lenskart':'lenskart-study/index.html','amar-ujala':'amar-ujala/study.html','et':'ET_Study/index.html','times-health':'TimesHealth_Study/index.html','radio-mirchi':'radio-mirchi/index.html'};
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
export async function buildProblemFirstStudies(www,root){
 const data=JSON.parse(await readFile(join(root,'scripts/interview-problem-first.json'),'utf8'));
 const labels=['Problem to validate','Impact type and scale','Root-cause analysis','Conditional solution and alternatives','Test the original problem and business outcome'];
 for(const [slug,path] of Object.entries(paths)){
  const [source,evidence,cases]=data[slug],file=join(www,path);
  const html=await readFile(file,'utf8');
  if(html.includes('id="pm-diagnosis"')||!/<main\b[^>]*>/i.test(html))throw Error(path+' invalid diagnosis insertion');
  const cards=cases.map((v,i)=>'<article class="pm-case"><h3>'+esc(v[0])+'</h3><div class="pm-step"><strong>'+labels[0]+'</strong><p>'+esc(v[0])+'. This is a hypothesis to investigate, not a confirmed internal defect.</p></div><div class="pm-step"><strong>'+labels[1]+'</strong><p>'+esc(v[1])+'. '+esc(v[2])+'</p></div>'+v.slice(3).map((s,j)=>'<div class="pm-step"><strong>'+labels[j+2]+'</strong><p>'+esc(s)+'</p></div>').join('')+'</article>').join('');
  const section='<section class="block pm-diagnosis" id="pm-diagnosis" aria-labelledby="pm-diagnosis-title"><h2 id="pm-diagnosis-title">Problem first: what is worth solving?</h2><p><strong>Existing product evidence:</strong> '+esc(evidence)+' <a href="'+esc(source)+'" target="_blank" rel="noopener noreferrer">Official product source</a>.</p><p><strong>Evidence boundary:</strong> The scenarios and example baselines below are illustrative, not confidential or measured company KPIs. Recommendations further down this study are conditional until discovery validates the problem, its scale and its root cause.</p>'+cards+'</section>';
  const style='<style id="pm-diagnosis-style">.pm-diagnosis{margin:24px auto;max-width:1100px;width:100%;padding:clamp(16px,3vw,32px);box-sizing:border-box;border:1px solid currentColor;border-radius:12px}.pm-diagnosis h2{font-size:clamp(23px,3vw,32px);line-height:1.25;margin:0 0 16px}.pm-diagnosis h3{font-size:clamp(18px,2vw,24px);line-height:1.35;margin:0 0 12px}.pm-diagnosis p{max-width:76ch;line-height:1.65;margin:6px 0 14px;overflow-wrap:anywhere}.pm-case{padding:20px 0;border-top:1px solid currentColor}.pm-case:last-child{padding-bottom:0}.pm-step{padding:7px 0}.pm-step strong{font-size:15px;font-weight:700}.pm-step p{margin:5px 0 12px}.pm-diagnosis a{text-decoration:underline}@media(max-width:600px){.pm-diagnosis{margin:12px 0;padding:16px}.pm-case{padding:14px 0}}</style>';
  const sectionMarkers={pw:'<!-- problem-first:findings -->',lenskart:'<!-- problem-first:lenskart-problem -->',et:'<!-- problem-first:times-priorities -->','times-health':'<!-- problem-first:times-priorities -->'};
  const marker=sectionMarkers[slug];
  const output=html.replace(/<\/head>/i,style+'</head>');
  if(marker&&output.split(marker).length!==2)throw Error(path+' missing unique diagnosis insertion marker');
  await writeFile(file,marker
    ? output.replace(marker,()=>section)
    : output.replace(/<main\b[^>]*>/i,m=>m+section),'utf8');
 }
 return Object.keys(paths).length;
}
