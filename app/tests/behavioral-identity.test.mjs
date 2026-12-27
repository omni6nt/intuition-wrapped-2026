import test from 'node:test';
import assert from 'node:assert/strict';
import {classifyBehavior,sourceScores} from '../app/behavioral-identity.mjs';
const fixtures={wallet:[{atoms:20},{triples:20},{vaults:60,terms:60},{depositors:9,supportedCreations:3},{creators:15,depositors:15},{supportedCreations:30,atoms:30,triples:30},{terms:100,transactions:50},{transactions:200,atoms:30,triples:30,vaults:60}],social:[{originals:20},{replies:30,connections:2},{originals:12,replies:12,gTrust:12},{originals:4,likes:100,likesMeasured:4,likesPerMeasuredPost:25},{replies:20,connections:20},{originals:4,views:3000,reposts:20},{originals:10,replies:12,connections:12},{originals:15,replies:45,gTrust:10,connections:8}]};
const names=['Architect','Weaver','Believer','Oracle','Connector','Signal','Explorer','Eternal'];
for(const source of ['wallet','social'])for(let i=0;i<8;i++)test(`${source}: ${names[i]} evidence qualifies`,()=>{const m={[source]:fixtures[source][i]};assert.ok(sourceScores(m)[source][names[i]]>=.5);assert.ok(classifyBehavior(m).ranked.some(v=>v.name===names[i]));});
test('sparse evidence does not classify',()=>assert.equal(classifyBehavior({social:{originals:1}}).identity,null));
test('secondary omitted for single qualifying profile',()=>assert.equal(classifyBehavior({wallet:{atoms:20}}).secondary,null));
test('secondary is independently qualified',()=>assert.equal(classifyBehavior({wallet:{atoms:30,triples:20}}).secondary,'Weaver'));

test('creation strength grows without penalizing other creation',()=>{const score=w=>sourceScores({wallet:w}).wallet.Architect;assert.ok(score({atoms:75})>score({atoms:20}));assert.equal(score({atoms:75}),score({atoms:75,triples:198}));});
test('exact primary tie retains both qualifying identities',()=>{const r=classifyBehavior({wallet:{atoms:20,triples:20}});assert.equal(r.identity,'Architect');assert.equal(r.secondary,'Weaver');});
test('observed calibration wallet has no saturated scores',()=>{const r=classifyBehavior({wallet:{atoms:75,triples:198,transactions:480,terms:566,vaults:507,creators:23,depositors:33,supportedCreations:42}});assert.ok(r.ranked.every(v=>v.score<1));assert.equal(r.identity,'Weaver');});

const believer=w=>sourceScores({wallet:w}).wallet.Believer;
test('a few small deposits are not enough for Believer',()=>{
 for(const count of [4,10,17])assert.notEqual(classifyBehavior({wallet:{atoms:0,triples:0,transactions:count,terms:count,vaults:count}}).identity,'Believer');
});
test('both parts of Believer must be strong',()=>{
 assert.ok(believer({vaults:300,terms:310})>.85);
 assert.ok(believer({vaults:300,terms:1500})<.2);
 assert.ok(believer({vaults:5,terms:5})<.2);
});
test('Believer uses terms backed, not vaults, for its share',()=>{
 assert.ok(believer({vaults:227,backedTerms:197,terms:202})<believer({vaults:227,backedTerms:202,terms:202}));
});
test('the size of a wallet does not change Believer',()=>{
 const at=depositedTrust=>believer({vaults:200,terms:210,depositedTrust,redeemedTrust:0});
 assert.equal(at(2),at(2000000));
});
test('withdrawing lowers Believer by a fifth at most',()=>{
 const at=redeemedTrust=>believer({vaults:200,terms:210,depositedTrust:4000,redeemedTrust});
 assert.ok(at(0)>at(1000)&&at(1000)>at(4000));
 assert.equal(at(4000),at(90000));
 assert.ok(at(90000)>=at(0)*.8-1e-9);
 assert.equal(believer({vaults:200,terms:210}),at(0));
});
test('creators who back their own work are recognised as creators',()=>{
 for(const count of [10,20,29,100])assert.equal(classifyBehavior({wallet:{atoms:count,triples:0,transactions:count,terms:count,vaults:count}}).identity,'Architect');
 for(const count of [10,20,40])assert.equal(classifyBehavior({wallet:{atoms:0,triples:count,transactions:count,terms:count,vaults:count}}).identity,'Weaver');
});
test('wallets measured on the live index on December 27',()=>{
 const get=w=>{const {identity,secondary}=classifyBehavior({wallet:w});return [identity,secondary];};
 assert.deepEqual(get({atoms:4,triples:22,transactions:460,terms:204,vaults:192,creators:57,depositors:12,supportedCreations:18,depositedTrust:25519.74,redeemedTrust:29424.92}),['Weaver','Believer']);
 assert.equal(get({atoms:75,triples:198,transactions:493,terms:577,vaults:523,creators:62,depositors:78,supportedCreations:157,depositedTrust:567.73,redeemedTrust:158.67})[0],'Weaver');
 assert.equal(get({atoms:1,triples:6,transactions:608,terms:412,vaults:407,creators:172,depositedTrust:223.24,redeemedTrust:21.89})[0],'Connector');
 assert.equal(get({atoms:0,triples:0,transactions:17,terms:17,vaults:17,creators:1,depositedTrust:.167685,redeemedTrust:0})[0],null);
});
test('a wallet strong in every part becomes Eternal',()=>{
 const r=classifyBehavior({wallet:{atoms:309,triples:265,transactions:1446,terms:1010,vaults:1000,depositedTrust:9000,redeemedTrust:0}});
 assert.equal(r.identity,'Eternal');assert.equal(r.secondary,'Architect');
});
test('one weak part keeps a wallet from Eternal',()=>{
 for(const part of ['atoms','triples','transactions','vaults']){
  const w={atoms:309,triples:265,transactions:1446,terms:1010,vaults:1000,[part]:20};
  assert.notEqual(classifyBehavior({wallet:w}).identity,'Eternal',part);
 }
});
test('every identity can be a primary result for a wallet',()=>{
 const seen=new Set();
 const steps={atoms:[0,20,309],triples:[0,20,265],transactions:[40,1446],terms:[12,1010],vaults:[0,12,1000],creators:[0,60],depositors:[0,9,60],supportedCreations:[0,3,30],depositedTrust:[0,9000]};
 const walk=(keys,w)=>{if(!keys.length){const {identity}=classifyBehavior({wallet:{...w,redeemedTrust:0}});if(identity)seen.add(identity);return;}
  const [key,...rest]=keys;for(const v of steps[key])walk(rest,{...w,[key]:v});};
 walk(Object.keys(steps),{});
 assert.deepEqual([...seen].sort(),[...names].sort());
});
