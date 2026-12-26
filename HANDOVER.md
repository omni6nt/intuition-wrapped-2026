# Resume Intuition Wrapped 2026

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
