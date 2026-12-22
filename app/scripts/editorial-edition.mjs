import { readFile, writeFile } from 'node:fs/promises';
const root=new URL('../',import.meta.url);
const lookup=async path=>JSON.parse((await readFile(new URL(path,root),'utf8')).replace(/^\ufeff/,''));
const evidence=await lookup('evidence/production-live.json');
const endExclusive='2026-12-17T00:00:00Z';
const startInclusive='2026-01-01T00:00:00Z';
const sources={
  'january-recap':'https://medium.com/0xintuition/the-state-of-trust-january-2026-9490180c7033',
  'cohort-one':'https://medium.com/0xintuition/grant-recipients-cohort-1-featured-post-5a8c97f45008',
  'tns-forum':'https://atlas.discourse.group/t/integrating-tns-with-intuition/1238',
  'nexura-forum':'https://atlas.discourse.group/t/nexura-grant-application/1203',
  'immunefi':'https://immunefi.com/bug-bounty/intuition/resources/',
  'official-media':'https://intuition.systems/media',
  'founder-manifesto':'https://medium.com/0xintuition/an-information-finance-manifesto-205ec34f6d32',
  'contract-releases':'https://github.com/0xIntuition/intuition-contracts-v2/releases',
  'hosted-graph':'https://www.docs.intuition.systems/docs/build/read-with-sdk',
};
const src=Object.entries(sources).map(([id,url])=>({id,url,verification:'public-source-reviewed'}));
const m=(id,date,title,description,category,sourceIds=[id])=>({id,date,title,description,category,sourceIds,datePrecision:'day',verification:'source-supported'});
const milestones=[
 m('january-recap','2026-02-02','The state of trust in January','The official January recap records improvements to deposits, onboarding and graph exploration in the Portal.','portal'),
 m('cohort-one','2026-02-04','The first grants cohort','Intuition introduced projects working on search, community engagement, naming and tooling, alongside the cohort workshop program.','grants'),
 m('tns-forum','2026-03-06','A .trust naming integration is proposed','Samoris opened a public discussion about mapping human-readable names to Intuition identities. The thread records a proposal.','governance'),
 m('immunefi','2026-07-08','Intuition bug bounty resources','Immunefi dates its Intuition program resources to July 8 and identifies the V2 core smart contracts in scope.','security'),
 m('world-cup','2026-07-17','World Cup curation spotlight','The official media archive lists a curator spotlight on putting World Cup information onchain.','culture',['official-media']),
 m('agent-reputation','2026-07-21','ERC-8004 agent reputation','The official media archive records Intuition’s announcement that ERC-8004 agent reputation was live on the knowledge graph.','integration',['official-media']),
 m('8004scan','2026-08-04','Intuition and 8004scan','The official media archive dates a partnership announcement with 8004scan. The announcement is the event described here.','partnership',['official-media']),
 m('core-v110','2026-10-27','Mainnet MultiVault v1.1.0','The release notes identify block 10,007,923 and document delegated creation, multicall and FeeProxy changes.','protocol',['contract-releases']),
];
const people=(await lookup('data/contributors.json')).records;
const recurring={
 reuben:['cohort-one','nexura','nexura-forum'],nuel:['cohort-one','nexura','nexura-forum'],
 samoris:['tns-forum','tns'],billy:['founder-manifesto','ama'],
};
const contributors=people.filter(r=>recurring[r.id]).map(r=>({...r,sourceIds:recurring[r.id],
  selectionStatus:'verified_recurring',portrait:null,
  rationale:r.id==='reuben'||r.id==='nuel'?'Documented ongoing founder contribution, with cohort and June project evidence.':
    'Documented public contribution on distinct dates.',
  handle:r.id==='samoris'?'Samoris4':r.handle,
}));
const context=evidence.counts;
const names={atomsRows:'Indexed atom creation rows',triplesRows:'Indexed triple creation rows',depositsRows:'Indexed deposit rows',redemptionsRows:'Indexed redemption rows'};
const statistics=context?.endExclusive===endExclusive&&context?.startInclusive===startInclusive&&
  evidence.comparison?.matching?.address==='0x6e35cf57a41fa15ea0eae9c33e751b01a784fe7e'?
  Object.entries(names).flatMap(([id,title])=>Number.isSafeInteger(context.metrics[id])?[{
    id,title,value:context.metrics[id],unit:'rows',startInclusive,endExclusive,asOf:evidence.asOf,
    coverage:'partial',description:'Hosted V1 GraphQL aggregate · chain-wide completeness unverified',
    verification:'scoped_observed',sourceIds:['hosted-graph'],evidence:'evidence/production-live.json',
  }]:[]):[];
const edition={schemaVersion:1,dataset:'edition-evidence',dateCoverage:{startInclusive,endExclusive},sourceIds:src.map(r=>r.id),
  records:milestones, sources:src, contributors, statistics,
  partnerships:milestones.filter(r=>r.category==='partnership'),culturalMoments:milestones.filter(r=>r.category==='culture')};
await writeFile(new URL('data/edition-evidence.json',root),JSON.stringify(edition,null,2)+'\n');
