import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {generateWrapped,graphBudget,walletChapters} from '../app/engine.mjs';
import {readBondingClaims} from '../app/bonding.mjs';
import {adaptWalletJourney} from '../app/wallet-journey.mjs';
import {retrieveWallet} from '../prototypes/blockchain/wallet-engine.mjs';

const address='0x'+'a'.repeat(40), tx='0x'+'b'.repeat(64), term='0x'+'c'.repeat(64);
const atom={creator_id:address,term_id:term,transaction_hash:tx,created_at:'2026-06-01T00:00:00Z'};
const key=q=>q.match(/^\{(\w+)\(/)[1];
const cutoff='2026-12-17T00:00:00Z';
test('invalid rows reject the entire page',async()=>{
  const request=async q=>({data:{[key(q)]:key(q)==='atoms'?[atom,{...atom,term_id:'bad'}]:[]}});
  const state=await retrieveWallet(address,{request,strict:true});
  assert.equal(state.streams.atoms.status,'invalid_page');
  assert.deepEqual(state.streams.atoms.rows,[]);
});
test('strict provider refuses numeric flow quantities',async()=>{
  const row={id:tx+'-2',term_id:term,transaction_hash:tx,sender_id:address,receiver_id:address,
    created_at:atom.created_at,curve_id:'1',assets_after_fees:9007199254740992};
  const request=async q=>({data:{[key(q)]:key(q)==='deposits'?[row]:[]}});
  const state=await retrieveWallet(address,{request,strict:true});
  assert.equal(state.streams.deposits.status,'invalid_page');
});
test('strict provider rejects a descending cursor page',async()=>{
  const request=async q=>({data:{[key(q)]:key(q)==='atoms'?[atom,{...atom,term_id:'0x'+'0'.repeat(64)}]:[]}});
  const state=await retrieveWallet(address,{request,strict:true});
  assert.equal(state.streams.atoms.status,'invalid_page');
});
test('shared request budget and user abort prevent new calls',async()=>{
  const signal=new AbortController();
  let calls=0;
  const req=graphBudget({signal:signal.signal,maxRequests:1,fetcher:async()=>{
    calls++;return Response.json({data:{}});
  }});
  await req.request('{}');
  await assert.rejects(req.request('{}'),/budget reached/);
  signal.abort();await assert.rejects(req.request('{}'));
  assert.equal(calls,1);
});
test('scoped empty and unreachable produce distinct result states',async()=>{
  const fetcher=async(url,options)=>{
    const stream=key(JSON.parse(options.body).query);
    return Response.json({data:{[stream]:[]}});
  };
  const empty=await generateWrapped(address,{fetcher});
  const dead=await generateWrapped(address,{delays:[0,0,0],fetcher:async()=>new Response('',{status:429})});
  assert.equal(empty.status,'empty_in_scope');assert.equal(dead.status,'unavailable');
  assert.equal(dead.wallet.metrics.atomsCreated,null);
  assert.ok(walletChapters(dead).every(item=>!item.cards.length));
});
test('reward adapter accepts only exact current-era claimant logs',async()=>{
  const row={address:'0x635bbd1367b66e7b16a21d6e5a63c812ffc00617',
    topics:['0x9310ccfcb8de723f578a9e4282ea9f521f05ae40dc08f3068dfad528a65ee3c7',
      '0x'+address.slice(2).padStart(64,'0'),'0x'+address.slice(2).padStart(64,'0')],
    data:'0x'+(10n**19n).toString(16).padStart(64,'0'),blockNumber:'0xc03a48',timeStamp:'0x6b231000',
    logIndex:'0x1',transactionHash:tx};
  const load=async list=>readBondingClaims(address,{cutoff,fetcher:async()=>Response.json({status:'1',result:list})});
  assert.equal((await load([row])).baseUnits,'10000000000000000000');
  assert.equal(await load([row,row]),null);
  assert.equal(await load([{...row,topics:[row.topics[0],term,row.topics[2]]}]),null);
});
test('wallet retry resumes prior accepted rows at the exact cursor',async()=>{
  const original=await retrieveWallet(address,{strict:true,maxPages:1,request:async q=>({data:{[key(q)]:key(q)==='atoms'?[atom]:[]}})});
  let resumed=false;
  const input={...atom,term_id:'0x'+'d'.repeat(64)};
  const request=async q=>{
    if(!q.startsWith('{atoms'))throw Error('already exhausted streams must remain cached');
    if(q.includes(term)&&!resumed){resumed=true;return {data:{atoms:[input]}};}
    return {data:{atoms:[]}};
  };
  const final=await retrieveWallet(address,{strict:true,resume:original,request});
  assert.equal(resumed,true);
  assert.deepEqual(final.streams.atoms.rows.map(row=>row.term_id),[term,input.term_id]);
  assert.equal(final.streams.atoms.status,'exhausted');
});
test('publication overlay preserves evidence and sourced recurring profiles',async()=>{
  const get=async p=>JSON.parse(await readFile(new URL(p,import.meta.url),'utf8'));
  const edition=await get('../data/edition-evidence.json');
  const original=await get('../data/sources.json');
  const sourceIds=new Set([...original.records,...edition.sources].map(record=>record.id));
  for(const row of [...edition.records,...edition.statistics,...edition.contributors]){
    assert.ok(row.sourceIds.every(id=>sourceIds.has(id)));
  }
  assert.ok(edition.contributors.every(row=>row.selectionStatus==='verified_recurring'&&row.sourceIds.length>=2));
  assert.equal(new Set(edition.contributors.map(row=>row.id)).size,edition.contributors.length);
  assert.ok(edition.statistics.every(row=>row.coverage==='partial'&&row.unit==='rows'&&row.endExclusive===cutoff));
});
test('strict resumed pagination stops at the 3000-row history cap',async()=>{
  const terms=Array.from({length:3001},(_,i)=>({...atom,term_id:'0x'+String(i).padStart(64,'0')}));
  const rows=terms.slice(0,2998);
  const prior={address,cutoff,streams:{
    atoms:{rows,status:'page_cap',pages:30,cursor:rows.at(-1).term_id},
    triples:{rows:[],status:'exhausted',pages:1},
    deposits:{rows:[],status:'exhausted',pages:1},
    redemptions:{rows:[],status:'exhausted',pages:1},
  }};
  let calls=0;
  const state=await retrieveWallet(address,{cutoff,strict:true,rowCap:3000,resume:prior,request:async q=>{
    calls++;
    assert.match(q,/limit:2/);
    return {data:{atoms:terms.slice(2998,3000)}};
  }});
  assert.equal(calls,1);
  assert.equal(state.streams.atoms.rows.length,3000);
  assert.equal(state.streams.atoms.status,'history_cap');
});
test('an incomplete zero quantity does not become an on-chain card',async()=>{
  const empty=await generateWrapped(address,{fetcher:async(url,options)=>{
    const stream=key(JSON.parse(options.body).query);
    return Response.json({data:{[stream]:[]}});
  }});
  empty.wallet.streams.deposits.status='page_cap';
  empty.wallet.metrics.redemptionAssetsBaseUnits=null;
  assert.equal(empty.wallet.metrics.netDepositBaseUnits,'0');
  assert.ok(walletChapters(empty).every(chapter=>chapter.id!=='conviction'));
  empty.wallet.streams.deposits.status='exhausted';
  assert.ok(walletChapters(empty).some(chapter=>chapter.id==='conviction'));
});

test('one damaged record is left out, the rest load, and the visitor is told',async()=>{
  const h=n=>'0x'+n.toString(16).padStart(64,'0');
  const rows=Array.from({length:250},(_,i)=>({id:h(i+1)+'-1',sender_id:address,receiver_id:address,term_id:h(i+1),
    curve_id:i===20||i===150?1:'1',created_at:atom.created_at,transaction_hash:h(i+1),assets_after_fees:'1000000000000000000'}));
  const load=list=>generateWrapped(address,{fetcher:async(url,options)=>{
    const query=JSON.parse(options.body).query;
    if(query.startsWith('{atoms(where:{term_id'))return Response.json({data:{atoms:[],triples:[]}});
    const after=query.match(/id:\{_gt:"([^"]+)"/)?.[1];
    return Response.json({data:{[key(query)]:key(query)==='deposits'?list.filter(row=>!after||row.id>after).slice(0,100):[]}});
  }});
  const damaged=await load(rows);
  assert.equal(damaged.wallet.metrics.uniqueIndexedTransactions,248);
  assert.deepEqual(damaged.issues,[{stream:'deposits',status:'skipped_records',skipped:2}]);
  const told=adaptWalletJourney(damaged);
  assert.match(told.scope,/totals may be lower/);assert.match(told.profile.scope,/^Partial wallet/);
  const clean=adaptWalletJourney(await load(rows.map(row=>({...row,curve_id:'1'}))));
  assert.doesNotMatch(clean.scope,/lower/);assert.match(clean.profile.scope,/^Wallet/);
});
test('a wallet lookup only contacts the graph index',async()=>{
  const hosts=new Set(),original=globalThis.fetch;
  globalThis.fetch=async(url,options)=>{hosts.add(new URL(url).host);return Response.json({data:{[key(JSON.parse(options.body).query)]:[]}});};
  try{await generateWrapped('0x'+'9'.repeat(40),{useCache:false});}finally{globalThis.fetch=original;}
  assert.deepEqual([...hosts],['mainnet.intuition.sh']);
});

test('a refused request waits, then the lookup carries on without losing anything',async()=>{
  let calls=0,waits=0;
  const budget=graphBudget({delays:[20,40,60],onWait:()=>waits++,fetcher:async()=>{
    if(++calls<=2)throw new TypeError('Failed to fetch');
    return Response.json({ok:true});
  }});
  const began=Date.now();
  assert.deepEqual(await budget.request('{}'),{ok:true});
  assert.equal(calls,3);assert.equal(waits,2);assert.ok(Date.now()-began>=55);
});
test('one refusal holds back every other request',async()=>{
  const times=[];let first=true;
  const budget=graphBudget({delays:[80],fetcher:async()=>{
    times.push(Date.now());
    if(first){first=false;throw new TypeError('Failed to fetch');}
    return Response.json({});
  }});
  const began=Date.now(),a=budget.request('{}');
  await new Promise(resolve=>setTimeout(resolve,10));
  await Promise.all([a,budget.request('{}')]);
  assert.equal(times.length,3);assert.ok(times.slice(1).every(time=>time-began>=75));
});
test('closing the lookup ends a wait at once',async()=>{
  const control=new AbortController();
  const budget=graphBudget({signal:control.signal,delays:[60000],fetcher:async()=>{throw new TypeError('Failed to fetch');}});
  const waiting=budget.request('{}');
  setTimeout(()=>control.abort(),20);
  const began=Date.now();await assert.rejects(waiting);assert.ok(Date.now()-began<1000);
});

test('a term backed on both curves counts once towards Believer',async()=>{
  const h=n=>'0x'+n.toString(16).padStart(64,'0');
  const rows=Array.from({length:40},(_,i)=>({id:h(i+1)+'-1',sender_id:address,receiver_id:address,term_id:h(Math.floor(i/2)+1),
    curve_id:String(i%2+1),created_at:'2026-12-28T00:00:00Z',transaction_hash:h(i+1),assets_after_fees:'1000000000000000000'}));
  const result=await generateWrapped(address,{fetcher:async(url,options)=>{
    const query=JSON.parse(options.body).query;
    if(query.startsWith('{atoms(where:{term_id'))return Response.json({data:{atoms:[],triples:[]}});
    return Response.json({data:{[key(query)]:key(query)==='deposits'&&!query.includes('_gt:')?rows:[]}});
  }});
  assert.equal(result.wallet.metrics.positiveDepositVaults,40);assert.equal(result.wallet.metrics.backedTerms,20);
  assert.equal(result.wallet.metrics.uniqueIndexedTransactions,40,'late December activity must count');
  assert.match(adaptWalletJourney(result).profile.scope,/activity in 2026 \(UTC\)$/);
});
