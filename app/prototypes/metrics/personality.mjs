// Independent, monotonic pilot rules. Partial positive evidence can unlock; absence cannot.
export const RULE_VERSION='2026-universal-pilot-3';
const read=(x,group,key,min)=>{const g=x[group],v=g?.metrics?.[key];if(!['partial','complete'].includes(g?.coverage)||!Number.isSafeInteger(v)||v<0)return null;return v>=min?true:g.coverage==='complete'?false:null;};
const metric=(g,k,n)=>x=>read(x,g,k,n);
const any=(...r)=>x=>{const a=r.map(f=>f(x));return a.includes(true)?true:a.includes(null)?null:false;};
const all=(...r)=>x=>{const a=r.map(f=>f(x));return a.includes(false)?false:a.includes(null)?null:true;};
const atLeast=(n,...r)=>x=>{const a=r.map(f=>f(x)),yes=a.filter(v=>v===true).length;return yes>=n?true:yes+a.filter(v=>v===null).length>=n?null:false;};
const g=(k,n)=>metric('graph',k,n),b=(k,n)=>metric('bond',k,n),s=(k,n)=>metric('social',k,n),c=(k,n)=>metric('connections',k,n);
const language=(k,n)=>x=>read({social:{coverage:x.social?.coverage,metrics:x.social?.metrics?.language}},'social',k,n);
const dimensions=[any(g('atoms',1),g('triples',1)),g('positiveDepositVaults',1),b('interactions',1),any(c('otherCreators',1),c('otherDepositors',1)),s('posts',1)];
// Alternative evidence paths are independent; qualitative evidence must be reviewed, not inferred from keywords.
export const paths={
 Architect:[['graph','atoms',10],['graph','triples',5],['social','documentedConstructivePosts',5]],
 Oracle:[['graph','positiveDepositVaults',5],['social','documentedDiscoveryPosts',5]],
 Believer:[['bond','commitmentEvents',1],['social','documentedCommitmentDays',30]],
 Sentinel:[['graph','streak',7],['social','streak',7],['graph','activeDays',30],['social','activeDays',30]],
 Pioneer:[['graph','firstQuarterActiveDays',1],['social','firstQuarterActiveDays',1]],
 Explorer:[['graph','entities',20],['social','documentedProjects',5]],
 Connector:[['connections','otherCreators',10],['connections','otherDepositors',10],['social','connections',10]],
 Signal:[['connections','observedSupportedCreations',5],['social','tags',5]],
 Chronicler:[['graph','documentedRecords',5],['social','documentedEducationalPosts',5]],
 Catalyst:[['connections','observedSupportedCreations',3],['social','documentedParticipationPosts',3]],
 Visionary:[['graph','documentedOriginalContributions',3],['social','documentedOriginalContributions',3]],
 Ascendant:[['graph','documentedGrowthPeriods',2],['social','documentedGrowthPeriods',2]]
};
const descriptions={Architect:'You helped create collective knowledge.',Oracle:'You discovered and supported knowledge.',Believer:'Your commitment left a record.',Sentinel:'You kept showing up.',Pioneer:'Your documented year began early.',Explorer:'You explored diverse corners of the ecosystem.',Connector:'Your activity connected with other contributors.',Signal:'You helped knowledge reach others.',Chronicler:'You documented or explained the ecosystem.',Catalyst:'Your contributions attracted participation.',Visionary:'You made documented original contributions.',Ascendant:'Your documented activity grew over time.'};
export const archetypes=Object.fromEntries(Object.entries(paths).map(([name,criteria])=>[name,{rule:any(...criteria.map(([group,key,min])=>metric(group,key,min))),description:descriptions[name]}]));
// Retain a multidimensional path to Catalyst as an additional pilot option.
archetypes.Catalyst.rule=any(archetypes.Catalyst.rule,atLeast(3,...dimensions));
const achievements={'Knowledge Farmer':g('atoms',10),'Triple Threat':g('triples',3),'Never Missed a Beat':any(g('streak',7),s('streak',7)),'Knowledge Explorer':g('entities',10),'Diamond Conviction':b('participationDays',90),'First Signal':g('firstQuarterActiveDays',1),'Certified gTRUST Merchant':language('gtrust',10),'Third Eye Activated':language('eye',10),'3,3 Enjoyer':language('threeThree',5),'The Loudspeaker':s('posts',100),'Silent Believer':all(b('commitmentEvents',1),x=>x.social?.coverage==='complete'&&x.social.metrics?.posts===0?true:read(x,'social','posts',1)===true?false:null)};
const state=v=>v===true?'unlocked':v===false?'locked':'unknown';
export function evaluatePersonality(inputs,{primaryPreference}={}){
 const states=Object.fromEntries(Object.entries(archetypes).map(([k,v])=>[k,state(v.rule(inputs))]));
 const unlocked=Object.keys(states).filter(k=>states[k]==='unlocked');
 const evidence=Object.fromEntries(Object.entries(paths).map(([name,criteria])=>[name,criteria.filter(([g,k,n])=>read(inputs,g,k,n)===true).map(([group,key,threshold])=>({group,key,threshold,value:inputs[group].metrics[key]}))]));
 if(states.Catalyst==='unlocked'&&atLeast(3,...dimensions)(inputs)===true)evidence.Catalyst.push({group:'combined',key:'participationDimensions',threshold:3,value:dimensions.filter(f=>f(inputs)===true).length});
 // Saturating threshold-relative affinity, not a population percentile. Scores are presentation heuristics only.
 const affinities=Object.fromEntries(unlocked.map(name=>[name,Math.round(100*Math.max(...evidence[name].map(e=>e.value/(e.value+e.threshold))))]));
 const suggestedPrimary=[...unlocked].sort((a,b)=>affinities[b]-affinities[a]||a.localeCompare(b,'en'))[0]??null;
 const badges=Object.fromEntries(Object.entries(achievements).map(([k,f])=>[k,state(f(inputs))]));
 badges.Multidimensional=state(atLeast(5,...Object.values(archetypes).map(v=>v.rule))(inputs));
 return {version:RULE_VERSION,states,unlocked,evidence,affinities,suggestedPrimary,primary:unlocked.includes(primaryPreference)?primaryPreference:suggestedPrimary,achievements:badges};
}
// Adapt existing prototype summaries without claiming complete annual coverage.
export function personalityInputs({wallet,bond,connections,social}={}){const w=wallet?.metrics,a=w?.activity;const events=[bond?.deposit?.events,bond?.withdraw?.events,bond?.reward?.events].filter(Number.isSafeInteger);const quarter=a?.months?Object.entries(a.months).some(([k,v])=>/^2026-0[123]$/.test(k)&&v>0)?1:null:null;return {graph:{coverage:wallet?.coverage==='unavailable'?'unavailable':'partial',metrics:{atoms:w?.atomsCreated,triples:w?.triplesCreated,entities:w?.uniqueTerms,positiveDepositVaults:w?.positiveDepositVaults,streak:a?.streak,activeDays:a?.activeDays,firstQuarterActiveDays:quarter}},bond:{coverage:'partial',metrics:{interactions:events.length?events.reduce((a,b)=>a+b,0):null,commitmentEvents:bond?.deposit?.events,participationDays:null}},connections:{coverage:connections?.coverage??'unavailable',metrics:{otherCreators:connections?.metrics?.observedOtherCreators,otherDepositors:connections?.metrics?.observedOtherDepositors,observedSupportedCreations:connections?.metrics?.createdTermsReceivingDeposits}},social:social??{coverage:'unavailable',metrics:null}};}
export function narrative(inputs,result=evaluatePersonality(inputs)){const cards=[];const add=(group,key,label,copy)=>{const source=inputs[group],v=source?.metrics?.[key];if(source?.coverage==='unavailable'||!Number.isSafeInteger(v)||v<0||(!v&&source.coverage!=='complete'))return;cards.push({label,value:v,coverage:source.coverage,copy:copy(v),qualifier:source.coverage==='complete'?'Within verified scope':'Observed activity; coverage incomplete'});};add('graph','atoms','Atoms created',n=>n===0?'Your recorded journey took another path.':n===1?'One atom. A new point in the universe.':'You left '+n+' points of knowledge behind.');add('graph','triples','Triples created',n=>n?`${n} ways to connect knowledge.`:'No triples in the verified scope.');add('graph','streak','Activity streak',n=>n>=7?'Consistency looks good on you.':`${n} consecutive active days.`);add('bond','commitmentEvents','TrustBonding events',n=>n?'Your commitment left a record.':'No commitment events in the verified scope.');const social=inputs.social;for(const [key,label,copy] of [['gtrust','gTRUST','Good morning had competition.'],['threeThree','3,3','A familiar ritual.'],['eye','Eye emoji','Eyes on the ecosystem.']]){const v=social?.metrics?.language?.[key];if(social?.coverage!=='unavailable'&&Number.isSafeInteger(v)&&v>0)cards.push({label,value:v,coverage:social.coverage,copy,qualifier:social.coverage==='complete'?'Within verified scope':'Observed activity; coverage incomplete'});}return {cards,identities:result.unlocked.map(name=>({name,description:archetypes[name].description})),closing:result.unlocked.length?'Your year, in more than one dimension.':'Every journey has its own shape.'};}
