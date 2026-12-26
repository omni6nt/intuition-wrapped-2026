import test from 'node:test';
import assert from 'node:assert/strict';
import { patchCollectiveCloseLifecycle, patchShareLifecycle } from '../scripts/patch-collective.mjs';

test('closing the collective releases particle transition state before returning home', () => {
  const source = "function close(){root.hidden=true;cancelAnimationFrame(frame);$('our').focus()}";
  const result = patchCollectiveCloseLifecycle(source);
  assert.match(result, /filmTransport\?\.reset\(\);lastChapterDots=null;chapterOrigin=null/);
  assert.match(result, /document\.querySelector\('main'\)\.inert=false/);
});

test('collective share preview uses a revocable Blob URL and clears retained card state on close', () => {
  const source = [
    "let card,edition=-1,caption='';",
    "function share(next=false){if(!dialog.open)dialog.showModal();if(card&&!next)return;try{",
    "preview.src=card.toDataURL('image/png');preview.classList.remove('fragment-reveal');void preview.offsetWidth;preview.classList.add('fragment-reveal');",
    "$('cy-close-share').onclick=()=>dialog.close();",
  ].join('\n');
  const result = patchShareLifecycle(source);
  assert.match(result, /card\.toBlob\(/);
  assert.doesNotMatch(result, /toDataURL\('image\/png'\)/);
  assert.match(result, /URL\.revokeObjectURL\(previewUrl\)/);
  assert.match(result, /dialog\.addEventListener\('close',releaseSharePreview\)/);
  assert.match(result, /preview\.removeAttribute\('src'\);card=null/);
  assert.match(result, /if\(!dialog\.open\)\{URL\.revokeObjectURL\(url\);return;\}/);
});
