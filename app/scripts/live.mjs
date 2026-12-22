import { readFile } from 'node:fs/promises';
import { generateWrapped } from '../app/engine.mjs';
import { retrieveEcosystemCounts } from '../prototypes/blockchain/connections.mjs';
import { GRAPH } from '../prototypes/blockchain/wallet-engine.mjs';
import { edition } from '../app/edition.mjs';
const rpc='https://rpc.intuition.systems/http';
const explorer='https://explorer.intuition.systems/api';
const evidence=JSON.parse((await readFile(new URL('../evidence/indexer-probe.json',import.meta.url),'utf8')).replace(/^\ufeff/,''));
const primary=evidence.wallet;
const utc=process.argv[2]||edition.cutoff;
const origin='http://127.0.0.1:4173';
const output={asOf:new Date().toISOString(),cutoff:utc,origin};
async function probe(url,options={}){
  const start=Date.now();
  try{
    const response=await fetch(url,{...options,signal:AbortSignal.timeout(17000)});
    const body=await response.text();
    let data;
    try{data=JSON.parse(body)}catch{data=body.slice(0,160)}
    return {url,status:response.status,elapsedMs:Date.now()-start,bytes:Buffer.byteLength(body),
      origin:response.headers.get('access-control-allow-origin'),methods:response.headers.get('access-control-allow-methods'),
      headers:response.headers.get('access-control-allow-headers'),data};
  }catch(error){return {url,error:error.cause?.code??error.message};}
}
function call(method,params){
  return probe(rpc,{method:'POST',headers:{'Content-Type':'application/json',Origin:origin},
    body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})});
}
async function cmp(){
  const witness=evidence['2026-12-01'].value.data.deposits[0];
  const receipt=await call('eth_getTransactionReceipt',[witness.transaction_hash]);
  const matching=receipt.data?.result?.logs?.find(log=>Number(log.logIndex)===Number(witness.id.split('-').at(-1)));
  return {indexed:witness,rpcStatus:receipt.status,rpcBlock:receipt.data?.result?.blockNumber,matching:matching??null};
}
const bonding='0x635bbd1367b66e7b16a21d6e5a63c812ffc00617';
const topic='0x9310ccfcb8de723f578a9e4282ea9f521f05ae40dc08f3068dfad528a65ee3c7';
const options={method:'OPTIONS',headers:{Origin:origin,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type'}};
const claimUrl=new URL(explorer);claimUrl.search=new URLSearchParams({module:'logs',action:'getLogs',fromBlock:'156025',
  toBlock:'12599295',address:bonding,topic0:topic,topic1:'0x'+primary.slice(2).padStart(64,'0'),topic0_1_opr:'and',page:'1',offset:'20'});
const [graphPreflight,rpcPreflight,chain,comparison,claims,counts]=await Promise.all([
  probe(GRAPH,options),probe(rpc,options),call('eth_chainId',[]),cmp(),probe(claimUrl),retrieveEcosystemCounts(utc),
]);
Object.assign(output,{graphPreflight,rpcPreflight,chain,comparison,claims,counts});
if(Array.isArray(claims.data?.result)){
  const sample=claims.data.result[0];
  if(sample){
    const claimReceipt=await call('eth_getTransactionReceipt',[sample.transactionHash]);
    const matched=claimReceipt.data?.result?.logs?.find(log=>Number(log.logIndex)===Number(sample.logIndex));
    output.claimCrossCheck={rpcStatus:claimReceipt.status,matching:matched??null};
  }
}
const cases=[
  ['observed',primary],
  ['creator',evidence['2026-01-01'].value.data.atoms[0].creator_id],
  ['sparse',evidence['2026-06-01'].value.data.deposits[0].sender_id],
  ['zero-address','0x'+'0'.repeat(40)],
  ['test-invalid','bad-wallet'],
];
output.wallets={};
for(const [label,address] of cases){
  try{
    const result=await generateWrapped(address,{cutoff:utc,useCache:false});
    output.wallets[label]={status:result.status,coverage:result.coverage,provenance:result.provenance,
      issues:result.issues,wallet:result.wallet,connections:{metrics:result.connections?.metrics,issues:result.connections?.issues}};
  }catch(error){output.wallets[label]={error:error.message};}
}
console.log(JSON.stringify(output,null,2));
