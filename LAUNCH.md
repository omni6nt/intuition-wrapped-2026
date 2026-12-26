# Launch and rollback

Target `https://intuition-wrapped-2026.vercel.app/`. The public precheck returned `DEPLOYMENT_NOT_FOUND`; availability still requires authenticated linking. The CLI device sign-in is awaiting owner approval. Vercel Hobby is for personal, non-commercial use. Production package is static and uses the wallet/collective X fallback. Keep credentials out of that project unless a future persistent quota implementation is independently accepted.

The approved trophy is preserved in source and local preview. It is author-made procedural artwork with no downloaded mesh or photo, but depicts the protected official trophy likeness. The owner confirmed no separate permission. The public build uses a generic gold particle football in that scene and keeps its date and narrative. Publication attribution and brand references remain editorial, and the interface identifies this as an independent non-commercial retrospective. [FIFA rights information](https://support.tickets.fifa.com/organisation/contact-fifa/legal-branding-and-rights) · [Public IP guidelines](https://www.fifadigitalarchive.com/welcome_old/markrequest/Common/documents/FIFA_World_Cup_26tm_IP_Guidelines_English_version_2_0_June_2024.pdf) · [Vercel Hobby eligibility](https://vercel.com/pricing)

Use the owner’s authenticated CLI and verify the selected project is on Hobby before linking or deploying. From the source root use `vercel whoami`, `vercel link --project intuition-wrapped-2026`, and `vercel deploy --prebuilt --prod`. Build `.vercel/output` using `npm run build:production` in `app` before deployment. Never add payment details or upgrade. If the target alias is taken, report the verified resulting alias. After deployment, verify HTTPS `/`, `/collective-preview.html`, `/methodology.html` and `/social-preview.png`, live wallet behavior, the exported PNGs, and X composer URL without posting. Record deployment ID and URL; use the last known good deployment for rollback.

Physical phone acceptance remains pending. This revision uses targeted checks and preserves prior desktop and emulated-mobile evidence.


## Social preview banner

The approved banner is app/production/social-preview-approved-2026.png. It is built to /social-preview.png; Open Graph and Twitter cards point to that route and declare the 1200x675 PNG dimensions. npm run build:production passed and the source/dist/Vercel output files match. Publishing was attempted from Final-Production with vercel deploy --prebuilt --prod --yes --scope omni-d56b, but Vercel CLI 69.7.0 returned fetch failed; no new production deployment was created. Retry that exact command when the CLI can reach Vercel. After a successful deployment, verify the hosted PNG and social metadata; link previews may be cached by social platforms.


## WhatsApp thumbnail size correction

WhatsApp displayed text only because the prior social PNG was 1,077,631 bytes. The build now emits and points metadata at social-preview-2026.jpg (79,382 bytes, 1200x675); the original approved PNG remains preserved. Build passed and staged JPEG bytes match. Deploy the latest staged build from Final-Production with vercel deploy --prebuilt --prod --yes --scope omni-d56b, then verify https://intuition-wrapped-2026.vercel.app/social-preview-2026.jpg and page metadata. The clean URL to share remains https://intuition-wrapped-2026.vercel.app/.
