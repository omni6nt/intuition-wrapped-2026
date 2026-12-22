# Source verification matrix

| Source | Result | Evidence |
| --- | --- | --- |
| Public Intuition mainnet RPC | Chain ID 1155, historical code/storage and events. JSON-RPC `POST` preflight accepted. | `evidence/chain-probe.json`, `evidence/production-live.json` |
| V1 GraphQL | Fresh schema, atoms/triples/deposits/redemptions in three months, wallet query and scoped aggregate. Browser origin preflight 204. | `evidence/indexer-probe.json`, `evidence/production-live.json` |
| Explorer | Legacy `/api` log route returned upgrade and claimant records; `/api/v2` returned 404 for tested stats endpoint, contract ABI route returned unverified. | `evidence/indexer-probe.json`, `evidence/production-live.json` |
| V2 Core / SDK | Official docs distinguish self-hosted V2 Query API from hosted V1 GraphQL. No hosted V2 replacement verified. | [Intuition SDK endpoint map](https://www.docs.intuition.systems/docs/build/read-with-sdk) · [Core](https://github.com/0xIntuition/intuition-core) |
| V1 coverage and counts | RPC witness anchors January 1 at 156,025 and Dec 17 00:00 UTC at 12,599,296. Single matching receipt log confirms the recorded deposit actor/term and net amount for the test event. | `evidence/chain-probe.json`, `evidence/reconciliation.json` |
| MultiVault | Proxy `0x6E35cF57A41fA15eA0EaE9C33e751b01A784Fe7e`, implementation changed at 10,007,923 from `0xc6f28a5ffe30eee3fade5080b8930c58187f4903` to `0x07bf05d767414b36ac9259e41db06f1f3a1d7b5f`. | [Release notes](https://github.com/0xIntuition/intuition-contracts-v2/releases) · `evidence/indexer-probe.json` |
| TrustBonding | Proxy `0x635bBD1367B66E7B16a21D6E5A63C812fFC00617`, implementation sampled was `0xd53f4b04fb8ecc20076993ab6a3aadae027573be`, then `0xd1716d4430466397fc88e938e97c7e12adcecf24` at 3,269,759 and `0xf43a386d6c470f3e257fa2e2ed2a46f7abea635a` at 10,007,923. WTRUST token call returned the expected address. Reward amount verified in canonical payment log; escrow decoding and exhaustive era replay remain launch blockers for the corresponding features. | [Deployments](https://www.docs.intuition.systems/docs/contracts/deployments) · [TrustBonding](https://www.docs.intuition.systems/docs/contracts/trust-bonding) · `evidence/indexer-probe.json` |
| X | Official search probe 401 and web search redirected to login. Deferred by the handoff. | `evidence/social-probe.jsonl` |
| Editorial | Public source URLs and offline validated dataset. Exact dates for unresolved imported leads excluded from render. | [Editorial review](EDITORIAL_REVIEW.md) · `data/edition-evidence.json` |
