import test from 'node:test';
import assert from 'node:assert/strict';
import {patchIntroScript,patchLandingMarkup,removeSkipInertReferences} from '../scripts/patch-landing.mjs';

test('intro remains timed and respects reduced motion without a skip control',()=>{
  const source = "let start=performance.now(),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,skip=reduced||new URLSearchParams(location.search).has('settled');document.querySelector('#skip').onclick=()=>skip=true;let pr=skip?1:Math.min(t/4,1);document.querySelector('#skip').hidden=pr>=1;";
  const result = patchIntroScript(source);
  assert.match(result,/reduced\?1:Math\.min\(t\/4,1\)/);
  assert.doesNotMatch(result,/skip|#skip|settled/i);
});

test('landing removes the skip button and unverified metric placeholders',()=>{
  const source = '<html><head></head><main><footer><div><div class="stats"><div class="stat"><b>—</b>Contributions</div><div class="stat"><b>—</b>Entities</div><div class="stat"><b>—</b>Curators</div></div><div class="note">Network data not connected</div></div><div class="signature">KNOWLEDGE</div></footer></main><button class="skip" id="skip">Skip intro</button><style>.skip{position:fixed;top:0}.skip{z-index:3}</style></html>';
  const result = patchLandingMarkup(source);
  assert.doesNotMatch(result,/Skip intro|id="skip"|Contributions|Entities|Curators|Network data not connected|\.skip\{/);
  assert.match(result,/KNOWLEDGE/);
  assert.doesNotMatch(result,/@media|margin-top|padding-top/);
});

test('wallet journey no longer expects a skip element to manage inert state',()=>{
  const source = "q('#skip').inert=false;main.inert=false;q('#skip').inert=true;";
  assert.equal(removeSkipInertReferences(source),'main.inert=false;');
});
