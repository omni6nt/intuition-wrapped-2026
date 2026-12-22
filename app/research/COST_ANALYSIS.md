# Cost analysis

## Social capacity

Illustrative optimistic case per distinct handle per calendar month after deduplication of simultaneous requests. One 1-credit profile call plus three search pages with 20 returned posts each at 21 credits each = 4 calls and 64 credits. At 1 KB per returned post, JSON data is around 60 KB per handle before indexes, transport, and metadata. Additional pages, empty queries, profile pricing, or retries can change the result. Weir reports about 160–220 credits for its own Wrapped, which would serve 22–31 completed runs at 5,000 credits. [Pricing](https://weirapp.io/pricing) · [Wrapped estimate](https://weirapp.io/blog/twitter-wrapped)

| Distinct visitors | Requests uncached | Approx. payload | Weir credits uncached | Credits with 80% previously cached |
| ---: | ---: | ---: | ---: | ---: |
| 100 | 400 | 6 MB | 6,400 | 1,280 |
| 500 | 2,000 | 30 MB | 32,000 | 6,400 |
| 1,000 | 4,000 | 60 MB | 64,000 | 12,800 |
| 5,000 | 20,000 | 300 MB | 320,000 | 64,000 |
| 10,000 | 40,000 | 600 MB | 640,000 | 128,000 |

At this optimistic rate 78 uncached handles fit in a full month (62 at a 4,000 credit cap). The uncached official X post-read subtotal would be $30/$150/$300/$1,500/$3,000 at the same volumes, excluding lookups. Current plan for unknown usernames spends zero and gracefully supplies wallet/local input choices. Publishing a permitted static snapshot depends on dataset permission. Matching and cache must use the stable author identifier, normalized aliases, cutoff and metric version. Cache hits require permission and current removal status.

## Static and chain

Pick [Cloudflare Pages Free](https://developers.cloudflare.com/pages/platform/limits/) on its provided subdomain. Documented limits include 500 builds/month, 20,000 files and 25 MiB per asset. Prefer one versioned data build and verified static release per update. GitHub Pages free public repo is a fallback for this editorial project if its [usage conditions and 100 GB/month soft bandwidth cap](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) are met. An illustrative 1 MB first load is 0.1/0.5/1/5/10 GB for the same visitor tiers before media and cache. Keep motion assets lazy. Hosted Intuition APIs do not imply a quota guarantee. Four GraphQL pages for each fresh wallet would be 400 to 40,000 requests across the modeled range. Label that as variable and cap work per wallet.

No payment method, credits, automatic upgrade, R2, paid analytics, or Functions on the mandatory path. For any permitted pilot enforce per-period credit reserve with an atomic budget when shared, deny by default without vendor hard stop, collapse inflight requests, watch 401/429/timeout, and serve a static eligible snapshot or partial coverage after disablement. Keep optional evidence downloads and offline aggregation available during an outage.
