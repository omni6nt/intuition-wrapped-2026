import {normalizeHandle,socialMetrics,START} from '../metrics/metrics.mjs';
// No network provider enabled by default; injected providers must be independently approved.
export async function getSocialWrapped(username,{provider,cutoff,roster,eligibleContextIds}={}){
 const handle=typeof username==='string'?normalizeHandle(username):null;
 if(!handle)throw Error('Invalid X username');
 if(!Number.isFinite(Date.parse(cutoff))||Date.parse(cutoff)<=Date.parse(START)||Date.parse(cutoff)>Math.min(Date.now(),Date.parse('2027-01-01T00:00:00Z')))throw Error('Invalid reporting cutoff');
 const unavailable=reason=>({coverage:'unavailable',metrics:null,reason,handle});
 if(!provider)return unavailable('integration_deferred');
 try{
 const data=await provider.retrieve({handle,start:START,cutoff});
 if(data?.coverage==='unavailable')return unavailable('provider_unavailable');
 if(!data?.authorId||!Array.isArray(data.posts)||!['complete','partial'].includes(data.coverage))return unavailable('invalid_provider_response');
 // Until independent source coverage is established, retrieved results remain partial.
 const result=socialMetrics(data.posts,{authorId:data.authorId,coverage:'partial',roster,eligibleContextIds,cutoff});
 const m=result.metrics;
 m.firstQuarterActiveDays=m.genesis&&m.genesis.date<'2026-04-01'?1:null;
 return {...result,handle,source:provider.name??'unspecified',start:START,cutoff};
 }catch{return unavailable('provider_failed');}
}
