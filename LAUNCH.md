# Launch and rollback

## Current verified state — 2026-12-25

The production site is already deployed on the `omni-d56b` team. Latest verified deployment: `dpl_8jCscsrjdFB364xx1tUC8kbTFena`, deployment URL `https://intuition-wrapped-2026-e2gg1myvb-omni-d56b.vercel.app`, production alias `https://intuition-wrapped-2026.vercel.app/`. Hosted checks returned HTTP 200 for `/`, `/collective-preview.html`, `/methodology.html`, `/social-preview-2026.jpg`, `/audio/intuition_cosmic_funk_loop.wav`, and `/app/release-runtime.mjs`. The owner confirms social preview now works. The public social-history integrations were removed by product decision; wallet and collective functionality remain the goal.

The private source backup is `https://github.com/omni6nt/intuition-wrapped-2026`, `main` at commit `bbc6d4181c0a699b02f8b9efc1324c09de5b5427`. `.env.local`, `node_modules`, SQLite, `.bak` files and historical backup directories were not uploaded. Latest local checks from `app`: syntax check passed, production build passed, and all 119 tests passed. A follow-up local build after the Node-safe soundtrack import guard is not yet deployed; browser smoke automation stalled without producing evidence. Owner-reported mobile behavior is good; physical-device validation remains open.

Before calling the site fully launch-ready, address the first-load performance finding: `app/dist/index.html` is 8,164,650 bytes, including inline scripts around 4.32 MB, 1.61 MB, 1.17 MB, and 0.94 MB. The first visit also waits behind a six-second intro timer. Recommended fix: split large experience/data code into deferred, route-specific assets, keep all approved artwork and functionality intact, and assess the intro duration. After changes, run `npm run check`, `npm test`, `npm run build:production`, then browser-check the final build before deploying. Do not make a design cycle out of this performance work.

Earlier notes below that say deployment is pending, `DEPLOYMENT_NOT_FOUND`, or the JPG is unpublished are stale and superseded by this section. Do not redeploy unless there is a reviewed source change to publish.

## 2026-12-26 mobile flow follow-up

The owner reports that rapidly advancing the collective story, opening and closing its Legacy share card, then closing the story can leave a white page on their phone. The full sequence passed twice on the live alias in emulated Chromium at 390x844 with no console errors/warnings. The Expansion layout was separately full-width at 360x780. These checks do not cover Samsung Browser or reproduce the owner’s device. The supplied `Unavailable` screenshot is a conservative data-coverage state (not a zero and not a named Architect result); no wallet address was provided for a matching live lookup.

Code review found a plausible memory pressure issue: the collective share renderer allocates a 2160x2700 canvas and retains it plus a base64 preview after the dialog closes. Before another production release, add close-time cleanup and a targeted regression check; prefer Blob/object URL preview handling. This finding is not yet confirmed as the white-screen root cause. The owner’s 01:51 screenshots also differ from the current live header/sound control and may reflect a stale page cache; do not treat that as the full explanation. No source fix or deployment has been made for this follow-up.

Target `https://intuition-wrapped-2026.vercel.app/`. The public precheck returned `DEPLOYMENT_NOT_FOUND`; availability still requires authenticated linking. The CLI device sign-in is awaiting owner approval. Vercel Hobby is for personal, non-commercial use. Production package is static and uses the wallet/collective X fallback. Keep credentials out of that project unless a future persistent quota implementation is independently accepted.

The approved trophy is preserved in source and local preview. It is author-made procedural artwork with no downloaded mesh or photo, but depicts the protected official trophy likeness. The owner confirmed no separate permission. The public build uses a generic gold particle football in that scene and keeps its date and narrative. Publication attribution and brand references remain editorial, and the interface identifies this as an independent non-commercial retrospective. [FIFA rights information](https://support.tickets.fifa.com/organisation/contact-fifa/legal-branding-and-rights) · [Public IP guidelines](https://www.fifadigitalarchive.com/welcome_old/markrequest/Common/documents/FIFA_World_Cup_26tm_IP_Guidelines_English_version_2_0_June_2024.pdf) · [Vercel Hobby eligibility](https://vercel.com/pricing)

Use the owner’s authenticated CLI and verify the selected project is on Hobby before linking or deploying. From the source root use `vercel whoami`, `vercel link --project intuition-wrapped-2026`, and `vercel deploy --prebuilt --prod`. Build `.vercel/output` using `npm run build:production` in `app` before deployment. Never add payment details or upgrade. If the target alias is taken, report the verified resulting alias. After deployment, verify HTTPS `/`, `/collective-preview.html`, `/methodology.html` and `/social-preview.png`, live wallet behavior, the exported PNGs, and X composer URL without posting. Record deployment ID and URL; use the last known good deployment for rollback.

Physical phone acceptance remains pending. This revision uses targeted checks and preserves prior desktop and emulated-mobile evidence.


## Social preview banner

The approved banner is app/production/social-preview-approved-2026.png. It is built to /social-preview.png; Open Graph and Twitter cards point to that route and declare the 1200x675 PNG dimensions. npm run build:production passed and the source/dist/Vercel output files match. Publishing was attempted from Final-Production with vercel deploy --prebuilt --prod --yes --scope omni-d56b, but Vercel CLI 69.7.0 returned fetch failed; no new production deployment was created. Retry that exact command when the CLI can reach Vercel. After a successful deployment, verify the hosted PNG and social metadata; link previews may be cached by social platforms.


## WhatsApp thumbnail size correction

WhatsApp displayed text only because the prior social PNG was 1,077,631 bytes. The build now emits and points metadata at social-preview-2026.jpg (79,382 bytes, 1200x675); the original approved PNG remains preserved. Build passed and staged JPEG bytes match. Deploy the latest staged build from Final-Production with vercel deploy --prebuilt --prod --yes --scope omni-d56b, then verify https://intuition-wrapped-2026.vercel.app/social-preview-2026.jpg and page metadata. The clean URL to share remains https://intuition-wrapped-2026.vercel.app/.
