# Intuition Wrapped 2026 — approved landing cleanup patch

Apply this ZIP at the `Final-Production` project root. It contains only the source files needed for the two approved landing cleanup changes.

- Removes Skip intro and its related behavior. The existing timed intro and reduced-motion behavior remain.
- Removes the unverified Contributions / Entities / Curators placeholders and the adjacent “Network data not connected” note.
- Does not change Methodology/Privacy copy, mobile or desktop spacing, typography, artwork, animations, wallet journey content, year registration, or any other chapter.

From `Final-Production\app`, run:

```powershell
npm test
npm run check
npm run build:production
```

This patch does not deploy anything. Review the local build before authorizing a Vercel deployment.
