# Identity classification

`identity-2026.1` is a deterministic rule set. A signal qualifies only when its observed count reaches the threshold in the table. Unavailable observations do not contribute. Documented lower bounds can qualify once the threshold has actually been observed.

| Identity | Evidence signal and threshold |
| --- | --- |
| Architect | 10 atoms, or at least 5 atoms and 10 triples |
| Weaver | 5 triples, or at least 2 triples and 4 distinct predicates |
| Believer | 30 independently verified TrustBonding participation days. A reward claim alone is insufficient. |
| Oracle | 5 distinct predicates or 5 distinct vaults receiving positive deposits |
| Connector | 8 distinct observed creators supported or 8 distinct relevant social accounts |
| Signal | 4 relevant originals or 8 relevant replies |
| Explorer | 20 observed terms or 5 verified ecosystem projects |
| Eternal | 45 active UTC days or a 14-day observed streak |

The best qualifying dimension is capped at twice its threshold and contributes up to 0.9. A second qualifying dimension adds 0.1. Ties use the fixed archetype order shown above. Transaction volume and raw social volume are not scored. Total transaction counts never unlock Signal. The trusted wallet adapter populates supported evidence from the existing public graph. Predicate and verified historical bond-day signals are unavailable in the current wallet adapter. All eight threshold paths are tested with controlled fixtures. Social-dependent paths cannot currently receive live evidence.

The app keeps the eight original Page08 sculpture buffers and assigns the corresponding renderer automatically. If no observed signals qualify, the site explains insufficient evidence and can export an observed-activity card without an invented sculpture. Achievement thresholds have separate explicit eligibility. No percentiles are calculated.
