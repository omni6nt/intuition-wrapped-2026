import {setTimeout as sleep} from 'node:timers/promises';
import {normalizeX} from '../app/app/social.mjs';

const hosts={
  twex:'https://api.twexapi.io',
  insight:'https://api.insightsocial.app',
  apify:'https://api.apify.com'
};

export const providerNames={
  twex:'TwexAPI',
  insight:'InsightSocial',
  apify:'Apify'
};

const keys={
  twex:'TWEXAPI_KEY',
  insight:'INSIGHTSOCIAL_API_KEY',
  apify:'APIFY_TOKEN'
};

const pageLimit=3;
const credit=n=>Number.isSafeInteger(n)&&n>=0;
const bodyLimit=2_000_000;

export class ProviderError extends Error {
  constructor(code,retryAt){
    super(code);
    this.code=code;
    this.retryAt=retryAt;
  }
}

const stop=code=>{
  throw new ProviderError(code);
};

export function configuredProviders(env){
  if(env.SOCIAL_ENABLED!=='true')return [];

  return Object.keys(keys).filter(
    id=>env[keys[id]]&&
    env[`${id.toUpperCase()}_FREE_ONLY`]==='confirmed'
  );
}

export function searchWindows(start,cutoff){
  const first=Date.parse(start);
  const end=Date.parse(cutoff);

  if(!Number.isFinite(first)||
     !Number.isFinite(end)||
     first>=end)return [];

  const year=new Date(first).getUTCFullYear();

  const boundaries=[
    first,
    Date.UTC(year,4,1),
    Date.UTC(year,8,1),
    end
  ].filter(value=>value>=first&&value<=end);

  const ordered=[...new Set(boundaries)]
    .sort((a,b)=>a-b);

  return ordered.slice(0,-1).map((value,index)=>({
    start:new Date(value).toISOString(),
    cutoff:new Date(ordered[index+1]).toISOString()
  }));
}

function makeQuery(handle,start,cutoff){
  return `from:${handle} since:${start.slice(0,10)} until:${cutoff.slice(0,10)} (Intuition OR gTrust OR @0xIntuition OR #Intuition OR to:0xIntuition)`;
}

