export const bondingExplorer='https://explorer.intuition.systems/api';
const proxy='0x635bbd1367b66e7b16a21d6e5a63c812ffc00617';
const reward='0x9310ccfcb8de723f578a9e4282ea9f521f05ae40dc08f3068dfad528a65ee3c7';
const first=10007923, last=12599295;
const windowCutoff='2026-12-17T00:00:00Z';
const blockMinimum=1793122862;
const hex=(str,max=64)=>typeof str==='string'&&str.length<=max+2&&/^0x[0-9a-f]+$/i.test(str);
export async function readBondingClaims(wallet,{signal,fetcher=fetch,cutoff}={}){
  if(!/^0x[a-f0-9]{40}$/i.test(wallet)||cutoff!==windowCutoff)return null;
  const claimant='0x'+wallet.slice(2).toLowerCase().padStart(64,'0');
  const url=new URL(bondingExplorer);
  url.search=new URLSearchParams({module:'logs',action:'getLogs',fromBlock:String(first),toBlock:String(last),
    address:proxy,topic0:reward,topic1:claimant,topic0_1_opr:'and',page:'1',offset:'20'});
  try{
    const budget=AbortSignal.timeout(8000);
    const response=await fetcher(url,{signal:signal?AbortSignal.any([budget,signal]):budget,referrerPolicy:'no-referrer'});
    if(!response.ok)return null;
    const body=await response.json();
    const rows=body.result;
    if(body.status!=='1'||!Array.isArray(rows)||!rows.length||rows.length>20)return null;
    const seen=new Set();
    let paid=0n;
    for(const row of rows){
      const block=Number(row.blockNumber), timestamp=Number(row.timeStamp), index=Number(row.logIndex);
      if(typeof row.address!=='string'||row.address.toLowerCase()!==proxy||row.topics?.length!==3||
        row.topics[0]?.toLowerCase()!==reward||row.topics[1]?.toLowerCase()!==claimant||
        typeof row.topics[2]!=='string'||!/^0x0{24}[0-9a-f]{40}$/i.test(row.topics[2])||
        !hex(row.data)||row.data.length!==66||!hex(row.transactionHash)||row.transactionHash.length!==66||
        !hex(row.blockNumber)||!hex(row.timeStamp)||!hex(row.logIndex)||!Number.isSafeInteger(index)||
        !Number.isSafeInteger(block)||block<first||block>last||!Number.isSafeInteger(timestamp)||
        timestamp<blockMinimum||timestamp>=Date.parse(windowCutoff)/1000)return null;
      const key=row.transactionHash.toLowerCase()+':'+index;
      if(seen.has(key))return null;
      seen.add(key);paid+=BigInt(row.data);
    }
    return {status:'observed',coverage:'partial',source:bondingExplorer,scope:'RewardsClaimed events from the October 27 implementation onward',
      startBlock:first,endBlockInclusive:last,endExclusive:windowCutoff,events:seen.size,baseUnits:paid.toString()};
  }catch{return null;}
}
