
# Owner review and launch checklist

## Local review

Run `node preview-server.mjs` in the package root with Node 22 or newer. The default port is 4187. Set `OVERNIGHT_PORT=4190` in the shell for the separate acceptance preview. `/` opens the integrated landing, `/collective-preview.html` opens the collective journey directly, and `/baseline-v47` serves the exact recovered original. The preview binds only to loopback. For local testing with the generated production Content Security Policy, set `WRAPPED_PREVIEW_CSP=1` before starting the preview.

The built website lives in `app/dist`. To rebuild from source, run `npm run build` in `app` to prepare the existing data modules, then `node scripts/build-release.mjs` to restore the recovered V47 layout and add the release integration. The builder reads the protected V47 and genuine source assets in this archive and validates the V47 hash. The temporary dependency resolution path is documented in the progress report. Runtime uses vendored fonts and Three.js. Live wallet activity requires access to Intuition’s two public read-only hosts.

## Before any deployment

- Owner confirms visual fidelity to V47 and the exact earlier frozen scenes where separate approvals exist. Prior variants copied in the backup are historical evidence.
- Review incomplete geometry, particularly the trophy, and finalize documentary brand rights for published use.
- Use the same public HTTPS origin for HTML, font, assets and scripts. On a clean build set `WRAPPED_PUBLIC_URL` to the intended canonical public URL before generating the release. This adds a public link to the share caption without using a localhost URL.
- Confirm the latest permitted reporting cutoff. The personal wallet edition uses the existing December 16 UTC cutoff. The collective’s verified metrics use the December 19 UTC indexed cutoff. Updating either edition requires matching evidence and claimant event coverage.
- Verify actual availability and rate limits for both public endpoints. Keep X account data disabled while there is no approved and sufficiently complete integration.
- Test the website on target physical mobile devices and review any known performance and layout issues from the software renderer. Verify share-card export in the final browser and domain conditions.
- Set MIME types for ES modules and static assets. Keep the generated `app/dist/_headers` Content Security Policy with the exact build. If the host uses another headers configuration format, apply the same directives on `/`, `/index.html` and `/collective-preview.html`. Rebuild after any inline script edit and verify the response header on the intended HTTPS host.
- Run the device checks in `acceptance/PHYSICAL-DEVICE-TEST.md`. Record the tested iOS and Android models and address any clipping, WebGL reloads or accessibility defects before launch.
- Review the annotated comparisons in `acceptance/VISUAL-COMPARISON.html`, the latest run in `acceptance/revision-browser-results.json`, and the license and portrait dispositions in `assets/ASSET-LICENSES.md`.
- The owner must authorize public deployment after review. No public launch, payment, signature or third-party post was made.
