# Identity classification

Rules version `identity-2026.5`, in `app/app/behavioral-identity.mjs`. Each identity gets a score from 0 to 1. The highest score wins and needs at least 0.5. Counts give less and less extra credit as they grow.

| Identity | What raises the score | Needs at least |
| --- | --- | --- |
| Architect | Atoms created | 5 atoms |
| Weaver | Triples created | 5 triples |
| Believer | Vaults backed, multiplied by the share of touched terms that were backed. A term counts once, even if both of its curves were backed. The amount of TRUST does not matter. Withdrawals lower it by a fifth at most. | 4 vaults |
| Oracle | Wallets depositing on your creations | 3 wallets |
| Connector | Creators you supported and wallets that supported you | 8 together |
| Signal | How many of your creations others supported | 4 creations |
| Explorer | Distinct terms, and how varied they are for the number of transactions | 10 terms |
| Eternal | The weakest of transactions, atoms, triples and vaults | See below |

**Eternal comes first.** Its score is the lowest of its parts, so it can never beat Architect or Weaver on score. When it reaches 0.9 it is given before the others. That takes about 450 transactions, 90 atoms, 90 triples and 270 vaults.

**Quiet wallets** that reach no threshold get the identity they lean towards, with text that says so.

**Second identity** is the next highest score, if it is at least 0.5 and at least three quarters of the first.
