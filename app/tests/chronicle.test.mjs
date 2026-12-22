import test from 'node:test';
import assert from 'node:assert/strict';
import {loadDataset} from '../prototypes/metrics/datasets.mjs';
const names=['milestones-2026','ecosystem-projects','contributors','communities','governance','partnerships','cultural-moments','network-statistics'];
test('chronicle records reference known public sources',async()=>{const sources=await loadDataset('sources');const ids=new Set(sources.records.map(r=>r.id));for(const name of names){const data=await loadDataset(name);for(const r of data.records){assert.ok(r.sourceIds.length);assert.ok(r.sourceIds.every(x=>ids.has(x)));}}});
test('dated milestones remain within reporting window',async()=>{const d=await loadDataset('milestones-2026');for(const r of d.records){assert.ok(r.date>='2026-01-01'&&r.date<'2026-12-17');assert.ok(['day','month'].includes(r.datePrecision));}});
test('directory listing is not a launch count',async()=>{const d=await loadDataset('ecosystem-projects');assert.equal(d.records.length,23);assert.ok(d.records.every(r=>r.launchDate===null));assert.equal(d.records.filter(r=>r.annualActivityVerified).length,5);});
test('unknown datasets remain empty rather than fictional',async()=>{for(const name of ['partnerships','cultural-moments','network-statistics'])assert.equal((await loadDataset(name)).records.length,0);});
