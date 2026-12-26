import assert from 'node:assert/strict';

const replaceRequired = (source, before, after, label) => {
  assert.ok(source.includes(before), `Missing ${label} source fragment`);
  return source.replace(before, after);
};

export function patchIntroScript(source) {
  source = replaceRequired(
    source,
    "let start=performance.now(),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,skip=reduced||new URLSearchParams(location.search).has('settled');",
    "let start=performance.now(),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;",
    'intro skip state'
  );
  source = replaceRequired(source, "document.querySelector('#skip').onclick=()=>skip=true;", '', 'intro skip handler');
  source = replaceRequired(source, 'pr=skip?1:Math.min(t/4,1);', 'pr=reduced?1:Math.min(t/4,1);', 'intro progress');
  source = replaceRequired(source, "document.querySelector('#skip').hidden=pr>=1;", '', 'intro skip visibility');
  return source;
}

export function removeSkipInertReferences(source) {
  return source
    .replaceAll("q('#skip').inert=false;", '')
    .replaceAll("q('#skip').inert=true;", '');
}

export function patchLandingMarkup(source) {
  const skipButton = '<button class="skip" id="skip">Skip intro</button>';
  assert.ok(source.includes(skipButton), 'Missing landing Skip intro button');
  source = source.replace(skipButton, '');

  source = replaceRequired(
    source,
    '</main>',
    '</main><button id="sound-toggle" type="button" aria-label="Play background soundtrack" aria-pressed="false" title="Turn background sound on"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path class="sound-waves" d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/><path class="sound-slash" d="M3 4l16 16M19 4 3 20"/></svg></button>',
    'global sound control location'
  );

  const placeholderBlock = '<div><div class="stats"><div class="stat"><b>—</b>Contributions</div><div class="stat"><b>—</b>Entities</div><div class="stat"><b>—</b>Curators</div></div><div class="note">Network data not connected</div></div>';
  assert.ok(source.includes(placeholderBlock), 'Missing landing placeholder metrics');
  source = source.replace(placeholderBlock, '');

  // The button is gone from the page and its styling must not linger.
  source = source.replace(/\.skip\{[^}]*\}/g, '');
  source = source.replace(
    'body:has(#journey:not([hidden])) #art,body:has(#journey:not([hidden])) main,body:has(#journey:not([hidden])) #skip{visibility:hidden}',
    'body:has(#journey:not([hidden])) #art,body:has(#journey:not([hidden])) main{visibility:hidden}'
  );

  return source;
}
