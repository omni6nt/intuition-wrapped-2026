import test from 'node:test';
import assert from 'node:assert/strict';
import {classifyBehavior,sourceScores} from '../app/behavioral-identity.mjs';
const fixtures={wallet:[{atoms:20},{triples:20},{vaults:12,terms:12},{depositors:9,supportedCreations:3},{creators:15,depositors:15},{supportedCreations:30,atoms:30,triples:30},{terms:100,transactions:50},{transactions:200,atoms:30,triples:30,vaults:60}],social:[{originals:20},{replies:30,connections:2},{originals:12,replies:12,gTrust:12},{originals:4,likes:100,likesMeasured:4,likesPerMeasuredPost:25},{replies:20,connections:20},{originals:4,views:3000,reposts:20},{originals:10,replies:12,connections:12},{originals:15,replies:45,gTrust:10,connections:8}]};
const names=['Architect','Weaver','Believer','Oracle','Connector','Signal','Explorer','Eternal'];
for(const source of ['wallet','social'])for(let i=0;i<8;i++)test(`${source}: ${names[i]} evidence qualifies`,()=>{const m={[source]:fixtures[source][i]};assert.ok(sourceScores(m)[source][names[i]]>=.5);assert.ok(classifyBehavior(m).ranked.some(v=>v.name===names[i]));});
test('sparse evidence does not classify',()=>assert.equal(classifyBehavior({social:{originals:1}}).identity,null));
test('secondary omitted for single qualifying profile',()=>assert.equal(classifyBehavior({wallet:{atoms:20}}).secondary,null));
test('secondary is independently qualified',()=>assert.equal(classifyBehavior({wallet:{atoms:30,triples:20}}).secondary,'Weaver'));

test('creation strength grows without penalizing other creation',()=>{const score=w=>sourceScores({wallet:w}).wallet.Architect;assert.ok(score({atoms:75})>score({atoms:20}));assert.equal(score({atoms:75}),score({atoms:75,triples:198}));});
test('exact primary tie retains both qualifying identities',()=>{const r=classifyBehavior({wallet:{atoms:20,triples:20}});assert.equal(r.identity,'Architect');assert.equal(r.secondary,'Weaver');});
test('observed calibration wallet has no saturated scores',()=>{const r=classifyBehavior({wallet:{atoms:75,triples:198,transactions:480,terms:566,vaults:507,creators:23,depositors:33,supportedCreations:42}});assert.ok(r.ranked.every(v=>v.score<1));assert.equal(r.identity,'Weaver');});
