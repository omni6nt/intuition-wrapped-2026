# Data Bible v0.2 — wallet analytics

Status: offline calculation tests pass; live annual completeness not verified. Source: recovered evidence/indexer-probe.json (January, June and December 2026 samples). Default reporting interval [2026-01-01 00:00 UTC, 2026-12-17 00:00 UTC); configurable, never future. V1 indexed records only. Cross-version coverage and indexing lag are unknown. Do not label this full wallet history.

| Metric | Definition | Source |
|---|---|---|
| Atoms/triples created | Distinct indexed term IDs with matching creator | atoms/triples |
| Unique indexed transactions | Distinct transaction hashes across four streams | all four |
| First observed | Earliest returned transaction timestamp and hash; not necessarily first ever | all four |
| Unique terms | Distinct term IDs across observed creation/deposit/redemption records | all four |
| Activity | UTC day/month bins of distinct transactions; longest consecutive active-day streak; ties deterministic | all four |
| Net deposits | Sum assets_after_fees for sender, not gross transferred or current balance | deposits |
| Redemption assets | Sum indexed assets for sender, not profit | redemptions |
| Positive deposit vaults | Distinct term ID + curve ID with positive after-fee deposit | deposits |
| Largest observed deposit vault | Highest cumulative positive after-fee deposits, not largest current position | deposits |

Amounts are integer base units (BigInt); display helper assumes 18 decimals, verify network/token denomination before production. Sender and receiver can differ; this scope describes actions attributed to sender, not holdings of receiver. Zero-value deposit rows count as indexed activity, not positive deposit conviction. Do not classify atoms, triples or counter-triples by deposit alone. No trustbonding rewards or connections included in this batch.

Pagination: keyset by term_id or event id, 50 records/page, maximum 200 pages/stream by default; empty page terminates. Duplicate IDs, invalid rows, errors and page caps are explicit. Even exhausted streams are only scoped index results, not proven protocol-wide completeness. Pagination ordering/uniqueness and source completeness still need live verification. Partial counts are observed counts, not full-year totals; first/peak/streak metrics may change as coverage improves. Missing stream without observations yields null, never zero. A zero in an exhausted stream means no matching indexed records only.

Production still requires indexer freshness, chain/version coverage, browser CORS, load/rate-limit checks, retry/resume policy, term resolution and real wallet cross-checks. No paid services or credentials required by this prototype.

## v0.3 — TrustBonding prototype

Public sources: https://www.docs.intuition.systems/docs/contracts/trust-bonding ; https://www.docs.intuition.systems/docs/intuition-smart-contracts/trust-bonding ; https://github.com/0xIntuition/intuition-contracts-v2/blob/main/src/external/curve/VotingEscrow.sol . Current source defines escrow Deposit and Withdraw layouts and action codes; reward layout independently matches recovered logs. Historical implementation ABI equivalence is not established. Recovered storage samples show three implementations, not exact upgrade boundaries.

`annual.mjs` supplies bounded wallet-filtered RPC scanning, decoding and exact base-unit aggregation. Scan caller must supply witnessed UTC block boundaries (see original probe). No automatic annual completeness claim. Deposit total is WTRUST credited to the wallet's lock (including deposit_for), not necessarily the wallet's own expenditure. Extension-only action count excludes any historical combined amount/time operation not represented by that action; longest observed remaining commitment is not total participation duration. Withdrawals are WTRUST; rewards are native TRUST, attributed to indexed claimant, which may differ from recipient. Rewards claimed in the period do not establish earned epochs. Participation duration and active epochs remain null; opening lock state, global unlock history and historical semantics must be verified first. The RPC log result cap and request cap are conservative prototype choices; successful scans cannot prove absence of silent provider truncation. Current source ABI hashes obtained via web3_sha3 at runtime, not independently verified across upgrades. Current balance and historic lock state not implemented. No live annual validation yet.

## v0.4 — Knowledge connections and ecosystem counts

`prototypes/blockchain/connections.mjs` adds direct term matching for positive deposits. Outgoing connections count distinct other creators of exact atom/triple IDs deposited into by the wallet during the reporting period. Incoming connections count distinct other senders depositing into exact terms created by the wallet during the same period; creation before 2026, indirect relationships, counter-term mapping and social relationships are excluded. Amounts are after fees, not payments to the creator or current positions. Self deposits and zero amounts are excluded. Unresolved IDs, query errors and caps remain explicit; observed relationships are lower bounds, not complete totals. The evidence schema confirms relevant field names; the new lookup and aggregate queries themselves have not been live validated. Default caps: 1,000 terms per direction, batches of 25, 100 pages of 50 per incoming batch; production requires a tighter overall request budget and rate-limit tests. Graph edges represent these observed relationships only, not friendship or endorsement.

