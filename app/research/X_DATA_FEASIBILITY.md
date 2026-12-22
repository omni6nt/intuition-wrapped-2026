# X data feasibility

## Existing products and routes

| Application or approach | Publicly documented mechanism | Implication |
| --- | --- | --- |
| [Weir X Wrapped](https://weirapp.io/tools/x-wrapped) | First-party Weir API, profile/About, Top search, second high-like search and monthly top results. Published summary draws from a limited set including up to 100 found liked posts. A free Weir account is required per its workflow. | A limited Wrapped can work with a provider account. Annual counts and topical coverage cannot be inferred. Internal caching, source licenses and actual infrastructure costs are undisclosed. Weir’s own estimate is [160–220 credits per run](https://weirapp.io/blog/twitter-wrapped). |
| [x-wrapped.com](https://x-wrapped.com/) | Public handle, cached 2026 wraps, optional local archive feature, separate optional claim/opt-out process. | Strong UX precedent. Upstream authorization, source, API coverage and budget remain unverified. Its public wrap is an end-user service, with no verified redistribution API. |
| Exa | [Current demos index](https://exa.ai/demos) was reachable. Its current product is web search. A maintained Twitter Wrapped endpoint and historical data right were not established. | Discovery and editorial links only. |
| Web3 leaderboard/analytics | Botometer archival operation and public community leaderboards describe their own scope. No verified right to export 2026 author-level X records for Intuition from an existing leaderboard. | Public ranking or dashboard access does not establish transferable raw history. |
| User-provided archive / selected post links | A user can voluntarily bring their own data. A selected URL can be displayed through [X’s Publish tool](https://publish.x.com/) subject to its rules. | Optional local archive, self-supplied excerpts, or sourced editorial cards. URL embeds do not discover other posts. |

## Open source and data archives

| Project | Current evidence | Launch decision |
| --- | --- | --- |
| [Twikit](https://github.com/d60/twikit) | Client examples use account login; community reports describe breakage. | Exclude as a retrieval provider. |
| [twscrape](https://github.com/vladkens/twscrape) | Account-backed repository with recent [suspension and upstream breakage reports](https://github.com/vladkens/twscrape/issues/384). | Exclude. |
| [SNScrape](https://github.com/JustAnotherArchivist/snscrape/issues/996) | Upstream issue documents login gating for X. | Exclude. |
| [Nitter](https://github.com/zedeus/nitter) and public mirrors | Uncontrolled upstream and host, no supported annual export or redistribution permission. | Exclude. |
| Tweepy | Official API SDK. | Useful only with authorized, funded API access. |
| Wayback, public research collections and Community Notes | Spot evidence or purpose-specific datasets. No 2026 Intuition corpus or complete username search identified. | Editorial corroboration where rights allow. |

No source code was identified that supplies both the commercial rights and reliably maintained zero-cost X access needed for a community launch. Explore an Intuition/Foundation or consent-based contributor snapshot via the [owner actions](FINAL_RECOMMENDATIONS.md).

## Potential ecosystem index

Collect a published query manifest per UTC month. Start with strong anchors. Apply narrower weak-expression searches and expand through documented context. Run month windows exactly once per source revision, paginate until explicit exhaustion, record query parameters and stable page checkpoints, and deduplicate by post ID before resolving author ID. Use author ordering or keyset chunking for lookup. Keep opaque cursor, date, version, status, and coverage notes. Expose each month as partial if the search index is partial, even when pagination exhausts. Store legal-authorized IDs, aggregates and timestamps only for approved uses. Keep a reverse map from source ID to affected results to handle removals. [Usage gates](DATA_USAGE_AND_PRIVACY.md)

Break-even example with Weir accounting. At 20 records per page, 12,000 distinct candidates with 25% duplicate retrieval overhead require roughly 15,000 returned results plus 750 pages, or 15,750 credits. Four clean monthly quotas could fund that example, assuming searches can be resumed across months and the current allowance remains available. Candidate volume, overlap, masking, rights and historical recall are unmeasured. The December launch cannot assume earlier unused quota or reconstruct unavailable posts. Static author lookup consumes zero provider calls. [Model](COST_ANALYSIS.md)
