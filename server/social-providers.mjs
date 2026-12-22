import {normalizeX} from '../app/app/social.mjs';

const hosts={twex:'https://api.twexapi.io',insight:'https://api.insightsocial.app',apify:'https://api.apify.com'};
export const providerNames={twex:'TwexAPI',insight:'InsightSocial',apify:'Apify'};
const keys={twex:'TWEXAPI_KEY',insight:'INSIGHTSOCIAL_API_KEY',apify:'APIFY_TOKEN'};
const pageLimit=3;
const credit=n=>Number.isSafeInteger(n)&&n>=0;
const bodyLimit=2_000_000;
export class ProviderError extends Error {
 constructor(code,retryAt){super(code);this.code=code;this.retryAt=retryAt;}
}
const stop=code=>{throw new ProviderError(code);};
export function configuredProviders(env){
 if(env.SOCIAL_ENABLED!=='true')return [];
 return Object.keys(keys).filter(id=>env[keys[id]]&&env[`${id.toUpperCase()}_FREE_ONLY`]==='confirmed');
}

export function providerClients({env=process.env,fetcher=fetch,now=Date.now}={}){
 async function request(id,path,{token=env[keys[id]],payload,timeout=7000,signal}={}){
  if(!token)stop('credentials_missing');
  const headers=id==='insight'?{'x-api-key':token}:{authorization:`Bearer ${token}`};
  if(payload)headers['content-type']='application/json';
  const timer=AbortSignal.timeout(timeout);
  const response=await fetcher(new URL(path,hosts[id]),{method:payload?'POST':'GET',headers,body:payload?JSON.stringify(payload):undefined,redirect:'error',signal:signal?AbortSignal.any([signal,timer]):timer});
  if(!response.ok){
   await response.body?.cancel();
   const retry=response.headers.get('Retry-After');
   const retryAt=retry&&/^\d+$/.test(retry)?now()+Number(retry)*1000:Date.parse(retry);
   throw new ProviderError(({401:'invalid_credentials',402:'payment_required',403:'access_or_quota',429:'rate_limited'})[response.status]??'provider_unavailable',retryAt);
  }
  if(!response.body)stop('invalid_provider_response');
  const reader=response.body.getReader(), chunks=[];let length=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;length+=value.length;if(length>bodyLimit){await reader.cancel();stop('response_too_large');}chunks.push(value);}}
  finally{reader.releaseLock();}
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
 }
 const paths={twex:'/balance',insight:'/v1/credits',apify:'/v2/users/me/limits'};
 async function allowance(id,signal){
  const response=await request(id,paths[id],{signal});
  if(id==='twex'){
   const data=response.data;
   const balance=credit(data)?data:data?.credits_remaining??data?.remaining_credits??data?.remainingCredits;
   if(response.code!==200||!credit(balance)||balance>20000)stop('uncertified_balance');
   return {remaining:balance,window:'one-time',ceiling:20000};
  }
  if(id==='insight'){
   const {plan,free_calls:trial,credits_remaining:remaining,pack_credits:packs}=response;
   if(response.success!==true||plan?.tier!=='free'||packs!==0||!credit(remaining)||remaining>500||!credit(trial?.remaining)||trial.remaining>10)stop('uncertified_balance');
   if(trial.remaining>0)return {remaining:trial.remaining,window:'one-time',ceiling:10,trial:true};
   const reset=Date.parse(plan.resets_at);
   if(plan.credits_per_month!==500||!Number.isFinite(reset)||reset<=now())stop('uncertified_balance');
   return {remaining,window:plan.resets_at,ceiling:500};
  }
  const {limits,current,monthlyUsageCycle:cycle}=response.data??{};
  const start=Date.parse(cycle?.startAt),end=Date.parse(cycle?.endAt);
  if(!Number.isFinite(start)||start>now()||end<=now()||!Number.isFinite(end)||limits?.maxMonthlyUsageUsd!==5||!Number.isFinite(current?.monthlyUsageUsd)||current.monthlyUsageUsd<0||current.monthlyUsageUsd>5)stop('uncertified_balance');
  return {remaining:Math.floor((5-current.monthlyUsageUsd)*100),window:cycle.startAt,ceiling:500};
 }
 async function pages(id,handle,start,cutoff,reserve,signal){
  if(normalizeX(handle)!==handle)stop('invalid_handle');
  const query=`from:${handle} since:${start.slice(0,10)} until:${cutoff.slice(0,10)} ("TrustBonding" OR "MultiVault" OR "Intuition Protocol" OR "Intuition Box" OR #IntuitionProtocol OR #TrustBonding OR @0xIntuition)`;
  let cursor='', rows=[];const visited=new Set();
  for(let page=0;page<(id==='apify'?1:pageLimit);page++){
   try{
    signal?.throwIfAborted();
    const budget=await allowance(id,signal);
    let batch,next='';
    if(id==='twex'){
     reserve(id,budget,300);
     const json=await request(id,'/twitter/advanced_search/page',{signal,payload:{searchTerms:[query],sortBy:'Latest',next_cursor:cursor}});
     if(json.code!==200||!Array.isArray(json.data)||json.data.length>20)stop('invalid_provider_response');
     batch=json.data;next=json.has_next_page?json.next_cursor:'';
    }else if(id==='insight'){
     const params=new URLSearchParams({query,sort:'latest'});if(cursor)params.set('cursor',cursor);
     const path='/v1/twitter/search/tweets?'+params;
     const quote=await request(id,path+'&dry_run=1',{signal});
     const max=quote.data?.dry_run?.credits_max;
     if(quote.success!==true||quote.credits_used!==0||!credit(max)||max<1||max>50)stop('uncertified_quote');
     reserve(id,budget,budget.trial?1:max);
     const json=await request(id,path,{signal});
     if(json.success!==true||!Array.isArray(json.data?.items))stop('invalid_provider_response');
     batch=json.data.items;next=json.pagination?.has_more?json.pagination.next_cursor:'';
    }else{
     reserve(id,budget,10,5);
     batch=await request(id,'/v2/actors/apidojo~twitter-scraper-lite/run-sync-get-dataset-items?maxTotalChargeUsd=0.10&timeout=30&restartOnError=false&forcePermissionLevel=LIMITED_PERMISSIONS&limit=10',{signal,payload:{searchTerms:[query],sort:'Latest',maxItems:10},timeout:35000});
     if(!Array.isArray(batch)||batch.some(row=>row?.demo))stop('invalid_provider_response');
    }
    rows.push(...batch.map(row=>normalizeProviderPost(id,row,handle)).filter(Boolean));
    if(!batch.length||typeof next!=='string'||!next||next.length>2048||visited.has(next))break;
    visited.add(next);cursor=next;
   }catch(error){if(!rows.length)throw error;break;}
  }
  return rows;
 }
 return {allowance,pages};
}

