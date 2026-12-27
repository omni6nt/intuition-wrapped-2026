# Intuition Wrapped 2026

**Live site: [intuition-wrapped-2026.vercel.app](https://intuition-wrapped-2026.vercel.app)**

An independent community look back at Intuition's 2026, built by [@omni6nt](https://x.com/omni6nt).

## What you can do

- **My Wrapped:** paste a public wallet address to see your year on Intuition, then create a share card. No wallet connection or signature.
- **A Year of Intuition:** the community's story in seven chapters: Genesis, Knowledge, Conviction, Year in Motion, Expansion, Humanity and Legacy.

## Your data

The address you enter is sent from your browser to Intuition's public graph index. Results stay in the page's memory, and share images are made on your device. Full details, including reporting dates and limits, are in [Methodology & privacy](https://intuition-wrapped-2026.vercel.app/methodology.html).

This is the full-year edition, covering all of 2026 (UTC).

The community figures are collected once with `node scripts/final-figures.mjs` and saved in `app/data/final-2026.json`. The build stops if they are missing. To preview without them, set `WRAPPED_DRAFT=1`.

## Built with

HTML, CSS and JavaScript, Canvas and WebGL (three.js), Web Audio, Node build scripts and Vercel static hosting.

## Project layout

| Folder | Contents |
|---|---|
| `app/app` | Browser code |
| `app/scripts` | Build and release scripts |
| `app/data` | Edition data |
| `app/tests` | Tests |
| `assets` | Artwork and soundtrack |

## Build and deploy

Needs Node 22 or later. The build also reads source material in `backup/` and `reference/`, which is not published, so **a fresh clone cannot build the site on its own**.

```bash
cd app
npm ci
npm test
npm run build:production
cd ..
vercel deploy --prebuilt          # preview
vercel deploy --prebuilt --prod   # live
```

Two tests need local verification files in `app/evidence/`, which is not published.

## Note

A community project, not an official Intuition product. For corrections or a request about imagery or attribution, contact [@omni6nt](https://x.com/omni6nt).
