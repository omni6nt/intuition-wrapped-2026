const files=['sources','milestones-2026','ecosystem-projects','contributors','partnerships','cultural-moments','governance','network-statistics','edition-evidence'];
export function safeLink(value) {
  try { const url=new URL(value);return url.protocol==='https:'&&!url.username&&!url.password?url.href:null; }
  catch{return null;}
}
async function dataset(name) {
  const url=new URL('../data/'+name+'.json',import.meta.url);
  const response=await fetch(url);
  if(!response.ok)throw Error('Missing '+name);
  const data=await response.json();
  if(data.schemaVersion!==1||data.dataset!==name||!Array.isArray(data.records))throw Error('Invalid '+name);
  return name==='edition-evidence'?data:data.records;
}
export async function loadYear(){
  const settled=await Promise.allSettled(files.map(dataset));
  const result=Object.fromEntries(files.map((name,i)=>[name,settled[i].status==='fulfilled'?settled[i].value:[]]));
  result.missing=files.filter((name,i)=>settled[i].status==='rejected');
  const overlay=result['edition-evidence'];
  if(overlay?.sources){
    result.sources.push(...overlay.sources);
    result['milestones-2026'].push(...overlay.records);
    result.contributors=overlay.contributors;
    result['network-statistics'].push(...overlay.statistics);
    result.partnerships.push(...overlay.partnerships);
    result['cultural-moments'].push(...overlay.culturalMoments);
  }
  result.links=new Map(result.sources.map(source=>[source.id,safeLink(source.url)]).filter(([,url])=>url));
  return result;
}
export const yearChapters=[
  {id:'intro',title:'A Year of Intuition',mode:'eye',copy:'Every atom. Every conviction. Every voice. Explore a year of building and participation across Intuition.'},
  {id:'genesis',title:'Genesis',mode:'horizon',copy:'Intuition entered 2026 with mainnet already live. The January recap records work on the Portal and preparation for the first grants cohort.'},
  {id:'building',title:'Building Intuition',mode:'build',copy:'The protocol, its Portal, and its developer tools evolved throughout the year. The Portal gives people a public way to explore the graph. Intuition lists its separate consumer app as invite-only beta.'},
  {id:'beyond',title:'Beyond the Protocol',mode:'worlds',copy:'Builders worked across engagement, naming, knowledge and agent tools. Browse the documented projects and public announcements behind this chapter.'},
  {id:'language',title:'The Language of Trust',mode:'language',copy:'gTRUST, 3,3 and the eye appear throughout the community’s visual language. This chapter celebrates the expressions. Annual usage totals are unavailable.'},
  {id:'voices',title:'Voices of Intuition',mode:'network',copy:'Explore documented contributions from people across the community. This edition is alphabetical and continues to grow with verified records.'},
  {id:'timeline',title:'A Year to Remember',mode:'memories',copy:'Follow dated events, builder stories, protocol work and public announcements through the reporting window.'},
  {id:'next',title:'Beyond 2026',mode:'horizon',copy:'The Core project and its tools are open to builders. Thank you to everyone who helped make knowledge a shared project.'},
];