export function normalizeProviderPost(source,row,handle){
 const post=source==='insight'?row?.post:row;
 if(!post||post.demo||post.flags?.deleted||post.user?.protected||post.author?.protected||post.author?.isProtected)return null;
 const author=source==='twex'?post.user?.screen_name:source==='insight'?post.author?.username:post.author?.userName??post.author?.username;
 if(normalizeX(author)!==handle)return null;
 const text=post.content?.text??post.full_text??post.text;
 const kind=post.retweeted_tweet?.id||post.retweetedTweet?.id||post.isRetweet||/^RT @/i.test(text??'')||['repost','retweet'].includes(post.kind)?'repost':
  post.in_reply_to_screen_name||post.isReply||post.kind==='reply'?'reply':post.is_quote_status||post.isQuote||post.kind==='quote'?'quote':
  source!=='insight'||['post','tweet','original'].includes(post.kind)?'original':null;
 const id=post.tweet_id??post.id, timestamp=post.published_at??post.created_at_datetime??post.created_at??post.createdAt;
 if(!kind||typeof id!=='string'||typeof text!=='string'||typeof timestamp!=='string')return null;
 return {id,timestamp,text:text.slice(0,16000),kind,source,contextAccount:post.in_reply_to_screen_name??post.inReplyToUsername};
}
