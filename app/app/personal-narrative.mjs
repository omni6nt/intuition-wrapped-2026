
import { formatTrust } from '../prototypes/blockchain/wallet-engine.mjs';

const positive = value =>
  typeof value === 'number' &&
  Number.isFinite(value) &&
  value > 0 ? value : null;

const rows = (...fields) =>
  fields.filter(([value]) =>
    value !== null && value !== undefined
  );

function supported(wallet, key, stream) {
  const value = wallet?.metrics?.[key];

  if (value == null) return null;

  if (
    (value === 0 || value === '0') &&
    wallet.streams?.[stream]?.status !== 'exhausted'
  ) return null;

  return value;
}

function money(value) {
  if (value == null) return null;

  try {
    return formatTrust(value) + ' TRUST';
  } catch {
    return null;
  }
}

// Good enough for scoring. Displayed amounts keep their exact value.
function trustNumber(value) {
  if (value == null) return null;

  try {
    return Number(formatTrust(value));
  } catch {
    return null;
  }
}

function engagementMetric(social, field) {
  const metric = social?.engagement?.[field];

  return positive(metric?.total);
}

export function collectNarrativeMetrics(
  result = null,
  social = null
) {
  const wallet = result?.wallet;
  const m = wallet?.metrics;
  const c = result?.connections?.metrics;

  return {
    wallet: wallet ? {
      atoms: supported(
        wallet, 'atomsCreated', 'atoms'
      ),

      triples: supported(
        wallet, 'triplesCreated', 'triples'
      ),

      transactions:
        positive(m?.uniqueIndexedTransactions) ??
        (wallet.indexedStreamsExhausted
          ? m?.uniqueIndexedTransactions ?? null
          : null),

      terms:
        positive(m?.uniqueTerms) ??
        (wallet.indexedStreamsExhausted
          ? m?.uniqueTerms ?? null
          : null),

      deposits: money(supported(
        wallet, 'netDepositBaseUnits', 'deposits'
      )),

      redemptions: money(supported(
        wallet, 'redemptionAssetsBaseUnits',
        'redemptions'
      )),

      depositedTrust: trustNumber(supported(
        wallet, 'netDepositBaseUnits', 'deposits'
      )),

      redeemedTrust: trustNumber(supported(
        wallet, 'redemptionAssetsBaseUnits',
        'redemptions'
      )),

      vaults: positive(m?.positiveDepositVaults),

      backedTerms: positive(m?.backedTerms),

      creators: positive(c?.observedOtherCreators),

      depositors: positive(
        c?.observedOtherDepositors
      ),

      supportedCreations: positive(
        c?.createdTermsReceivingDeposits
      ),

      incoming: money(
        c?.otherDepositsAfterFeesBaseUnits
      )
    } : null,

    social: social ? {
      originals: positive(social.counts?.original),

      replies: positive(social.counts?.reply),

      likesMeasured: social.engagement?.likes?.measuredPosts ?? null,
      likesPerMeasuredPost: social.engagement?.likes?.measuredPosts > 0 ? social.engagement.likes.total / social.engagement.likes.measuredPosts : null,
      likes: engagementMetric(social, 'likes'),

      views: engagementMetric(social, 'views'),

      reposts: engagementMetric(social, 'reposts'),

      gTrust: positive(
        social.expressions?.gTrust
      ),

      threeThree: positive(
        social.expressions?.threeThree
      ),

      trustProcess: positive(
        social.expressions?.trustProcess
      ),

      connections: positive(
        social.connections?.distinctReplyTargets
      ),

      standout: social.standout ?? null
    } : null
  };
}

