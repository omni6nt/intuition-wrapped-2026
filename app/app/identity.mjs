export const classificationVersion='identity-2026.1';
export const identities=['Architect','Weaver','Believer','Oracle','Connector','Signal','Explorer','Eternal'];
const count=n=>Number.isSafeInteger(n)&&n>=0;

// Order resolves exact ties. Each eligible dimension saturates at twice threshold.
export function classifyIdentity(value={}){
 const evidence={
  Architect:[[value.atoms,10],[value.atoms>=5?value.triples:null,10]],
  Weaver:[[value.triples,5],[value.triples>=2?value.predicates:null,4]],
  Believer:[[value.verifiedBondDays,30]],
  Oracle:[[value.predicates,5],[value.vaults,5]],
  Connector:[[value.connectedCreators,8],[value.socialAccounts,8]],
  Signal:[[value.originalPosts,4],[value.replies,8]],
  Explorer:[[value.terms,20],[value.projects,5]],
  Eternal:[[value.activeDays,45],[value.streak,14]],
 };
 const ranked=identities.flatMap(name=>{
  const qualified=evidence[name].filter(([n,min])=>count(n)&&n>=min);
  if(!qualified.length)return [];
  const affinity=Math.max(...qualified.map(([n,min])=>Math.min(n/min,2)/2));
  const score=Math.min(1,affinity*.9+Math.min(qualified.length-1,1)*.1);
  return [{name,score,qualified:qualified.length}];
 }).sort((a,b)=>b.score-a.score||identities.indexOf(a.name)-identities.indexOf(b.name));
 return {version:classificationVersion,identity:ranked[0]?.name??null,ranked};
}

export function earnedAchievements({atoms,triples,streak,terms,verifiedBondDays}={}){
 return [[atoms,10,'Knowledge Farmer'],[triples,3,'Triple Threat'],[streak,7,'Never Missed a Beat'],[terms,10,'Knowledge Explorer'],[verifiedBondDays,90,'Diamond Conviction']]
  .filter(([n,min])=>count(n)&&n>=min).map(([, ,label])=>label);
}
