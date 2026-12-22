# Production build and rollback

Requires Node 22 or newer and npm. Keep the archive’s directory layout intact. Run from the extracted package root in PowerShell.

```powershell
Push-Location app
npm ci
npm test
npm run build:production
Pop-Location
$env:OVERNIGHT_PORT='4197'
$env:WRAPPED_PREVIEW_CSP='1'
node preview-server.mjs
```

`http://127.0.0.1:4197/` opens both experiences. `/collective-preview.html` opens the collective directly. The target public canonical URL is `https://intuition-wrapped-2026.vercel.app/`. Set `WRAPPED_PUBLIC_URL` to an approved alternative HTTPS URL before building if domain ownership or availability changes.

The Vercel Build Output API stages allowed production files in `.vercel/output`, with hashed inline script CSP. Approved visual references, developer diagnostics, evidence, prototypes beyond required wallet modules and provider secrets are outside the published artifacts. The local server exposes the approved V47 comparison on `/baseline-v47`. That comparison is unavailable on the production host.

After the remaining launch gates are cleared, authenticate the correct Vercel Hobby account and verify that project usage is eligible under Hobby terms. Link the intended project from the package root, verify the project and domain ownership, and use a prebuilt deployment only after checking its file inventory. Follow with an HTTPS smoke test for both routes, genuine wallet data, Fragments, personal export and social metadata. Archive the deployment ID and working host. The current reports record no deployment and no authenticated Vercel project verification. [Vercel Hobby plan](https://vercel.com/docs/plans/hobby) · [Build Output configuration](https://vercel.com/docs/build-output-api/configuration)

For a local rollback, use the preserved Final Acceptance ZIP and its validation report, or restore the `acceptance-baseline` source ref. For a verified future deployment with a prior working production release, use Vercel's rollback to that known deployment ID and rerun the smoke. [Vercel rollback](https://vercel.com/docs/deployments/instant-rollback)
