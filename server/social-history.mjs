import {DatabaseSync} from 'node:sqlite';
import {edition} from '../app/app/edition.mjs';
import {combinedDates,normalizeRelevantPosts,normalizeX,relevanceVersion} from '../app/app/social.mjs';
import {configuredProviders,providerClients,ProviderError,providerNames} from './social-providers.mjs';

export function makeSocialHistory({env=process.env,dbPath='.social-history.sqlite',fetcher,now=Date.now}={}){
 const enabled=configuredProviders(env), pending=new Map();
 if(!enabled.length)return {enabled:false,lookup:async()=>({status:'unavailable',reason:'disabled'})};
 const db=new DatabaseSync(dbPath);
 db.exec(`PRAGMA busy_timeout=1500;
  CREATE TABLE IF NOT EXISTS quota (key TEXT PRIMARY KEY, used INTEGER NOT NULL, requests INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS cooldown (provider TEXT PRIMARY KEY, until INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS cache (key TEXT PRIMARY KEY, expires INTEGER NOT NULL, body TEXT NOT NULL);`);
 const reserveStatement=db.prepare(`INSERT INTO quota (key,used,requests) VALUES (?,?,1)
  ON CONFLICT(key) DO UPDATE SET used=used+excluded.used, requests=requests+1
  WHERE used+excluded.used<=? AND requests<?`);
 const cached=db.prepare('SELECT body FROM cache WHERE key=? AND expires>?');
 const save=db.prepare('INSERT OR REPLACE INTO cache (key,expires,body) VALUES (?,?,?)');
 const expire=db.prepare('DELETE FROM cache WHERE expires<=?');
 const cooldown=db.prepare('SELECT until FROM cooldown WHERE provider=?');
 const cool=db.prepare('INSERT OR REPLACE INTO cooldown (provider,until) VALUES (?,?)');
 const client=providerClients({env,fetcher,now});
 function reserve(id,budget,units,maxRequests=100){
  if(units>budget.remaining||units>budget.ceiling||reserveStatement.run(`${id}:${budget.window}`,units,budget.ceiling,maxRequests).changes!==1)throw new ProviderError('free_allowance_exhausted');
 }
 async function retrieve(handle,key){
  let reason='no_observed_posts', queried=false;
  const signal=AbortSignal.timeout(45000);
  for(const id of enabled){
   if(signal.aborted)break;
   if((cooldown.get(id)?.until??0)>now()){reason='rate_limited';continue;}
   try{
    const rows=await client.pages(id,handle,edition.start,edition.cutoff,reserve,signal);
    queried=true;
    const posts=normalizeRelevantPosts(rows,{start:edition.start,cutoff:edition.cutoff});
    const counts={original:0,reply:0,quote:0,repost:0};
    for(const post of posts)counts[post.kind]++;
    const active=posts.filter(p=>p.kind!=='repost');
    if(!active.length)continue;
    const activity=combinedDates(active.map(p=>p.timestamp.slice(0,10)));
    const result={status:'observed',coverage:'partial',provider:providerNames[id],handle,cutoff:edition.cutoff,activity,counts};
    expire.run(now());save.run(key,now()+3600000,JSON.stringify(result));
    return result;
   }catch(error){
    reason=error instanceof ProviderError?error.code:'provider_unavailable';
    if(reason==='rate_limited')cool.run(id,Math.max(now()+60000,Number.isFinite(error.retryAt)?error.retryAt:0));
   }
  }
  return queried?{status:'empty_in_scope',reason:'no_observed_posts'}:{status:'unavailable',reason};
 }
 return {enabled:true,close:()=>db.close(),lookup(handle){
  if(!handle||normalizeX(handle)!==handle)return Promise.resolve({status:'invalid'});
  const key=`${edition.id}:${edition.cutoff}:${relevanceVersion}:social-1:${handle}`;
  expire.run(now());
  const hit=cached.get(key,now());
  if(hit)return Promise.resolve(JSON.parse(hit.body));
  if(pending.has(key))return pending.get(key);
  if(pending.size)return Promise.resolve({status:'unavailable',reason:'busy'});
  const work=retrieve(handle,key).finally(()=>pending.delete(key));
  pending.set(key,work);
  return work;
 }};
}
