# Social tests

Live credential-free evidence in [social-probe.jsonl](../evidence/social-probe.jsonl). The Node harness sent the query as encoded input. It followed no redirects and did not call internal X routes.

| Test | Observed | Interpretation |
| --- | --- | --- |
| January strong anchors (mention, gTRUST, cashtag, Intuition) | Official full archive 401 | No rows or syntax observation |
| June punctuation and eye emoji | Official full archive 401 | Quoting and matching require authorized tests |
| December reply variant | Official full archive 401 | No reply fields or pagination observed |
| Username lookup | Official endpoint 401 | Account existence, eligibility and stable ID not established |
| Public X search | 307 redirect to a login flow | No anonymous search results |
| Weir API discovery and Wrapped page | Both HTTP 200 | Reachability only, no feed or credit consumption observed |

The official failure body includes title, type, status and detail. A documented successful X body uses data, includes and meta (including next_token when applicable). This is a schema expectation. Public web search did not surface a representative @omni6nt post that could be verified against those windows. Zero returned records in this test is **unavailable**, and zero provider credits were spent. [Search docs](https://docs.x.com/x-api/posts/search/introduction)

## Owner pilot if permitted

1. Create one account at Weir using the sign-up path, create a workspace on the free plan, leave payments unset, read the [terms](https://weirapp.io/terms), and confirm upstream rights for yearly processing, output, caching and removals with Weir.
2. In [API keys](https://weirapp.io/settings/api-keys) or the link in [Quickstart](https://docs.weirapp.io/quickstart), issue a workspace key with X read access. Keep it in a local environment variable or a server-side secret. Use neither external X account credentials nor scopes for writes. Set a pilot maximum of 250 credits and verify balance/rate endpoints before and after.
3. Run one dated search per month group with each strong anchor; run exact controls for known positive URLs supplied by the account owner, reply tests, no-match and duplicate controls, punctuation/emoji with and without additional context, at least one cursor continuation, and a cutoff-boundary control. Record exact shape, window, distinct IDs, observed engagement fields, cursor termination, return status and credit delta. Compare author IDs from profile and post data. Confirm content can be removed before persisting.
4. Official X requires developer console signup and an app bearer plus a paying entitlement; do not fund this route. Trial alternatives require account creation, their own read-only API key, verified zero spending and written rights. Start with TweetAPI for nonrenewing comparison or TwexAPI for a per-result comparison, only if they clear the same gate.
