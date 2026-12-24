import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyIdentity,earnedAchievements,identities } from '../app/identity.mjs';
import { normalizeX,normalizeRelevantPosts,combinedDates,socialPolicy } from '../app/social.mjs';
import { cardSize,palettes,shortIdentifier } from '../app/personal-card.mjs';

test('all eight approved identities have explicit qualifying evidence and stable ties',()=>{
 const fixtures=[{atoms:10},{triples:5},{verifiedBondDays:30},{vaults:5},{connectedCreators:8},{originalPosts:4},{terms:20},{activeDays:45}];
 assert.deepEqual(fixtures.map(values=>classifyIdentity(values).identity),identities);
 const tied={activeDays:45,atoms:10,originalPosts:4};
 assert.equal(classifyIdentity(tied).identity,'Architect');
 assert.deepEqual(classifyIdentity(tied),classifyIdentity({...tied}));
 assert.equal(classifyIdentity({transactions:4000,claims:5,atoms:9,activeDays:44}).identity,null);
 assert.equal(classifyIdentity({originalPosts:10000}).ranked[0].score,classifyIdentity({originalPosts:8}).ranked[0].score);
 assert.deepEqual(earnedAchievements({atoms:10,terms:null,streak:7}),['Knowledge Farmer','Never Missed a Beat']);
});

test('social input validates public handles and defaults to no external requests',()=>{
 assert.equal(normalizeX(' @EmREBEL '),'emrebel');
 for(const input of ['https://x.com/user','user.test','a'.repeat(16),'@',null])assert.equal(normalizeX(input),null);
 assert.equal(socialPolicy.enabled,false);
});

test('relevance classifies eligible dated records once and retains repost attribution',()=>{
 const make=(id,text,fields={})=>({id,text,timestamp:'2026-05-02T11:55:00Z',kind:'original',source:'fixture',...fields});
 const records=[make('1','@0xIntuition TrustBonding'),make('1','MultiVault'),make('2','learn to trust your intuition #TRUST'),
  make('3','keep going',{kind:'reply',contextAccount:'0xIntuition'}),make('4','#IntuitionProtocol',{kind:'repost'}),
  make('5','#IntuitionProtocol',{timestamp:'2026-12-17T00:00:00Z'}),make('6','3,3 is a pattern')];
 const actual=normalizeRelevantPosts(records,{start:'2026-01-01T00:00:00Z',cutoff:'2026-12-17T00:00:00Z'});
 assert.deepEqual(actual.map(({id,kind})=>[id,kind]),[['1','original'],['3','reply'],['4','repost']]);
 assert.ok(actual.every(x=>x.source==='fixture'&&!('text' in x)));
});

test('UTC date union never double-counts a date and measures streak across month boundaries',()=>{
 const result=combinedDates(['2026-01-30','2026-02-01'],['2026-01-31','2026-02-01','2026-02-02','2026-02-31']);
 assert.equal(result.first,'2026-01-30');assert.equal(result.activeDays,4);assert.equal(result.streak,4);assert.equal(result.peak,'2026-01');
});

test('personal card output dimensions, palette count and obscured public address',()=>{
 assert.deepEqual(cardSize,{width:2160,height:2700});assert.equal(palettes.length,4);
 assert.equal(shortIdentifier('0x'+'ab'.repeat(20)),'0xababab\u2026abab');
 assert.equal(shortIdentifier('some_user'),'@some_user');assert.equal(shortIdentifier('someone@example.com'),'');
});

