import { activityShape, START } from '../metrics/metrics.mjs';
export const GRAPH = 'https://mainnet.intuition.sh/v1/graphql';
export const definitions = {
 atoms: ['term_id','creator_id','term_id creator_id created_at transaction_hash'],
 triples: ['term_id','creator_id','term_id creator_id created_at transaction_hash'],
 deposits: ['id','sender_id','id sender_id receiver_id term_id curve_id created_at transaction_hash assets_after_fees'],
 redemptions: ['id','sender_id','id sender_id receiver_id term_id curve_id created_at transaction_hash assets']
};
export function formatTrust(value) {
 if(value === null) return null;
 const n=BigInt(value), s=n.toString().padStart(19,'0');
 return s.slice(0,-18)+(s.slice(-18).replace(/0+$/,'') ? '.'+s.slice(-18).replace(/0+$/,'') : '');
}
export async function retrieveWallet(address,{cutoff='2027-01-01T00:00:00Z',pageSize=50,maxPages=200,rowCap=100000,request,signal,strict=false,resume,onProgress=()=>{}}={}) {
 if(!/^0x[0-9a-f]{40}$/i.test(address)) throw Error('Invalid wallet');
 if(!(Date.parse(cutoff)>Date.parse(START)&&Date.parse(cutoff)<=Date.parse('2027-01-01'))) throw Error('Invalid cutoff');
 if(!Number.isInteger(pageSize)||pageSize<1||pageSize>100||!Number.isInteger(maxPages)||maxPages<1) throw Error('Invalid pagination');
 request ??= async query=>{const r=await fetch(GRAPH,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query}),signal:signal?AbortSignal.any([signal,AbortSignal.timeout(15000)]):AbortSignal.timeout(15000)});if(!r.ok) throw Error('HTTP '+r.status);return r.json();};
 const streams={};
 // The four streams do not depend on each other, so they load at the same time.
 await Promise.all(Object.entries(definitions).map(async([name,[key,actor,fields]])=>{
  const prior=resume?.address===address&&resume.cutoff===cutoff?resume.streams?.[name]:null;
  if(prior?.status==='exhausted'){streams[name]=prior;return;}
  let cursor=prior?.cursor??null, rows=[...(prior?.rows??[])], status='page_cap', pages=prior?.pages??0, skipped=prior?.skipped??0;
  const seen=new Set(rows.map(row=>row[key].toLowerCase()));
  if(strict&&rows.length>=rowCap){streams[name]={rows,status:'history_cap',pages,cursor,skipped};return;}
  try {for(let i=0;i<maxPages;i++) {
   if(signal?.aborted) throw Error('Cancelled');
   const limit=strict?Math.min(pageSize,rowCap-rows.length):pageSize;
   if(limit===0){status='history_cap';break;}
   const query=`{${name}(where:{${actor}:{_ilike:${JSON.stringify(address)}},created_at:{_gte:${JSON.stringify(START)},_lt:${JSON.stringify(cutoff)}}${cursor===null?'':','+key+':{_gt:'+JSON.stringify(cursor)+'}'}},order_by:{${key}:asc},limit:${limit}){${fields}}}`;
   const result=await request(query); pages++;
   const batch=result.data?.[name]; if(result.errors?.length||!Array.isArray(batch)) throw Error('GraphQL response error');
   if(batch.length>limit)throw Error('Oversized page'); if(!batch.length){status='exhausted';break;}
   const normalized=[];let read=0;
   let last=cursor;
   for(const row of batch){
    const id=row?.[key];
    const tx=row?.transaction_hash;
    const time=Date.parse(row?.created_at);
    const isFlow=key==='id';
    const amount=row?.[name==='deposits'?'assets_after_fees':'assets'];
    const validAmount=typeof amount==='string'&&/^\d{1,78}$/.test(amount);
    const idValid=typeof id==='string'&&id.length>0&&(!strict||(isFlow?/^0x[0-9a-f]{64}-\d+$/i.test(id)&&id.toLowerCase().startsWith(tx?.toLowerCase()+'-'):/^0x[0-9a-f]{64}$/i.test(id)));
    // Without a sound, increasing id the page order cannot be trusted, so stop here.
    if(!idValid||(last!==null&&id<=last)||seen.has(id.toLowerCase()))break;
    read++;last=id;
    // A record that is damaged in any other way is left out and counted. The rest still load.
    if(typeof row[actor]!=='string'||row[actor].toLowerCase()!==address.toLowerCase()||
      !(time>=Date.parse(START)&&time<Date.parse(cutoff))||typeof tx!=='string'||!/^0x[0-9a-f]{64}$/i.test(tx)||
      typeof row.term_id!=='string'||!/^0x[0-9a-f]{64}$/i.test(row.term_id)||
      (isFlow&&(!validAmount||!/^\d+$/.test(String(row.curve_id))||
        (strict&&(typeof row.curve_id!=='string'||typeof row.receiver_id!=='string'||!/^0x[0-9a-f]{40}$/i.test(row.receiver_id)))))){skipped++;continue;}
    normalized.push({...row,term_id:row.term_id.toLowerCase(),transaction_hash:tx.toLowerCase()});
   }
   if(read!==batch.length||new Set(batch.map(row=>row[key].toLowerCase())).size!==batch.length){status='invalid_page';break;}
   for(const row of batch)seen.add(row[key].toLowerCase());
   rows.push(...normalized);
   cursor=last;
   onProgress({stream:name,pages,observed:rows.length});
   if(strict&&rows.length===rowCap){status='history_cap';break;}
  }}catch(e){status=signal?.aborted?'cancelled':'source_error';streams[name]={rows,status,pages,cursor,skipped,detail:e.message};return;}
  streams[name]={rows,status,pages,cursor,skipped};
 }));
 // Keep the usual stream order, whichever finished first.
 for(const name of Object.keys(definitions)){const stream=streams[name];delete streams[name];streams[name]=stream;}
 return {address,cutoff,streams,coverage:Object.values(streams).some(s=>s.rows.length||s.status==='exhausted')?'partial':'unavailable'};
}
export function summarizeWallet(history){
 const {streams}=history;const usable=s=>s.status==='exhausted'||s.rows.length>0;
 const count=n=>usable(streams[n])?streams[n].rows.length:null;
 const rows=Object.values(streams).flatMap(s=>s.rows); const tx=new Map();
 for(const r of rows){const h=r.transaction_hash.toLowerCase();if(!tx.has(h)||Date.parse(r.created_at)<Date.parse(tx.get(h).created_at))tx.set(h,r);}
 const ordered=[...tx.values()].sort((a,b)=>Date.parse(a.created_at)-Date.parse(b.created_at)||a.transaction_hash.localeCompare(b.transaction_hash));
 const sum=(n,f)=>usable(streams[n])?streams[n].rows.reduce((a,r)=>a+BigInt(r[f]),0n).toString():null;
 const vaults=new Map();for(const r of streams.deposits.rows){const v=BigInt(r.assets_after_fees);if(v===0n)continue;const k=r.term_id+':'+r.curve_id;vaults.set(k,(vaults.get(k)??0n)+v);}
 const best=[...vaults].sort((a,b)=>a[1]===b[1]?a[0].localeCompare(b[0]):a[1]>b[1]?-1:1)[0];
 const any=Object.values(streams).some(usable);const allExhausted=Object.values(streams).every(s=>s.status==='exhausted');
 return {wallet:history.address,startInclusive:START,endExclusive:history.cutoff,coverage:history.coverage,indexedStreamsExhausted:allExhausted,scope:'V1 indexed creator and sender records; cross-version completeness unverified',streams:Object.fromEntries(Object.entries(streams).map(([k,s])=>[k,{status:s.status,pages:s.pages,observed:s.rows.length,skipped:s.skipped??0,detail:s.detail}])),metrics:{atomsCreated:count('atoms'),triplesCreated:count('triples'),uniqueIndexedTransactions:any?tx.size:null,uniqueTerms:any?new Set(rows.map(r=>r.term_id)).size:null,firstObserved:ordered[0]?{timestamp:ordered[0].created_at,transactionHash:ordered[0].transaction_hash}:null,activity:any?activityShape(ordered.map(r=>r.created_at)):null,netDepositBaseUnits:sum('deposits','assets_after_fees'),redemptionAssetsBaseUnits:sum('redemptions','assets'),positiveDepositVaults:usable(streams.deposits)?vaults.size:null,backedTerms:usable(streams.deposits)?new Set([...vaults.keys()].map(key=>key.split(':')[0])).size:null,largestObservedDepositVault:best?{vault:best[0],baseUnits:best[1].toString()}:null}};
}
