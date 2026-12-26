# Resume Intuition Wrapped 2026

## Latest continuity update — 2026-12-25

The owner requested a GitHub backup first, then a broad launch audit. A private repository now exists at https://github.com/omni6nt/intuition-wrapped-2026. Branch `main` contains commit `bbc6d4181c0a699b02f8b9efc1324c09de5b5427` (`Back up final Intuition Wrapped production source`). The backup intentionally excludes `.env.local`, `node_modules`, SQLite files, old `.bak` files and historical backup folders. The working tree still contains many untracked historical/scratch items; do not stage them wholesale. The only intended source follow-up currently modified is `app/app/soundtrack.mjs`, with a Node-safe DOM guard for tests.

The connected Vercel project is `intuition-wrapped-2026` under `omni-d56b`. The latest verified deployment is `dpl_8jCscsrjdFB364xx1tUC8kbTFena`, READY, at https://intuition-wrapped-2026-e2gg1myvb-omni-d56b.vercel.app and aliased to https://intuition-wrapped-2026.vercel.app/. Hosted checks returned HTTP 200 for `/`, `/collective-preview.html`, `/methodology.html`, `/social-preview-2026.jpg`, `/audio/intuition_cosmic_funk_loop.wav`, and `/app/release-runtime.mjs`. The JPG is 79,382 bytes. Social preview is live and the owner confirmed it works. No social-provider retrieval is part of the chosen production experience; keep the wallet and collective experience available.

Latest local verification from `app`: `npm run check` passed; `npm run build:production` passed; `npm test` passed 119/119, with 0 failures and 0 skipped. The production build after adding the Node-safe guard is local and has not been redeployed; this guard only changes behavior when the module is imported outside a browser. `npm run verify:browser` did not complete and produced no usable result, so do not claim new browser evidence. The owner reports current mobile experience works; physical-device validation remains owner-side.

Audit finding requiring attention before calling the site launch-ready: `app/dist/index.html` is 8,164,650 bytes. Its largest inline scripts are approximately 4.32 MB, 1.61 MB, 1.17 MB, and 0.94 MB. The initial root visit also starts a six-second intro curtain (`app/app/main.mjs`, `startIntro`, timer at 6000 ms), which delays the landing content being revealed even if it is otherwise interactive. This combination is a plausible cause of the reported slow first load and white/loading perception. The audio is separately lazy-loaded (`preload='none'`) and its WAV is about 10.59 MB, so it is not part of the initial HTML transfer. The largest safe future performance task is to split the oversized inline experience/data into deferred, route-specific assets while preserving all approved artwork and behavior, then reconsider the six-second curtain. Do not change the approved artwork or design while doing this.

Historical deployment notes elsewhere in this file predate the verified deployment above and are superseded by this section. To resume, run from this directory: `Push-Location app; npm ci; npm run check; npm test; npm run build:production; Pop-Location`. For a source backup, inspect `git status`, stage only reviewed files, commit, and push `main`; never use `git add -A` while the historical backup folders remain untracked. For a future production deploy, follow `LAUNCH.md`, verify Hobby and the intended scope, then check the resulting deployment and alias.

## Owner-reported mobile regression — 2026-12-26

The owner described this sequence: open A Year of Intuition, advance rapidly to Legacy, open the collective share card, close it, then close the collective overlay; the phone can show a white page. A later wallet lookup may show unavailable source coverage, and re-entering the collective can show a clipped Expansion scene. Their screenshots at 01:51 show an older landing header with a broken icon and the old text “Sound on”; the current live alias observed at 09:12 has the eye branding and speaker icon, which makes a stale/cached page a plausible contributor for those earlier screenshots, not a proven explanation for the latest failure.

The live alias was tested in Chromium at mobile viewport 390x844. The path through Expansion, Legacy, share preview, share close and the main close was repeated twice; each run returned to the landing content. No console errors or warnings were captured. Expansion was separately checked at 360x780 and was full-width. This does not verify Samsung Browser, Android memory behavior, the owner’s exact wallet, or whether their latest physical-device white page is reproducible. Existing wallet fallback code reports unavailable data rather than fabricating zeros. The supplied 09:12 screenshot explicitly says there is not enough evidence for an identity and labels source coverage `Unavailable`; it does not display a named Architect result. If the art resembles Architect, verify the unclassified art-hidden guard on the actual Samsung device.