Ecosystem count prototype requests date-filtered aggregate row counts for atoms, triples, deposits and redemptions separately. No ecosystem totals were recovered or fabricated. Aggregate availability, permissions, row semantics, historical version coverage and index freshness need live checks. Unique network wallets, chain-wide transactions and ecosystem TrustBonding totals remain pending; do not substitute protocol row counts for them. All results are marked partial until independent coverage validation. No additional paid dependencies.

## v0.5 — Personality and narrative

See PERSONALITY_ENGINE.md for pilot thresholds, coverage semantics, input adapters and exclusions. `prototypes/metrics/personality.mjs` supersedes the older identity prototype for integration. All identity criteria are provisional editorial decisions; no population analysis has been performed. Wallet-only identities can unlock without social data. Neither missing historical staking duration nor deferred social data becomes zero. No live data verification is claimed. Nine additional offline tests pass.

## v0.6 — Universal archetypes, deferred social provider and sharing
See PERSONALITY_ENGINE.md for the approved collection and updated pilot. `prototypes/social-data/provider.mjs` validates username and cutoff, accepts an injected normalized provider, returns explicit unavailable by default or on failure, and marks all retrieved data partial until coverage is independently verified. No paid provider, account, API key, archive requirement or scraping is enabled. Provider must supply stable author ID, normalized public posts, timestamp, visibility, post ID and optional engagement/context fields; production must verify authorization, completeness, payload validation, request budgets, cancellation and provider permissions. Social metrics use contextual filters (no standalone 33, hashtags or TrustBonding mention metrics). Unrelated uses may still be misclassified; no claim of exact annual social coverage.

`prototypes/sharing/share.mjs` generates an encoded public X web composer link with user-approved text and an HTTPS URL. It does not post automatically or upload images. Native file sharing is feature-detected, with unsupported/cancelled/failed outcomes; successful handoff is not proof of a published post. Production UI must provide PNG generation/download and manual attachment fallback, preview, copy link, and explicit confirmation before including any wallet address. The summary prototype excludes incomplete numeric metrics; production may add explicitly labelled observed values after review. No final domain or rendered graphics are assumed. Browser testing remains pending.

Status: 39 offline tests passed; historical live wallet, TrustBonding, connections and ecosystem aggregate verification remain outstanding. This is a consolidated technical draft, not a fully verified Data Bible or release-ready website.

## Production addendum — fixed December edition

The production result envelope records version, status, scope, source, cutoff, last query time, issue summary and request count. A stream can exhaust its defined indexed scope independently. Earlier valid pages are retained across partial retry in memory. Terms/relationships and reward observations carry separate scope. No cross-version completeness is inferred from empty-page termination.

| Metric | Production definition and evidence |
| --- | --- |
| Genesis | Earliest timestamp among distinct accepted V1 transactions in the reporting window, ordered by timestamp then transaction hash. Direct explorer reference. |
| Footprints | Distinct V1 atom/triple creation rows where wallet is creator. Distinct transactions use canonical lowercase hash across the creator and sender streams. |
| Rhythm | UTC unique transaction counts by calendar day/month, consecutive observed active-day run, and activity days. Dates follow indexed time sampled against a canonical RPC receipt. |
| Conviction | Exact positive or zero V1 net deposit assets and indexed redemption assets. Sum arbitrary precision strings, then divide by 10^18 for TRUST display. Vault identity is term ID and curve ID. Current-era reward observations sum raw native TRUST amount of validated claimant events in the tested post-upgrade range. |
| Connections | Distinct direct other creators associated with terms the wallet funded, and distinct other positive depositors on terms the wallet created in 2026. Exclude network zero address and self, deduplicate stable IDs. Unresolved term owners remain unknown. |
| Identity and achievements | Preserved canonical rules in personality.mjs. Positive observed evidence may unlock monotonic paths. Approximate social counts, qualitative automatic labels, lock principal/tenure and unsupported counters remain unknown. |
| Collective aggregate | Edition stores only observed V1 row counts with units, dates, snapshot time and source. Partial coverage remains explicit. No network transaction, unique-wallet, full-year or ecosystem-wide TrustBonding claims. |

The net deposit field was reconciled with its ABI-positioned word in one independent receipt. Data sourcing is documented in ../research/SOURCE_VERIFICATION.md. Personal currencies are native TRUST graph assets. WTRUST principal and annual epoch-earned values are outside displayed coverage. No fake or legacy illustrative values are connected to the UI.

