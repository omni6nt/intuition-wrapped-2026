import test from 'node:test';
import assert from 'node:assert/strict';
import {makeSocialHistory} from '../../server/social-history.mjs';
import {providerClients,normalizeProviderPost} from '../../server/social-providers.mjs';
import {adaptWalletJourney,adaptSocialJourney} from '../app/wallet-journey.mjs';

const now=()=>Date.parse('2026-12-22T09:00:00Z');
const xRow=(id,user='builder',text='Intuition Protocol')=>({id,text,created_at_datetime:'2026-08-01T10:00:00Z',user:{screen_name:user}});
const env={SOCIAL_ENABLED:'true',TWEX_FREE_ONLY:'confirmed',TWEXAPI_KEY:'fixture',INSIGHT_FREE_ONLY:'confirmed',INSIGHTSOCIAL_API_KEY:'fixture',APIFY_FREE_ONLY:'confirmed',APIFY_TOKEN:'fixture'};
const json=(data,status=200)=>Response.json(data,{status});

test('a credential alone cannot start retrieval; live-provider keys never reach the client',async()=>{
 const history=makeSocialHistory({env:{...env,TWEX_FREE_ONLY:'',INSIGHT_FREE_ONLY:'',APIFY_FREE_ONLY:''},fetcher:()=>assert.fail()});
 assert.equal((await history.lookup('builder')).reason,'disabled');
});

test('TwexAPI uses observed balance schema, distributed historical search, authored relevance, request deduplication and cache',async()=>{
 let calls=0;
 const history=makeSocialHistory({env,dbPath:':memory:',now,fetcher:async(url,options)=>{
  calls++;assert.notEqual(options.redirect,'follow');
  if(url.pathname==='/balance')return json({code:200,data:20000});
  assert.equal(url.pathname,'/twitter/advanced_search/page');
  const input=JSON.parse(options.body);assert.equal(input.next_cursor,""); if(calls===8){assert.equal(input.sortBy,"Top"); assert.ok(input.searchTerms[0].includes("@0xIntuition")); return json({code:200,data:[],has_next_page:false});} assert.equal(input.sortBy,"Latest"); assert.match(input.searchTerms[0],new RegExp("^from:builder since:"+({2:"2026-01-01 until:2026-05-01",4:"2026-05-01 until:2026-09-01",6:"2026-09-01 until:2026-12-17"}[calls])));
  if(calls===4)return json({code:200,data:[],has_next_page:false}); if(calls===4)return json({code:200,data:[xRow('1'),xRow('2','other'),xRow('3','builder','generic trust')],has_next_page:true,next_cursor:'next'});
  return json({code:200,data:[xRow('1'),xRow('4')],has_next_page:false});
 }});
 try{
  const [a,b]=await Promise.all([history.lookup('builder'),history.lookup('builder')]);
  assert.deepEqual(a,b);assert.equal(a.counts.original,2);assert.equal(a.activity.activeDays,1);assert.equal(calls,8);
  assert.equal(JSON.stringify(a).includes('Intuition Protocol'),false);
  assert.deepEqual(await history.lookup('builder'),a);assert.equal(calls,8);
 }finally{history.close();}
});

test('provider switching refuses a paid balance and runs Apify only with a verified cap and bounded starter allowance',async()=>{
 const seen=[];
 const history=makeSocialHistory({env,dbPath:':memory:',now,fetcher:async(url,opts)=>{
  seen.push([url.hostname,url.pathname]);
  if(url.hostname==='api.twexapi.io')return json({code:200,data:0});
  if(url.hostname==='api.insightsocial.app')return json({success:true,plan:{tier:'free'},credits_remaining:600,pack_credits:100,free_calls:{remaining:10}});
  if(url.pathname.endsWith('/limits'))return json({data:{limits:{maxMonthlyUsageUsd:5},current:{monthlyUsageUsd:0},monthlyUsageCycle:{startAt:'2026-12-22T00:00:00Z',endAt:'2027-01-21T00:00:00Z'}}});
  assert.equal(url.searchParams.get('maxTotalChargeUsd'),'0.10');assert.equal(JSON.parse(opts.body).maxItems,10);
  return json([{id:'12',text:'gTrust',createdAt:'2026-12-01T01:00:00Z',author:{userName:'builder'}}]);
 }});
 try{
  const answer=await history.lookup('builder');assert.equal(answer.provider,'Apify');assert.equal(answer.counts.original,1);
  assert.deepEqual(seen.map(([,path])=>path),['/balance','/v1/credits','/v2/users/me/limits','/v2/actors/apidojo~twitter-scraper-lite/run-sync-get-dataset-items']);
 }finally{history.close();}
});

test('InsightSocial requires a zero-credit quote before a bounded search and rejects protected records',async()=>{
 const seen=[];
 const client=providerClients({env,now,fetcher:async(url)=>{
  seen.push(url.pathname+url.search);
  if(url.pathname==='/v1/credits')return json({success:true,plan:{tier:'free'},credits_remaining:500,pack_credits:0,free_calls:{remaining:4}});
  if(url.searchParams.has('dry_run'))return json({success:true,credits_used:0,data:{dry_run:{credits_max:50}}});
  return json({success:true,data:{items:[{post:{id:'42',kind:'reply',published_at:'2026-11-01T00:00:01Z',content:{text:'Intuition Protocol'},author:{username:'builder'}}}]}});
 }});
 let reservation;
 const posts=await client.pages('insight','builder','2026-01-01T00:00:00Z','2026-12-17T00:00:00Z',(...args)=>{reservation=args;});
 assert.equal(seen.length,3);assert.equal(reservation[2],1);assert.equal(posts[0].kind,'reply');
 assert.equal(normalizeProviderPost('twex',{...xRow('1'),user:{screen_name:'builder',protected:true}},'builder'),null);
});

test('combined journey preserves monthly aggregation and displays supported social metrics',()=>{
 const social={status:'observed',handle:'builder',provider:'TwexAPI',cutoff:'2026-12-17T00:00:00Z',counts:{original:6,reply:1,quote:0,repost:0},activity:{dates:['2026-05-02','2026-05-03'],first:'2026-05-02',activeDays:2,streak:2,peak:'2026-05',months:{'2026-05':2}}};
 const wallet={status:'observed',coverage:'partial',cutoff:social.cutoff,wallet:{wallet:'0x'+'1'.repeat(40),streams:{},metrics:{activity:{dates:['2026-05-01','2026-05-02'],activeDays:2,streak:2}}}};
 const duo=adaptWalletJourney(wallet,{social});
 assert.equal(duo.months[4],3); assert.equal(duo.slides.length,7); assert.equal(duo.profile.id,"builder"); assert.ok(duo.slides[1][3].some(([v,label])=>v===6&&label==="Original posts")); assert.ok(duo.slides[1][3].some(([v,label])=>v===1&&label==="Replies")); assert.ok(!duo.slides.flatMap(slide=>slide[3]).some(([,label])=>/streak|active days|peak month|reward/i.test(label))); assert.equal(adaptSocialJourney(social).slides[3][3].length,0);
 assert.equal(adaptSocialJourney(social).persona,null);
});
