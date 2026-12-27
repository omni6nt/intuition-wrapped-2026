import { GRAPH, retrieveWallet, summarizeWallet, formatTrust } from '../prototypes/blockchain/wallet-engine.mjs';
import { retrieveConnections } from '../prototypes/blockchain/connections.mjs';
import { evaluatePersonality, personalityInputs } from '../prototypes/metrics/personality.mjs';
import { edition } from './edition.mjs';

export const explorer = 'https://explorer.intuition.systems';

export const walletPattern = /^0x[0-9a-f]{40}$/i;
const cache = new Map();
// Records already fetched for a wallet whose lookup was cut short.
const unfinished = new Map();
const TTL = 10 * 60 * 1000;
export const version = 'wrapped-result/2';

// Phones on mobile data are slow and drop requests. Allow for that, so part of a
// wallet's history is never silently left out.
// The index also refuses a visitor who sends many requests in a short time. The browser
// reports that as a plain network error, so every failed request waits longer each time.
export const retryDelays = [3000, 10000, 25000];
export function graphBudget({ signal, maxRequests = 3000, maxMs = 150000, fetcher = fetch, delays = retryDelays, onWait = () => {} } = {}) {
  const lifetime = AbortSignal.timeout(maxMs);
  const scope = signal ? AbortSignal.any([signal, lifetime]) : lifetime;
  let used = 0;
  // Shared by all requests, so they hold back together instead of adding to the load.
  let holdUntil = 0;
  const pause = ms => new Promise((resolve, reject) => {
    const stop = () => { clearTimeout(timer); reject(scope.reason); };
    const timer = setTimeout(() => { scope.removeEventListener('abort', stop); resolve(); }, ms);
    scope.addEventListener('abort', stop, { once: true });
  });
  const held = async () => {
    for (let left; (left = holdUntil - Date.now()) > 0;) { scope.throwIfAborted(); await pause(left); }
  };
  return {
    signal: scope,
    used: () => used,
    async request(query) {
      const endpoint = GRAPH;
      for (let attempt = 0; attempt <= delays.length; attempt++) {
        await held();
        scope.throwIfAborted();
        if (used >= maxRequests) throw Error('Request budget reached');
        used++;
        try {
          const response = await fetcher(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query }), signal: AbortSignal.any([scope, AbortSignal.timeout(20000)]) });
          if (response.ok) return await response.json();
          if (![429, 502, 503, 504].includes(response.status) || attempt === delays.length) {
            throw Object.assign(Error('HTTP ' + response.status), { final: true });
          }
        } catch (error) {
          if (error.final || scope.aborted || attempt === delays.length || globalThis.navigator?.onLine === false) throw error;
        }
        holdUntil = Math.max(holdUntil, Date.now() + delays[attempt]);
        if (delays[attempt] > 0) onWait();
      }
    },
  };
}
export async function generateWrapped(value,{signal,onProgress=()=>{},fetcher,cutoff=edition.cutoff,useCache=true,delays}={}) {
  const address=value.trim().toLowerCase();
  if (!walletPattern.test(address)) throw Error('Enter a public 0x address with 40 hexadecimal characters.');
  signal?.throwIfAborted();
  const key=version+':'+edition.id+':'+cutoff+':'+address;
  const hit=cache.get(key);
  if(useCache&&!fetcher&&hit&&performance.now()-hit.time<TTL) return hit.value;
  const budget=graphBudget({signal,fetcher,delays,onWait:()=>onProgress({waiting:true})});
  const raw=await retrieveWallet(address,{cutoff,pageSize:100,maxPages:1000,strict:true,request:budget.request,signal:budget.signal,onProgress,
    resume:useCache&&!fetcher?unfinished.get(key):undefined,
    });
  signal?.throwIfAborted();
  const wallet=summarizeWallet(raw);
  // Streams lost to the network or the time limit. A retry continues from here.
  const incomplete=Object.entries(raw.streams).filter(([,data])=>data.status==='source_error'||data.status==='cancelled').map(([name])=>name);
  if(useCache&&!fetcher){if(incomplete.length)unfinished.set(key,raw);else unfinished.delete(key);}
  let connections;
  // Nothing is shown until every stream has loaded, so leave this for the retry.
  if(wallet.metrics.uniqueTerms>0&&!incomplete.length&&!budget.signal.aborted){
    onProgress({stream:'connections'});
    try { connections=await retrieveConnections(raw,{request:budget.request,maxTerms:100000,chunkSize:100,pageSize:100,maxPages:2000,strict:true}); }
    catch(error){ connections={coverage:'unavailable',issues:[error.message],edges:[]}; }
  }
  signal?.throwIfAborted();
  // A dropped connections lookup would show lower figures than the truth. Ask for a retry.
  // Bad records are not retried, because asking again would return the same ones.
  if(connections&&(!connections.metrics||connections.issues?.some(issue=>/_lookup: (?!GraphQL error|Invalid)/.test(issue)))){
    incomplete.push('connections');
    if(useCache&&!fetcher)unfinished.set(key,raw);
  }
  const inputs=personalityInputs({wallet,connections});
  const personality=evaluatePersonality(inputs);
  const issues=Object.entries(wallet.streams).filter(([,data])=>data.status!=='exhausted'||data.skipped>0).map(([stream,{status,skipped}])=>({stream,status:status==='exhausted'?'skipped_records':status,skipped}));
  if(connections?.issues?.length) issues.push({stream:'connections',status:'partial'});
  const result={
    version,edition:edition.id,status:wallet.coverage==='unavailable'?'unavailable':
      wallet.indexedStreamsExhausted&&wallet.metrics.uniqueIndexedTransactions===0?'empty_in_scope':'observed',
    coverage:wallet.coverage,source:GRAPH,scope:wallet.scope,cutoff,asOf:new Date().toISOString(),
    provenance:{source:GRAPH,chainId:1155,requests:budget.used()},incomplete,issues,wallet,connections,inputs,personality,
  };
  if(useCache&&!fetcher&&result.status==='observed'&&!incomplete.length){
    if(cache.size>=12)cache.delete(cache.keys().next().value);
    cache.set(key,{time:performance.now(),value:result});
  }
  return result;
}
const card = (label,value,{href,qualifier='Observed in V1 GraphQL'}={})=>({label,value,href,qualifier});
export function walletChapters(result) {
  const m=result.wallet.metrics;
  const first=m.firstObserved;
  const count=(label,key,stream)=> {
    const value=m[key];
    const zero=value===0||value==='0';
    if(value==null||zero&&result.wallet.streams[stream]?.status!=='exhausted')return null;
    return card(label,m[key],{qualifier:result.wallet.streams[stream]?.status==='exhausted'?'V1 stream exhausted':'Observed lower bound'});
  };
  const combined=(label,value)=>value>0||value===0&&result.wallet.indexedStreamsExhausted?card(label,value):null;
  const known=cards=>cards.filter(Boolean);
  const v=m.largestObservedDepositVault;

  const active=m.activity;
  const chapters=[];
  if(first) chapters.push({id:'genesis',title:'Genesis',mode:'atom',copy:'The earliest activity found for this wallet in the current 2026 index window.',cards:[
    card('First observed',new Date(first.timestamp).toISOString().slice(0,10),{href:explorer+'/tx/'+first.transactionHash})]});
  if(active?.activeDays)chapters.push({id:'rhythm',title:'Rhythm',mode:'wave',copy:'One entry per observed transaction, grouped by UTC date.',
    cards:known([combined('Active days',active.activeDays),combined('Longest streak (days)',active.streak),
      active.bestMonth?card('Most active month',active.bestMonth[0]):null]), months:active.months});
  if(m.netDepositBaseUnits!==null||m.redemptionAssetsBaseUnits!==null){
    const cards=known([
      count('TRUST deposited after fees','netDepositBaseUnits','deposits'),
      count('TRUST in indexed redemptions','redemptionAssetsBaseUnits','redemptions'),
    ]).map(metric=>({...metric,value:formatTrust(metric.value)}));
    if(v)cards.push(card('Largest observed deposit vault',formatTrust(v.baseUnits)+' TRUST'));
    if(cards.length)chapters.push({id:'conviction',title:'Conviction',mode:'bond',copy:'Vault flows from the graph index. Annual TrustBonding totals are currently unavailable.',cards});
  }
  if(m.uniqueIndexedTransactions!==null)chapters.push({id:'footprints',title:'Footprints',mode:'path',copy:'Creating, connecting and committing to knowledge on the graph.',cards:known([
    count('Atoms created','atomsCreated','atoms'),count('Triples created','triplesCreated','triples'),
    combined('Distinct indexed transactions',m.uniqueIndexedTransactions),combined('Distinct terms',m.uniqueTerms)])});
  const c=result.connections;
  if(c?.edges?.length)chapters.push({id:'connections',title:'Connections',mode:'network',copy:'Verified direct term relationships in the indexed records. These edges describe graph activity.',cards:known([
    combined('Other creators whose terms you supported',c.metrics?.observedOtherCreators),
    combined('Other wallets depositing on your terms',c.metrics?.observedOtherDepositors)]),edges:c.edges});
  if(m.uniqueIndexedTransactions>0)chapters.push({id:'identity',title:'Identity',mode:'identity',copy:'A collection of identities and achievements supported by the activity found.',cards:[]});
  chapters.push({id:'legacy',title:'Legacy',mode:'network',copy:'Every recorded interaction is a point in a larger network. Keep a copy of the activity found in this edition.',
    cards:known([count('Atoms created','atomsCreated','atoms'),count('Triples created','triplesCreated','triples'),
      combined('Distinct indexed transactions',m.uniqueIndexedTransactions)])});
  return chapters;
}