export function providerClients({
  env=process.env,
  fetcher=fetch,
  now=Date.now,
  pace
}={}){

  async function request(
    id,
    path,
    {
      token=env[keys[id]],
      payload,
      timeout=15000,
      signal
    }={}
  ){

    if(!token)stop('credentials_missing');

    if(id==='twex'&&pace){
      const operation=path.startsWith(
        '/twitter/advanced_search'
      )?'search':'read';

      while(true){
        signal?.throwIfAborted();

        const wait=await pace(id,operation);

        if(!Number.isSafeInteger(wait)||wait<0){
          stop('quota_store_unavailable');
        }

        if(wait===0)break;

        await sleep(wait+100,undefined,{signal});
      }
    }

    const headers=id==='insight'
      ?{'x-api-key':token}
      :{authorization:`Bearer ${token}`};

    if(payload){
      headers['content-type']='application/json';
    }

    const timer=AbortSignal.timeout(timeout);

    const response=await fetcher(
      new URL(path,hosts[id]),
      {
        method:payload?'POST':'GET',
        headers,
        body:payload?JSON.stringify(payload):undefined,
        redirect:'error',
        signal:signal
          ?AbortSignal.any([signal,timer])
          :timer
      }
    );

    if(!response.ok){
      await response.body?.cancel();

      const retry=response.headers.get('Retry-After');

      const retryAt=retry&&/^\d+(?:\.\d+)?$/.test(retry)
        ?now()+Math.ceil(Number(retry)*1000)
        :Date.parse(retry);

      throw new ProviderError(
        ({
          401:'invalid_credentials',
          402:'payment_required',
          403:'access_or_quota',
          429:'rate_limited'
        })[response.status]??('provider_http_'+response.status),
        retryAt
      );
    }

    if(!response.body){
      stop('invalid_provider_response');
    }

    const reader=response.body.getReader();
    const chunks=[];
    let length=0;

    try{
      while(true){
        const {done,value}=await reader.read();

        if(done)break;

        length+=value.length;

        if(length>bodyLimit){
          await reader.cancel();
          stop('response_too_large');
        }

        chunks.push(value);
      }
    }finally{
      reader.releaseLock();
    }

    return JSON.parse(
      Buffer.concat(chunks).toString('utf8')
    );
  }

  const paths={
    twex:'/balance',
    insight:'/v1/credits',
    apify:'/v2/users/me/limits'
  };

  async function allowance(id,signal){

    const response=await request(
      id,
      paths[id],
      {signal}
    );

    if(id==='twex'){
      const data=response.data;

      const balance=credit(data)
        ?data
        :data?.credits_remaining??
         data?.remaining_credits??
         data?.remainingCredits;

      if(response.code!==200||
         !credit(balance)||
         balance>20000){
        stop('uncertified_balance');
      }

      return {
        remaining:balance,
        window:'one-time',
        ceiling:20000
      };
    }

    if(id==='insight'){
      const {
        plan,
        free_calls:trial,
        credits_remaining:remaining,
        pack_credits:packs
      }=response;

      if(response.success!==true||
         plan?.tier!=='free'||
         packs!==0||
         !credit(remaining)||
         remaining>500||
         !credit(trial?.remaining)||
         trial.remaining>10){
        stop('uncertified_balance');
      }

      if(trial.remaining>0){
        return {
          remaining:trial.remaining,
          window:'one-time',
          ceiling:10,
          trial:true
        };
      }

      const reset=Date.parse(plan.resets_at);

      if(plan.credits_per_month!==500||
         !Number.isFinite(reset)||
         reset<=now()){
        stop('uncertified_balance');
      }

      return {
        remaining,
        window:plan.resets_at,
        ceiling:500
      };
    }

    const {
      limits,
      current,
      monthlyUsageCycle:cycle
    }=response.data??{};

    const start=Date.parse(cycle?.startAt);
    const end=Date.parse(cycle?.endAt);

    if(!Number.isFinite(start)||
       start>now()||
       end<=now()||
       !Number.isFinite(end)||
       limits?.maxMonthlyUsageUsd!==5||
       !Number.isFinite(current?.monthlyUsageUsd)||
       current.monthlyUsageUsd<0||
       current.monthlyUsageUsd>5){
      stop('uncertified_balance');
    }

    return {
      remaining:Math.floor(
        (5-current.monthlyUsageUsd)*100
      ),
      window:cycle.startAt,
      ceiling:500
    };
  }

  async function pages(
    id,
    handle,
    start,
    cutoff,
    reserve,
    signal
  ){

    if(normalizeX(handle)!==handle){
      stop('invalid_handle');
    }

    const windows=searchWindows(start,cutoff);

    if(!windows.length){
      stop('invalid_date_range');
    }

    const query=makeQuery(handle,start,cutoff);

    let cursor='';
    let rows=[];
    let successful=0;

    const visited=new Set(); const startedAt=Date.now();

    const limit=id==='twex'
      ?windows.length+1
      :id==='apify'?1:pageLimit;

    for(let page=0;page<limit;page++){ if(id==="twex"&&page===windows.length&&Date.now()-startedAt>18000)break;

      try{
        signal?.throwIfAborted();

        const budget=await allowance(id,signal);

        let batch;
        let next='';

        if(id==='twex'){

          const top=page===windows.length; const window=top?{start,cutoff}:windows[page];

          const windowQuery=top?("from:"+handle+" @0xIntuition since:"+start.slice(0,10)+" until:"+cutoff.slice(0,10)+" -filter:replies -filter:retweets"):makeQuery(
            handle,
            window.start,
            window.cutoff
          );

          await reserve(id,budget,300);

          const json=await request(
            id,
            '/twitter/advanced_search/page',
            {
              signal,
              payload:{
                searchTerms:[windowQuery],
                sortBy:top?'Top':'Latest',
                next_cursor:''
              }
            }
          );

          if(json.code!==200||
             !Array.isArray(json.data)||
             json.data.length>20){
            stop('invalid_provider_response');
          }

          batch=json.data;

        }else if(id==='insight'){

          const params=new URLSearchParams({
            query,
            sort:'latest'
          });

          if(cursor)params.set('cursor',cursor);

          const path='/v1/twitter/search/tweets?'+params;

          const quote=await request(
            id,
            path+'&dry_run=1',
            {signal}
          );

          const max=quote.data?.dry_run?.credits_max;

          if(quote.success!==true||
             quote.credits_used!==0||
             !credit(max)||
             max<1||
             max>50){
            stop('uncertified_quote');
          }

          await reserve(
            id,
            budget,
            budget.trial?1:max
          );

          const json=await request(
            id,
            path,
            {signal}
          );

          if(json.success!==true||
             !Array.isArray(json.data?.items)){
            stop('invalid_provider_response');
          }

          batch=json.data.items;

          next=json.pagination?.has_more
            ?json.pagination.next_cursor
            :'';

        }else{

          await reserve(id,budget,10,5);

          batch=await request(
            id,
            '/v2/actors/apidojo~twitter-scraper-lite/run-sync-get-dataset-items?maxTotalChargeUsd=0.10&timeout=30&restartOnError=false&forcePermissionLevel=LIMITED_PERMISSIONS&limit=10',
            {
              signal,
              payload:{
                searchTerms:[query],
                sort:'Latest',
                maxItems:10
              },
              timeout:35000
            }
          );

          if(!Array.isArray(batch)||
             batch.some(row=>row?.demo)){
            stop('invalid_provider_response');
          }
        }

        successful++;

        rows.push(
          ...batch.map(
            row=>normalizeProviderPost(id,row,handle)
          ).filter(Boolean)
        );

        if(id==='twex'){
          continue;
        }

        if(!batch.length||
           typeof next!=='string'||
           !next||
           next.length>2048||
           visited.has(next)){
          break;
        }

        visited.add(next);
        cursor=next;

      }catch(error){

        if(error instanceof ProviderError&&
           error.code==='quota_store_unavailable'){
          throw error;
        }

        if(id==='twex'&&
           !signal?.aborted&&
           error instanceof ProviderError&&
           ['provider_unavailable','provider_http_503','provider_http_502','provider_http_504'].includes(error.code)&&
           page<limit-1){
          continue;
        }

        if(!successful)throw error;

        break;
      }
    }

    if(!successful){
      stop('provider_unavailable');
    }

    return rows;
  }

  return {allowance,pages};
}

