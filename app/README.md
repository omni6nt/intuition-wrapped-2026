# Intuition Wrapped 2026

An independent community retrospective with My Wrapped and A Year of Intuition. This edition covers January 1 through December 16, 2026 UTC.

## Local preview

Use Node 22 or later and extract the ZIP before starting. From PowerShell in the project folder run:

```powershell
npm ci
npm test
npm run check
npm run build
npm start
```

Open [the local preview](http://127.0.0.1:4173/) or the [390 × 844 visual comparison](http://127.0.0.1:4173/review/index.html). The comparison and full reference browser are served locally by `npm start`. The build has no npm dependencies. The published output is in `dist/`. A Year of Intuition uses the local edition data. My Wrapped needs read access to the public Intuition endpoints. Set `WRAPPED_PORT` if 4173 is in use.

## Verification and edition updates

```powershell
npm run verify:browser
$env:WRAPPED_LIVE_QA = '1'
npm run verify:browser
npm run verify:live
node scripts/reconcile.mjs
```

The browser harness uses a local Chromium executable. Set `WRAPPED_CHROME` to its path if autodetection misses it. Offline browser behavior tests use clearly labelled synthetic input. The optional live check requests only public data. Network evidence from the delivered run is in `evidence/`. For a post-year verification candidate run `npm run verify:live -- 2027-01-01T00:00:00Z` after that boundary. Reconcile, review and regenerate the scope labels, version, block boundaries and dated editorial records before promoting a new edition.

Once publication is authorized, build with `$env:WRAPPED_PUBLIC_URL = 'https://your-approved-host.example/'` using the actual base and upload `dist/` to the owner's free static host. This package already works beneath a base path and does not need routing rewrites. No service, credentials or automatic billing is required.

- [Release gates](research/RELEASE_GATES.md), [visual audit](evidence/VISUAL_FIDELITY_AUDIT.md), and [source verification](research/SOURCE_VERIFICATION.md)
- [Editorial review](research/EDITORIAL_REVIEW.md) and [architecture](specifications/TECHNICAL_ARCHITECTURE.md)
- [Approved art and motion direction](creative/CREATIVE_AND_EXPERIENCE_BIBLE.md)
- [Original handoff assignment](MASTER_CODEX_ASSIGNMENT.md)
