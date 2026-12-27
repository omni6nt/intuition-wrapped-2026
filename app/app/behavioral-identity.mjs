import { identities } from './identity.mjs';
export const behavioralVersion='identity-2026.5';
// Every part of Eternal must reach this: about 450 transactions, 90 atoms, 90 triples and 270 vaults.
export const eternalAt=.9;
const n=v=>Number.isFinite(v)&&v>=0?v:0;
const scale=(v,t)=>n(v)/(n(v)+t/2);
const ratio=(a,b)=>b>0?Math.min(1,a/b):0;
const mean=(...v)=>v.reduce((a,b)=>a+b,0)/v.length;
const known=v=>Number.isFinite(v)&&v>=0;
const avg=(...v)=>{const k=v.filter(known);return k.length?mean(...k):0;};
const scores=()=>Object.fromEntries(identities.map(k=>[k,0]));
export function sourceScores(metrics){
 const w=metrics.wallet,x=metrics.social,W=scores(),X=scores();
 if(w){
 const a=n(w.atoms),t=n(w.triples),tx=n(w.transactions),terms=n(w.terms),v=n(w.vaults),c=n(w.creators),d=n(w.depositors),s=n(w.supportedCreations),created=a+t;
 W.Architect=scale(a,20);
 W.Weaver=scale(t,20);
 // Both parts must be strong: many vaults, and most of what you touched backed with TRUST.
 // A term can have two vaults, one for each curve, so the share counts terms.
 // The amount does not matter, so a big wallet has no advantage. Withdrawing lowers it by a
 // fifth at most, because that TRUST can include gains or deposits from before 2026.
 const put=n(w.depositedTrust),withdrawn=put>0?Math.min(1,n(w.redeemedTrust)/put):0;
 W.Believer=known(w.terms)&&terms>0?scale(v,60)*ratio(n(w.backedTerms??v),terms)*(1-.2*withdrawn):0;
 W.Oracle=mean(scale(d,20),scale(s?d/s:0,1));
 W.Connector=avg(known(w.creators)?scale(c,30):null,known(w.depositors)?scale(d,30):null);
 W.Signal=avg(scale(s,30),created?ratio(s,created):null);
 W.Explorer=avg(scale(terms,100),tx?terms/(terms+tx):null);
 W.Eternal=Math.min(scale(tx,100),scale(a,20),scale(t,20),scale(v,60));
 if(a<5)W.Architect=0;if(t<5)W.Weaver=0;if(v<4)W.Believer=0;if(d<3||s<1)W.Oracle=0;if(c+d<8)W.Connector=0;if(s<4)W.Signal=0;if(terms<10)W.Explorer=0;if(tx<30||a<3||t<3||v<3)W.Eternal=0;
 }
 if(x){
 const o=n(x.originals),r=n(x.replies),total=o+r,c=n(x.connections),culture=Math.max(n(x.gTrust),n(x.threeThree),n(x.trustProcess)),likes=n(x.likes),views=n(x.views),reposts=n(x.reposts);
 X.Architect=scale(o,20);
 X.Weaver=avg(scale(r,30),c?1-ratio(c,r):null);
 X.Believer=avg(scale(culture,12),total?ratio(culture,total):null);
 X.Oracle=mean(scale(likes,100),scale(x.likesPerMeasuredPost,15));
 X.Connector=avg(scale(c,20),r?ratio(c,r):null);
 X.Signal=mean(scale(views,3000),scale(reposts,20));
 X.Explorer=avg(scale(c,12),r?ratio(c,r):null,scale(o,10));
 X.Eternal=Math.min(scale(total,60),scale(o,15),scale(r,25),scale(culture,10));
 if(o<4)X.Architect=0;if(r<8||!c)X.Weaver=0;if(culture<4)X.Believer=0;if(total<4||n(x.likesMeasured)<4)X.Oracle=0;if(c<5)X.Connector=0;if(total<4||views<300||reposts<2)X.Signal=0;if(c<5||o<3)X.Explorer=0;if(total<25||o<5||r<8||culture<3)X.Eternal=0;
 }
 return {wallet:W,social:X};
}
export function classifyBehavior(metrics={}){
 const {wallet,social}=sourceScores(metrics);
 const ranked=identities.map(name=>({name,score:metrics.wallet&&metrics.social?(wallet[name]&&social[name]?mean(wallet[name],social[name]):Math.max(wallet[name],social[name])):metrics.wallet?wallet[name]:social[name],wallet:wallet[name],social:social[name]})).filter(v=>v.score>=.35&&(v.wallet>=.5||v.social>=.5)).sort((a,b)=>b.score-a.score||Math.min(b.wallet,b.social)-Math.min(a.wallet,a.social)||a.name.localeCompare(b.name));
 // Eternal is the lowest of its parts, so it could never outrank Architect or Weaver on
 // score alone. A wallet that is strong in every part gets it first.
 const eternal=ranked.findIndex(v=>v.name==='Eternal'&&v.score>=eternalAt);
 if(eternal>0)ranked.unshift(...ranked.splice(eternal,1));
 const primary=ranked[0];
 const secondary=ranked.slice(1).find(v=>v.score>=.5&&v.score>=primary.score*.75);
 return {version:behavioralVersion,identity:primary?.name??null,secondary:secondary?.name??null,ranked};
}
// A quiet wallet clears no threshold. It still gets the identity it leans towards.
export function closestIdentity(metrics={}){
 if(!(metrics.wallet?.transactions>0))return null;
 const [name,score]=Object.entries(sourceScores(metrics).wallet).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))[0];
 return score>0?name:'Explorer';
}
export function behavioralAchievements({wallet:w,social:x}={}){
 return [[w?.atoms,10,'Knowledge Farmer'],[w?.triples,3,'Triple Threat'],[w?.terms,10,'Knowledge Explorer'],[x?.originals,10,'Original Signal'],[x?.replies,20,'Conversation Starter'],[x?.gTrust,10,'gTrust Regular']].filter(([v,t])=>n(v)>=t).map(([, ,label])=>label);
}
