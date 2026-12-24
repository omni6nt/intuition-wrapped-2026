export const socialPolicy=Object.freeze({
  enabled:false,
  reason:'no_certified_zero_cost_provider',
  version:'social-policy-1'
});

export const relevanceVersion='intuition-relevance-4';

export function normalizeX(input){
  if(typeof input!=='string')return null;

  const value=input.trim().replace(/^@/,'');

  return /^[a-z0-9_]{1,15}$/i.test(value)
    ?value.toLowerCase()
    :null;
}

const names=/\b(?:intuition protocol|gtrust)\b/i;

const tags=/(?:^|[^a-z0-9_])(?:@0xintuition|#intuitionprotocol|#intuition)\b/i;

const ecosystem=/\bintuition\b/i;

const culture=/(?:\u{1F441}|\(?3\s*,\s*3\)?|\$TRUST\b|\btrust\s+the\s+process\b)/iu;

const trustProcess=/\btrust\s+the\s+process\b/i;

const tokenProcess=/\$TRUST\s+the\s+process\b/i;

const gTrust=/\bgtrust\b/i;

const threeThree=/(?:^|[^\d])\(?3\s*,\s*3\)?(?!\d)/;

const kinds=new Set([
  'original',
  'reply',
  'quote',
  'repost'
]);

function count(value){
  return Number.isSafeInteger(value)&&value>=0
    ?value
    :null;
}

export function normalizeRelevantPosts(
  records,
  {start,cutoff}
){

  const first=Date.parse(start);
  const end=Date.parse(cutoff);

  if(!Number.isFinite(first)||
     !Number.isFinite(end)||
     first>=end){
    return [];
  }

  const seen=new Map();

  for(const post of records){

    if(typeof post?.id!=='string'||
       !/^\d{1,25}$/.test(post.id)||
       typeof post.text!=='string'){
      continue;
    }

    const timestamp=Date.parse(post.timestamp);

    if(!Number.isFinite(timestamp)||
       timestamp<first||
       timestamp>=end){
      continue;
    }

    if(!kinds.has(post.kind)){
      continue;
    }

    const text=post.text;

    const contextAccount=normalizeX(
      post.contextAccount??''
    );

    const relevant=
      names.test(text)||
      tags.test(text)||
      tokenProcess.test(text)||
      (ecosystem.test(text)&&culture.test(text))||
      contextAccount==='0xintuition';

    if(!relevant){
      continue;
    }

    const authored=post.kind!=='repost';

    const normalized={
      intuitionTagged:/(?:^|[^a-z0-9_])@0xintuition(?![a-z0-9_])/i.test(text),
      id:post.id,

      timestamp:new Date(
        timestamp
      ).toISOString(),

      kind:post.kind,

      source:typeof post.source==='string'
        ?post.source
        :'unknown',

      contextAccount:post.kind==='reply'
        ?contextAccount
        :null,

      engagement:{
        likes:authored
          ?count(post.engagement?.likes)
          :null,

        views:authored
          ?count(post.engagement?.views)
          :null,

        reposts:authored
          ?count(post.engagement?.reposts)
          :null
      },

      expressions:{
        gTrust:authored&&gTrust.test(text),

        threeThree:authored&&
          threeThree.test(text),

        trustProcess:authored&&
          trustProcess.test(text)
      }
    };

    const previous=seen.get(post.id);

    if(!previous){
      seen.set(post.id,normalized);
      continue;
    }

    if(previous.kind!==normalized.kind||
       previous.timestamp!==normalized.timestamp){
      continue;
    }

    for(const field of [
      'likes',
      'views',
      'reposts'
    ]){
      if(previous.engagement[field]===null){
        previous.engagement[field]=
          normalized.engagement[field];
      }
    }

    previous.intuitionTagged=previous.intuitionTagged||normalized.intuitionTagged;
    if(!previous.contextAccount){
      previous.contextAccount=
        normalized.contextAccount;
    }
  }

  return [...seen.values()].sort(
    (a,b)=>
      a.timestamp.localeCompare(b.timestamp)||
      a.id.localeCompare(b.id)
  );
}

function summarizeEngagement(posts,field){

  let total=0;
  let measured=0;

  for(const post of posts){

    const value=count(
      post.engagement?.[field]
    );

    if(value===null){
      continue;
    }

    if(!Number.isSafeInteger(total+value)){
      return {
        total:null,
        measuredPosts:measured,
        eligiblePosts:posts.length,
        complete:false
      };
    }

    total+=value;
    measured++;
  }

  return {
    total:measured>0?total:null,
    measuredPosts:measured,
    eligiblePosts:posts.length,
    complete:posts.length>0&&
      measured===posts.length
  };
}

function standoutPost(originals){

  const candidates=originals.filter(
    post=>post.intuitionTagged===true&&count(post.engagement?.likes)!==null
  );

  if(!candidates.length){
    return null;
  }

  candidates.sort((a,b)=>{

    const likes=
      b.engagement.likes-
      a.engagement.likes;

    if(likes!==0)return likes;

    const reposts=
      (b.engagement.reposts??-1)-
      (a.engagement.reposts??-1);

    if(reposts!==0)return reposts;

    const views=
      (b.engagement.views??-1)-
      (a.engagement.views??-1);

    if(views!==0)return views;

    return a.timestamp.localeCompare(
      b.timestamp
    )||a.id.localeCompare(b.id);
  });

  const post=candidates[0];

  if(post.engagement.likes===0&&
     !(post.engagement.reposts>0)&&
     !(post.engagement.views>0)){
    return null;
  }

  return {
    id:post.id,
    timestamp:post.timestamp,
    url:`https://x.com/i/web/status/${post.id}`,
    likes:post.engagement.likes,
    views:post.engagement.views,
    reposts:post.engagement.reposts,
    rankedBy:'likes'
  };
}

export function summarizeSocialPosts(
  posts,
  handle
){

  const counts={
    original:0,
    reply:0,
    quote:0,
    repost:0
  };

  const expressions={
    gTrust:0,
    threeThree:0,
    trustProcess:0
  };

  const replyTargets=new Set();

  const account=normalizeX(handle??'');

  let repliesWithTarget=0;

  for(const post of posts){

    if(!kinds.has(post.kind)){
      continue;
    }

    counts[post.kind]++;

    if(post.kind==='repost'){
      continue;
    }

    for(const field of Object.keys(expressions)){
      if(post.expressions?.[field]===true){
        expressions[field]++;
      }
    }

    if(post.kind==='reply'){

      const target=normalizeX(
        post.contextAccount??''
      );

      if(target){
        repliesWithTarget++;

        if(target!==account){
          replyTargets.add(target);
        }
      }
    }
  }

  const authored=posts.filter(
    post=>['original','reply','quote']
      .includes(post.kind)
  );

  const originals=authored.filter(
    post=>post.kind==='original'
  );

  const engagement={
    likes:summarizeEngagement(
      authored,'likes'
    ),

    views:summarizeEngagement(
      authored,'views'
    ),

    reposts:summarizeEngagement(
      authored,'reposts'
    )
  };

  return {
    totalPosts:posts.length,

    authoredPosts:authored.length,

    counts,

    engagement,

    expressions,

    connections:{
      distinctReplyTargets:
        replyTargets.size,

      repliesWithTarget,

      totalReplies:counts.reply
    },

    standout:standoutPost(originals)
  };
}

export function combinedDates(
  walletDates=[],
  socialDates=[]
){

  const dates=[
    ...new Set(
      [...walletDates,...socialDates]
        .filter(x=>
          typeof x==='string'&&
          /^\d{4}-\d{2}-\d{2}$/.test(x)&&
          Number.isFinite(Date.parse(x))&&
          new Date(x).toISOString().startsWith(x)
        )
    )
  ].sort();

  const months={};

  let streak=0;
  let current=0;
  let previous=-Infinity;

  for(const date of dates){

    const day=Date.parse(date);

    const month=date.slice(0,7);

    current=day-previous===86400000
      ?current+1
      :1;

    streak=Math.max(streak,current);

    previous=day;

    months[month]=(months[month]??0)+1;
  }

  const peak=Object.keys(months).sort(
    (a,b)=>months[b]-months[a]||
      a.localeCompare(b)
  )[0]??null;

  return {
    dates,
    first:dates[0]??null,
    activeDays:dates.length,
    streak,
    peak,
    months
  };
}