export function buildPersonalNarrative(
  metrics,
  {
    persona = null,
    secondary = null,
    description = '',
    badges = []
  } = {}
) {
  const w = metrics.wallet;
  const x = metrics.social;

  const combined = Boolean(w && x);

  const featured = persona
    ? 'The ' + persona
    : 'Still becoming';

  const identityRows = rows(
    [
      persona
        ? combined
          ? 'Wallet and X'
          : w ? 'Wallet' : 'X'
        : null,
      'Your journey through'
    ],
    [
      persona && secondary
        ? 'The ' + secondary
        : null,
      'Secondary Affinity'
    ]
  );

  const journey = rows(
    [w?.transactions, 'Observed transactions'],
    [x?.standout?.likes, 'Standout post likes'],
    [x?.standout?.views, 'Standout post views'],
    [x?.standout?.reposts, 'Standout post reposts']
  );

  const imprint = rows(
    [w?.atoms, 'Atoms created'],
    [w?.triples, 'Triples created'],
    [x?.originals, 'Original posts'],
    [x?.replies, 'Replies']
  );

  const resonance = rows(
    [x?.likes, 'Observed likes received'],
    [x?.views, 'Observed views received'],
    [x?.reposts, 'Observed reposts received'],
    [w?.incoming, 'Total deposited on your creations']
  );

  const conviction = rows(
    [w?.deposits, 'Deposits after fees'],
    [w?.redemptions, 'Withdrawn'],
    [w?.vaults, 'Vaults supported'],
    [x?.gTrust, 'Posts containing gTrust'],
    [x?.threeThree, 'Posts containing (3,3)'],
    [x?.trustProcess, 'Trust the process posts']
  );

  const connections = rows(
    [w?.creators, 'Other creators supported'],
    [w?.depositors, 'Wallets supporting your creations'],
    [w?.terms, 'Distinct terms explored'],
    [w?.supportedCreations, 'Your creations supported by others'],
    [x?.connections, 'Distinct accounts replied to']
  );

  const walletHighlights = rows(
    [positive(w?.atoms), 'Atoms created'],
    [positive(w?.triples), 'Triples created'],
    [positive(w?.transactions), 'Transactions'],
    [w?.creators, 'Creators supported'],
    [w?.vaults, 'Vaults supported']
  );

  const socialHighlights = rows(
    [x?.originals, 'Original posts'],
    [x?.replies, 'Replies'],
    [x?.likes, 'Likes received'],
    [x?.views, 'Views received'],
    [x?.connections, 'Accounts replied to'],
    [x?.gTrust, 'gTrust posts']
  );

  const highlights = combined
    ? rows(
        walletHighlights[0] ?? [null, ''],
        socialHighlights[0] ?? [null, ''],
        walletHighlights[1] ??
          socialHighlights[1] ??
          [null, '']
      )
    : (w ? walletHighlights : socialHighlights)
        .slice(0, 3);

  return {
    persona,
    secondary: persona ? secondary : null,
    metrics: highlights,
    badges,
    standout: x?.standout ?? null,

    slides: [
      [
        'Journey',
        'Your year on Intuition.',
        combined
          ? 'Two perspectives on your observed year.'
          : w
            ? 'Your activity across the Intuition knowledge graph.'
            : 'A standout original post from your retrieved history.',
        journey,
        'Every signal leaves a trace.'
      ],
      [
        'Imprint',
        "You left something behind.",
        'Ideas created, connections made and conversations started.',
        imprint,
        'You left something behind.'
      ],
      [
        'Resonance',
        'Your signal travelled.',
        'Your contributions reached beyond you.',
        resonance,
        'Good signals rarely travel alone.'
      ],
      [
        'Conviction',
        'Some things are more than a phase.',
        'The ways you put your conviction into action.',
        conviction,
        'Some things are more than a phase.'
      ],
      [
        'Connections',
        "The graph was never a solo machine.",
        'The people and knowledge you connected with.',
        connections,
        'Knowledge grows together.'
      ],
      [
        'Identity',
        featured,
        persona
          ? description
          : 'There is not enough observed evidence to assign an identity.',
        identityRows,
        persona
          ? 'You are ' + featured + '.'
          : 'Your story is still being written.'
      ],
      [
        'Legacy',
        featured,
        'A fragment of your 2026 Intuition journey.' + (persona && secondary ? ' Secondary Affinity: The ' + secondary + '.' : ''),
        highlights,
        'The graph remembers.'
      ]
    ]
  };
}