function engagementCount(value){

  if(typeof value==='string'){
    if(!/^\d+$/.test(value))return null;

    value=Number(value);
  }

  return Number.isSafeInteger(value)&&value>=0
    ?value
    :null;
}

export function normalizeProviderPost(
  source,
  row,
  handle
){

  const post=source==='insight'
    ?row?.post
    :row;

  if(!post||
     post.demo||
     post.flags?.deleted||
     post.user?.protected||
     post.author?.protected||
     post.author?.isProtected){
    return null;
  }

  const author=source==='twex'
    ?post.user?.screen_name
    :source==='insight'
      ?post.author?.username
      :post.author?.userName??
       post.author?.username;

  if(normalizeX(author)!==handle){
    return null;
  }

  const text=post.content?.text??
    post.full_text??
    post.text;

  const replyTarget=normalizeX(
    post.in_reply_to_screen_name??
    post.inReplyToUsername??
    ''
  );

  const replyId=post.in_reply_to_status_id_str??
    post.in_reply_to_status_id??
    post.inReplyToId;

  const isRepost=Boolean(
    post.retweeted_tweet?.id||
    post.retweetedTweet?.id||
    post.isRetweet||
    /^RT @/i.test(text??'')||
    ['repost','retweet'].includes(post.kind)
  );

  const isReply=Boolean(
    replyTarget||
    (replyId&&String(replyId)!=='0')||
    post.isReply||
    post.kind==='reply'
  );

  const isQuote=Boolean(
    post.is_quote_status||
    post.isQuote||
    post.kind==='quote'
  );

  const kind=isRepost
    ?'repost'
    :isReply
      ?'reply'
      :isQuote
        ?'quote'
        :source!=='insight'||
         ['post','tweet','original'].includes(post.kind)
          ?'original'
          :null;

  const id=post.tweet_id??post.id;

  const timestamp=post.published_at??
    post.created_at_datetime??
    post.created_at??
    post.createdAt;

  if(!kind||
     typeof id!=='string'||
     typeof text!=='string'||
     typeof timestamp!=='string'){
    return null;
  }

  const likes=source==='twex'
    ?engagementCount(post.favorite_count)
    :source==='apify'
      ?engagementCount(post.likeCount)
      :null;

  const views=source==='twex'
    ?engagementCount(post.view_count)
    :source==='apify'
      ?engagementCount(post.viewCount)
      :null;

  const reposts=source==='twex'
    ?engagementCount(post.retweet_count)
    :source==='apify'
      ?engagementCount(post.retweetCount)
      :null;

  return {
    id,
    timestamp,
    text:text.slice(0,16000),
    kind,
    source,
    contextAccount:replyTarget??undefined,

    engagement:{
      likes:isRepost?null:likes,
      views:isRepost?null:views,
      reposts:isRepost?null:reposts
    }
  };
}