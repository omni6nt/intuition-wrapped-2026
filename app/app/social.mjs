export const socialPolicy=Object.freeze({enabled:false,reason:'no_certified_zero_cost_provider',version:'social-policy-1'});
export const relevanceVersion='intuition-relevance-1';
export function normalizeX(input){
 if(typeof input!=='string')return null;
 const value=input.trim().replace(/^@/,'');
 return /^[a-z0-9_]{1,15}$/i.test(value)?value.toLowerCase():null;
}
const names=/\b(?:trustbonding|multivault|inturank|intuition box|intuition protocol|intuition knowledge graph)\b/i;
const tags=/(?:^|[^a-z0-9_])(?:@0xintuition|#intuitionprotocol|#trustbonding)\b/i;
export function normalizeRelevantPosts(records,{start,cutoff}){
 const first=Date.parse(start),end=Date.parse(cutoff);
 if(!Number.isFinite(first)||!Number.isFinite(end)||first>=end)return [];
 const seen=new Set(), output=[];
 for(const post of records){
  if(typeof post?.id!=='string'||!/^\d{1,25}$/.test(post.id)||seen.has(post.id)||typeof post.text!=='string')continue;
  const timestamp=Date.parse(post.timestamp);
  if(!Number.isFinite(timestamp)||timestamp<first||timestamp>=end)continue;
  if(!names.test(post.text)&&!tags.test(post.text)&&normalizeX(post.contextAccount??'')!=='0xintuition')continue;
  if(!['original','reply','quote','repost'].includes(post.kind))continue;
  seen.add(post.id);
  output.push({id:post.id,timestamp:new Date(timestamp).toISOString(),kind:post.kind,source:typeof post.source==='string'?post.source:'unknown'});
 }
 return output.sort((a,b)=>a.timestamp.localeCompare(b.timestamp)||a.id.localeCompare(b.id));
}
export function combinedDates(walletDates=[],socialDates=[]){
 const dates=[...new Set([...walletDates,...socialDates].filter(x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().startsWith(x)))].sort();
 const months={};let streak=0,current=0,previous=-Infinity;
 for(const date of dates){
  const day=Date.parse(date),month=date.slice(0,7);
  current=day-previous===86400000?current+1:1;streak=Math.max(streak,current);previous=day;
  months[month]=(months[month]??0)+1;
 }
 const peak=Object.keys(months).sort((a,b)=>months[b]-months[a]||a.localeCompare(b))[0]??null;
 return {dates,first:dates[0]??null,activeDays:dates.length,streak,peak,months};
}
