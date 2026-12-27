// Runs the site's own wallet retrieval and reports how each data stream loaded.
// Usage: node scripts/check-wallet.mjs 0xYourPublicAddress
import {retrieveWallet,summarizeWallet,definitions} from '../prototypes/blockchain/wallet-engine.mjs';
import {graphBudget} from '../app/engine.mjs';
import {edition} from '../app/edition.mjs';

const address=(process.argv[2]??'').trim().toLowerCase();
if(!/^0x[0-9a-f]{40}$/.test(address)){console.log('Add your public wallet address after the script name.');process.exit(1);}

const problems=[],samples={};
const watched=async(url,options)=>{
  const response=await fetch(url,options);
  const body=await response.clone().json().catch(()=>null);
  if(!response.ok||body?.errors)problems.push('HTTP '+response.status+' '+JSON.stringify(body?.errors??'').slice(0,300));
  for(const name of Object.keys(definitions))if(body?.data?.[name]?.[0])samples[name]??=body.data[name][0];
  return response;
};
const budget=graphBudget({fetcher:watched});
const started=Date.now();
const raw=await retrieveWallet(address,{cutoff:edition.cutoff,pageSize:100,maxPages:30,strict:true,request:budget.request,signal:budget.signal});
const wallet=summarizeWallet(raw);

console.log('\nStream        Status          Records');
for(const [name,stream] of Object.entries(wallet.streams)){
  console.log(name.padEnd(14)+stream.status.padEnd(16)+stream.observed+(stream.detail?'   ('+stream.detail+')':''));
  if(stream.status!=='exhausted'&&samples[name])console.log('  first row received:',JSON.stringify(samples[name]));
}
console.log('\nDistinct transactions:',wallet.metrics.uniqueIndexedTransactions);
console.log('Total records:',Object.values(wallet.streams).reduce((sum,s)=>sum+s.observed,0));
console.log('Requests used:',budget.used(),' Seconds:',Math.round((Date.now()-started)/1000));
for(const problem of [...new Set(problems)].slice(0,5))console.log('Source said:',problem);
