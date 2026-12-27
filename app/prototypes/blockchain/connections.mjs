import { GRAPH } from './wallet-engine.mjs';
import { START } from '../metrics/metrics.mjs';

const addr=value=>typeof value==='string'&&/^0x[0-9a-f]{40}$/i.test(value);
const term=value=>typeof value==='string'&&/^0x[0-9a-f]{64}$/i.test(value);
const norm=value=>value.toLowerCase();
const amount=value=>typeof value==='string'&&/^\d{1,78}$/.test(value);
const positive=value=>amount(value)&&BigInt(value)>0n;
const quote=JSON.stringify;
const zero='0x'+'0'.repeat(40);
export const graphRequest=async query=>{
  const response=await fetch(GRAPH,{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({query}),signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw Error('HTTP '+response.status);
  return response.json();
};
function validWindow(cutoff){
  const end=Date.parse(cutoff);
  if(!(end>Date.parse(START)&&end<=Math.min(Date.now(),Date.parse('2027-01-01'))))throw Error('Invalid cutoff');
}
// Runs a task over every batch, a few batches at a time.
async function eachLimited(items,limit,task){
  let next=0;
  await Promise.all(Array.from({length:Math.min(limit,items.length)},async()=>{while(next<items.length)await task(items[next++]);}));
}
export async function retrieveConnections(history,{request=graphRequest,maxTerms=1000,chunkSize=25,pageSize=50,maxPages=100,strict=false}={}){
  const {address,cutoff,streams}=history;
  if(!addr(address))throw Error('Invalid wallet');
  validWindow(cutoff);
  for(const value of [maxTerms,chunkSize,pageSize,maxPages])if(!Number.isSafeInteger(value)||value<1)throw Error('Invalid limits');
  if(pageSize>100||chunkSize>100)throw Error('Invalid limits');
  const own=norm(address);
  const owned=new Set([...streams.atoms.rows,...streams.triples.rows].map(row=>row.term_id).filter(term).map(norm));
  const supported=new Set(streams.deposits.rows.filter(row=>positive(row.assets_after_fees)&&term(row.term_id))
    .map(row=>norm(row.term_id)));
  const chunks=ids=>{
    const array=[...ids].sort().slice(0,maxTerms);
    return Array.from({length:Math.ceil(array.length/chunkSize)},(_,i)=>array.slice(i*chunkSize,(i+1)*chunkSize));
  };
  const creators=new Map(),incoming=new Map(),edges=[],issues=[];
  if(owned.size>maxTerms||supported.size>maxTerms)issues.push('term_cap');
  await eachLimited(chunks(supported),4,async ids=>{
    try{
      const result=await request(`{atoms(where:{term_id:{_in:${quote(ids)}}},limit:${ids.length}){term_id creator_id} triples(where:{term_id:{_in:${quote(ids)}}},limit:${ids.length}){term_id creator_id}}`);
      if(result.errors?.length||!Array.isArray(result.data?.atoms)||!Array.isArray(result.data?.triples))throw Error('GraphQL error');
      const batch=[...result.data.atoms,...result.data.triples];
      if(batch.some(row=>!term(row?.term_id)||!ids.includes(norm(row.term_id))||!addr(row.creator_id)))throw Error('Invalid creator record');
      for(const row of batch){
        const id=norm(row.term_id), creator=norm(row.creator_id);
        if(creators.has(id)&&creators.get(id)!==creator){creators.set(id,null);issues.push('conflicting_creator');}
        else if(!creators.has(id))creators.set(id,creator);
      }
    }catch(error){issues.push('creator_lookup: '+error.message);}
  });
  for(const [id,creator] of creators)if(creator&&creator!==own&&creator!==zero)
    edges.push({kind:'supported_creator_term',termId:id,wallet:creator});

  let pages=0;
  await eachLimited(chunks(owned),4,async ids=>{
    let cursor=null,exhausted=false;
    try{
      while(pages<maxPages){
        pages++;
        const result=await request(`{deposits(where:{term_id:{_in:${quote(ids)}},created_at:{_gte:${quote(START)},_lt:${quote(cutoff)}}${cursor?',id:{_gt:'+quote(cursor)+'}':''}},order_by:{id:asc},limit:${pageSize}){id term_id sender_id created_at assets_after_fees}}`);
        const rows=result.data?.deposits;
        if(result.errors?.length||!Array.isArray(rows)||rows.length>pageSize)throw Error('Invalid deposit page');
        if(!rows.length){exhausted=true;break;}
        let last=cursor;
        for(const row of rows){
          const ts=Date.parse(row?.created_at);
          if(typeof row?.id!=='string'||!row.id||(strict&&!/^0x[0-9a-f]{64}-\d+$/i.test(row.id))||
            (last!==null&&row.id<=last)||incoming.has(row.id.toLowerCase())||!term(row.term_id)||
            !ids.includes(norm(row.term_id))||!addr(row.sender_id)||!amount(row.assets_after_fees)||
            !(ts>=Date.parse(START)&&ts<Date.parse(cutoff)))throw Error('Invalid or duplicate deposit');
          last=row.id;
        }
        for(const row of rows)if(positive(row.assets_after_fees)&&norm(row.sender_id)!==own&&norm(row.sender_id)!==zero)
          incoming.set(row.id.toLowerCase(),row);
        cursor=last;
      }
    }catch(error){issues.push('incoming_lookup: '+error.message);}
    if(!exhausted)issues.push('incoming_not_exhausted');
  });
  const supporters=new Set(),incomingTerms=new Set();
  let assets=0n;
  for(const row of incoming.values()){
    supporters.add(norm(row.sender_id));incomingTerms.add(norm(row.term_id));assets+=BigInt(row.assets_after_fees);
    edges.push({kind:'received_deposit',termId:norm(row.term_id),wallet:norm(row.sender_id),eventId:row.id});
  }
  const creationExhausted=['atoms','triples'].every(name=>streams[name].status==='exhausted');
  const depositsExhausted=streams.deposits.status==='exhausted';
  const unmatched=[...supported].filter(id=>!creators.get(id)).length;
  const incomingKnown=incoming.size>0||(creationExhausted&&!issues.some(flag=>flag.startsWith('incoming')||flag==='term_cap'));
  const linkedCreators=new Set(edges.filter(edge=>edge.kind==='supported_creator_term').map(edge=>edge.wallet));
  const outgoingKnown=linkedCreators.size>0||(depositsExhausted&&unmatched===0);
  return {coverage:'partial',scope:'Observed V1 terms created in 2026, positive sender deposits in 2026, direct term matches',
    issues,unresolvedSupportedTerms:unmatched,metrics:{observedOtherCreators:outgoingKnown?linkedCreators.size:null,
      observedOtherDepositors:incomingKnown?supporters.size:null,createdTermsReceivingDeposits:incomingKnown?incomingTerms.size:null,
      otherDepositsAfterFeesBaseUnits:incomingKnown?assets.toString():null},edges};
}
export async function retrieveEcosystemCounts(cutoff,{request=graphRequest,start=START}={}){
  validWindow(cutoff);
  if(!(Date.parse(start)>=Date.parse(START)&&Date.parse(start)<Date.parse(cutoff)))throw Error('Invalid aggregate start');
  const output={startInclusive:start,endExclusive:cutoff,coverage:'partial',
    scope:'V1 index aggregate rows, not chain-wide transactions or unique wallets',metrics:{},issues:[]};
  for(const name of ['atoms','triples','deposits','redemptions']){
    try{
      const result=await request(`{${name}_aggregate(where:{created_at:{_gte:${quote(start)},_lt:${quote(cutoff)}}}){aggregate{count}}}`);
      const count=result.data?.[name+'_aggregate']?.aggregate?.count;
      if(result.errors?.length||!Number.isSafeInteger(count)||count<0)throw Error('Invalid aggregate');
      output.metrics[name+'Rows']=count;
    }catch(error){output.metrics[name+'Rows']=null;output.issues.push(name+': '+error.message);}
  }
  return output;
}