One actionable memory risk was found in collective share-card code: it allocates a 2160x2700 canvas, calls `toDataURL('image/png')`, assigns the data URL to the preview image, and keeps the canvas in the closure after the dialog closes. This can retain the canvas backing store and decoded image on a mobile browser. It is a plausible pressure point, not a confirmed root cause. Recommended targeted fix is to clear the preview and release/reset the canvas on the share dialog `close` event, ideally using a Blob object URL rather than a base64 data URL. The production source has not yet been changed for this report. The prior `d97ea89` commit’s `+32` lines were 31 documentation lines plus the one-line Node-only guard around soundtrack DOM initialization; they did not include a fix for this mobile issue.

Work from the extracted `Final-Production` root. Source is under `app`, local integration under `server`, and previous screenshots under `qa/screenshots`. Keep the previous acceptance archive and immutable visual references. `3a1cd07` introduced the local social adapters/ledger. `aaca281` imports the owner-supplied spherical robot renderer. The approved robot function from the attached HTML has SHA-256 `a29394668873283d0633e01786ebdda76927a7e9350772d07577d1c6bffe5306`.

The normal build stages the public static output in `.vercel/output`. X history is available through the local preview server only when enabled and authorized. The local server owns provider tokens and local SQLite. The browser sends only the public username, gets qualified aggregates, and remains able to use a wallet independently. Combined activity counts distinct UTC dates independently of the number of source records. Cache expires after one hour. No post text is persisted or returned. The publicly built static fallback contains no provider endpoint or credentials. A future hosting implementation needs a shared, persistent, atomic zero-cost ledger before any provider can be enabled there.

```powershell
Push-Location app
npm ci
npm test
npm run build:production
Pop-Location
$env:OVERNIGHT_PORT='4197'
$env:WRAPPED_PREVIEW_CSP='1'
node --env-file=.env.local preview-server.mjs
```

Omit `--env-file=.env.local` for the wallet-only preview. For provider testing, save credentials locally, confirm the account can only consume free allotment, set `SOCIAL_ENABLED=true` and only the corresponding `*_FREE_ONLY=confirmed`. Consult `PROJECT-STATUS.md` for the actual probe results. Stop paid/billing or unsupported responses without retries. Restart with `SOCIAL_ENABLED=false` to disable all provider requests. Keep `.social-history.sqlite*` and actual `.env.local` private and outside archives.

Training or fixture counts are never real usage. Tests are `app/tests/social-history.test.mjs`; within `app`, run `node --test tests/social-history.test.mjs`. To package source use `validation/package-production.ps1 -OutputPath <new zip>` and validate it with `validation/verify-production.ps1 -ArchivePath <new zip>`. For hosted work continue through `LAUNCH.md`.


## Social preview banner update

The owner-approved 1200x675 PNG extracted from the supplied Intuition eye-logo photo is app/production/social-preview-approved-2026.png. app/scripts/build-release.mjs copies it to dist/social-preview.png and emits matching Open Graph and Twitter large-card metadata. npm run build:production passed, and SHA-256 checks confirmed the approved source, app/dist, and .vercel/output/static/social-preview.png are identical. Production publishing was attempted from the linked Final-Production root with vercel deploy --prebuilt --prod --yes --scope omni-d56b; the CLI returned fetch failed, so the live alias has not changed. Retry that exact command when Vercel network access is available, then fetch /social-preview.png and inspect the production page metadata.


## WhatsApp thumbnail size fix

The first live PNG was 1,077,631 bytes, above WhatsApp link-preview guidance of less than 600 KB, so WhatsApp showed only title and description. The build now retains the full approved PNG source and additionally emits social-preview-2026.jpg at 79,382 bytes, 1200x675. Open Graph and Twitter image metadata now target that distinct JPEG path. Production build passed and .vercel/output/static/social-preview-2026.jpg matches app/dist byte-for-byte. This JPEG build happened after the owner's prior production deployment; redeploy from Final-Production with vercel deploy --prebuilt --prod --yes --scope omni-d56b, then verify the public JPG URL and metadata.
