// Illustrative fixed-horizon comparisons; no subscriber data or automatic ship verdict.
export function compareRenewals(counts,baseline,mde){
 if(!Array.isArray(counts)||counts.length!==3||counts.some(x=>!x||!Number.isInteger(x.n)||!Number.isInteger(x.s)||x.n<0||x.n>1000000||x.s<0||x.s>x.n))throw Error('Invalid cohort counts');
 if(!Number.isFinite(baseline)||!Number.isFinite(mde)||baseline<=0||mde<=0||baseline+mde>=1)throw Error('Choose a baseline and improvement between 0% and 100%');
 const z=2.2414027, power=.8416212,p=baseline,q=p+mde,m=(p+q)/2;
 const sample=Math.ceil((z*Math.sqrt(2*m*(1-m))+power*Math.sqrt(p*(1-p)+q*(1-q)))**2/mde**2);
 const rates=counts.map(x=>x.n?x.s/x.n:null);
 const wilson=(s,n)=>{if(!n)return null;const p=s/n,d=1+z*z/n,c=(p+z*z/(2*n))/d,w=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d;return [Math.max(0,c-w),Math.min(1,c+w)]};
 const intervals=counts.map(x=>wilson(x.s,x.n));
 const comparisons=counts.map((x,i)=>{if(!i||!x.n||!counts[0].n)return null;const a=rates[0],b=rates[i],aa=intervals[0],bb=intervals[i],lift=b-a;return {lift,lower:Math.max(-1,lift-Math.hypot(b-bb[0],aa[1]-a)),upper:Math.min(1,lift+Math.hypot(bb[1]-b,a-aa[0])),plannedSampleMet:x.n>=sample&&counts[0].n>=sample}});
 return {rates,comparisons,sample,method:'Two control comparisons; Bonferroni-adjusted 97.5% Newcombe-Wilson intervals, approximate 80% power planning.'};
}
