import {readFile} from 'node:fs/promises';
import {readBondingClaims} from '../app/bonding.mjs';
import {generateWrapped} from '../app/engine.mjs';
import {retrieveEcosystemCounts} from '../prototypes/blockchain/connections.mjs';
const cutoff=process.argv[2]||'2026-12-17T00:00:00Z';
const canonical=JSON.parse((await readFile(new URL('../evidence/production-live.json',import.meta.url),'utf8')).replace(/^\ufeff/,''));
const evidence=JSON.parse((await readFile(new URL('../evidence/chain-probe.json',import.meta.url),'utf8')).replace(/^\ufeff/,''));
const rewardSample=evidence.observed.trustBondingLogs_12599296.data.sample[0];
const claimant='0x'+rewardSample.topics[1].slice(-40);
const [a,b,c]=await Promise.all([
  retrieveEcosystemCounts('2026-06-01T00:00:00Z'),
  retrieveEcosystemCounts(cutoff,{start:'2026-06-01T00:00:00Z'}),
  generateWrapped(claimant,{cutoff,useCache:false}),
]);
const match=canonical.comparison.matching;
const indexed=canonical.comparison.indexed;
const receiptWords=match?.data?.slice(2).match(/.{64}/g)?.map(word=>BigInt('0x'+word).toString())??[];
const txnMatch={tx:match?.transactionHash,logIndex:Number(match?.logIndex),indexId:indexed?.id,receiptTermsMatch:match?.topics.at(-1)===indexed?.term_id,
  matchingNetAmountWords:receiptWords.flatMap((value,i)=>value===indexed?.assets_after_fees?[i]:[]),
  matchingSharesWords:receiptWords.flatMap((value,i)=>value===indexed?.shares?[i]:[])};
const total=Object.keys(a.metrics).map(key=>({key,sum:a.metrics[key]===null||b.metrics[key]===null?null:a.metrics[key]+b.metrics[key],
  reference:cutoff===canonical.cutoff?canonical.counts.metrics[key]:null}));
console.log(JSON.stringify({checkedAt:new Date().toISOString(),cutoff,partition:[a,b],total,
  receiptCrossCheck:txnMatch,claimant,result:{status:c.status,claim:c.bondClaims??null,wallet:c.wallet,requests:c.provenance.requests},
  proofClaim:{block:Number(rewardSample.blockNumber),tx:rewardSample.transactionHash,baseUnits:BigInt(rewardSample.data).toString()},
  claimSchemaCrossCheck:await readBondingClaims(claimant,{cutoff})},null,2));
