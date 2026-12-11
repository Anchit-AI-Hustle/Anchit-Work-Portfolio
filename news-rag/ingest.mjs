// Import only editorially approved exports; no crawling or paywall bypass.
import fs from 'node:fs/promises';
import crypto from 'node:crypto';
const map={et:['76339fbb-7714-448f-99f1-6909ba5a7e52','economictimes.indiatimes.com'],toi:['c350bb4f-79ff-4ea2-934b-70e945376a98','timesofindia.indiatimes.com'],health:['a839d333-b3da-47b5-bcfe-535230428f90','timeshealthplus.com'],marathon:['8e026494-cbae-4683-b0e3-07d533779d12','timeshealthplus.com']};
const [brand,file]=process.argv.slice(2);
if(!Object.hasOwn(map,brand)||!file)throw Error('Usage: node ingest.mjs BRAND approved-export.json');
const {CLOUDFLARE_ACCOUNT_ID:account,CLOUDFLARE_API_TOKEN:token}=process.env;
if(!account||!token)throw Error('Set scoped Cloudflare account and D1 write credentials in environment');
const [db,domain]=map[brand], records=JSON.parse(await fs.readFile(file,'utf8'));
if(!Array.isArray(records))throw Error('Expected an array of approved records');
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
const valid=records.map(r=>{const u=new URL(r.url);if(u.protocol!=='https:'||u.hostname!==domain||u.username||u.password||u.port||((brand==='health'||brand==='marathon')&&(brand==='marathon'?!u.pathname.startsWith('/times-events/'):u.pathname.startsWith('/times-events/'))))throw Error('Invalid source domain or scope');
if(r.approved_for_answers!==true||r.access!=='public'||!r.rights_reference||typeof r.title!=='string'||!r.title.trim()||typeof r.text!=='string'||r.text.trim().length<30||r.text.length>500000||!r.updated_at||!Number.isFinite(Date.parse(r.updated_at)))throw Error('Invalid or unapproved record');
u.hash='';return {...r,url:u.href,id:hash(u.href),updated_at:new Date(r.updated_at).toISOString()};});
async function sql(statements){const res=await fetch('https://api.cloudflare.com/client/v4/accounts/'+encodeURIComponent(account)+'/d1/database/'+db+'/query',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(statements)});const j=await res.json();if(!res.ok||!j.success||j.result?.some(x=>!x.success))throw Error('D1 import failed: '+res.status);return j.result;}
for(const r of valid){const words=r.text.trim().split(/\s+/);const chunks=[];for(let i=0;i<words.length;i+=160){chunks.push(words.slice(i,i+200).join(' '));if(i+200>=words.length)break;}
if(chunks.length>450)throw Error('Record exceeds batch limit');const stm=[{sql:'DELETE FROM chunk_search WHERE chunk_id IN (SELECT id FROM chunks WHERE article_id=?)',params:[r.id]},{sql:'DELETE FROM chunks WHERE article_id=?',params:[r.id]},{sql:'INSERT INTO articles(id,url,title,section,published_at,updated_at,access,approved_for_answers) VALUES(?,?,?,?,?,?,?,1) ON CONFLICT(id) DO UPDATE SET title=excluded.title,section=excluded.section,published_at=excluded.published_at,updated_at=excluded.updated_at,access=excluded.access,approved_for_answers=1',params:[r.id,r.url,r.title,r.section||null,r.published_at||null,r.updated_at,r.access]}];
for(const [i,t] of chunks.entries()){const id=r.id+':'+i;stm.push({sql:'INSERT INTO chunks(id,article_id,ordinal,text) VALUES(?,?,?,?)',params:[id,r.id,i,t]},{sql:'INSERT INTO chunk_search(chunk_id,text) VALUES(?,?)',params:[id,t]});}await sql(stm);console.log('Imported',r.id,chunks.length);}
console.log('Approved records imported:',valid.length);
