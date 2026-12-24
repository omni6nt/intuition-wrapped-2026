
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  normalizeRelevantPosts,
  summarizeSocialPosts
} from '../app/social.mjs';

const scope = {
  start: '2026-01-01T00:00:00Z',
  cutoff: '2026-12-17T00:00:00Z'
};

function row(id, overrides = {}) {
  return {
    id: String(id),
    timestamp: '2026-06-01T12:00:00Z',
    text: 'gTrust @0xIntuition',
    kind: 'original',
    source: 'fixture',
    engagement: {
      likes: 10,
      views: 100,
      reposts: 2
    },
    ...overrides
  };
}

function summarize(records) {
  return summarizeSocialPosts(
    normalizeRelevantPosts(records, scope),
    'omni6nt'
  );
}

test('engagement excludes reposted content', () => {
  const result = summarize([
    row(1),
    row(2, {
      kind: 'repost',
      engagement: {
        likes: 9999,
        views: 999999,
        reposts: 999
      }
    })
  ]);

  assert.equal(result.totalPosts, 2);
  assert.equal(result.authoredPosts, 1);
  assert.equal(result.engagement.likes.total, 10);
  assert.equal(result.engagement.views.total, 100);
  assert.equal(result.engagement.reposts.total, 2);
});

test('expressions count posts rather than occurrences', () => {
  const result = summarize([
    row(1, {
      text: 'gTrust gTrust gTrust (3,3) (3,3)'
    }),
    row(2, {
      text: '$TRUST the process'
    }),
    row(3, {
      text: 'gTrust (3,3)',
      kind: 'repost'
    })
  ]);

  assert.deepEqual(result.expressions, {
    gTrust: 1,
    threeThree: 1,
    trustProcess: 1
  });
});

test('duplicate records enrich missing metrics without inflating counts', () => {
  const result = summarize([
    row(1, {
      engagement: {
        likes: 10,
        views: null,
        reposts: 2
      }
    }),
    row(1, {
      source: 'second-provider',
      engagement: {
        likes: 10,
        views: 500,
        reposts: 2
      }
    })
  ]);

  assert.equal(result.totalPosts, 1);
  assert.equal(result.counts.original, 1);
  assert.equal(result.engagement.likes.total, 10);
  assert.equal(result.engagement.views.total, 500);
  assert.equal(result.expressions.gTrust, 1);
});

test('missing engagement remains unknown', () => {
  const result = summarize([
    row(1, { engagement: {} })
  ]);

  for (const field of ['likes', 'views', 'reposts']) {
    assert.equal(result.engagement[field].total, null);
    assert.equal(result.engagement[field].measuredPosts, 0);
    assert.equal(result.engagement[field].complete, false);
  }

  assert.equal(result.standout, null);
});

test('verified zero differs from missing engagement', () => {
  const result = summarize([
    row(1, {
      engagement: {
        likes: 0,
        views: 0,
        reposts: 0
      }
    })
  ]);

  assert.equal(result.engagement.likes.total, 0);
  assert.equal(result.engagement.likes.complete, true);
  assert.equal(result.standout, null);
});

test('partial engagement retains measurement coverage', () => {
  const result = summarize([
    row(1),
    row(2, { engagement: {} })
  ]);

  assert.deepEqual(result.engagement.likes, {
    total: 10,
    measuredPosts: 1,
    eligiblePosts: 2,
    complete: false
  });
});

test('connections exclude self and duplicate targets', () => {
  const result = summarize([
    row(1, {
      kind: 'reply',
      contextAccount: 'builder'
    }),
    row(2, {
      kind: 'reply',
      contextAccount: '@Builder'
    }),
    row(3, {
      kind: 'reply',
      contextAccount: '0xIntuition'
    }),
    row(4, {
      kind: 'reply',
      contextAccount: 'omni6nt'
    }),
    row(5, {
      kind: 'reply'
    })
  ]);

  assert.equal(result.connections.distinctReplyTargets, 2);
  assert.equal(result.connections.repliesWithTarget, 4);
  assert.equal(result.connections.totalReplies, 5);
});

test('standout selects original posts using deterministic ranking', () => {
  const result = summarize([
    row(1,{text:"Intuition Protocol",engagement:{likes:5000,views:9000,reposts:100}}),
    row(2, {text:"Building with @0xIntuition",
      engagement: {
        likes: 50,
        views: 200,
        reposts: 5
      }
    }),
    row(3, {
      kind:"reply",text:"@0xIntuition gTrust",
      engagement: {
        likes: 999,
        views: 9999,
        reposts: 99
      }
    })
  ]);

  assert.equal(result.standout.id, '2');
  assert.equal(result.standout.likes, 50);
  assert.equal(result.standout.rankedBy, 'likes');
  assert.equal(
    result.standout.url,
    'https://x.com/i/web/status/2'
  );
});

test('irrelevant and out-of-scope records are excluded', () => {
  const result = summarize([
    row(1),
    row(2, { text: 'generic trust' }),
    row(3, { text: 'ViewPoint' }),
    row(4, {
      timestamp: '2026-12-17T00:00:00Z'
    }),
    row(5, {
      timestamp: '2025-12-31T23:59:59Z'
    })
  ]);

  assert.equal(result.totalPosts, 1);
});

test('normalized records and summaries exclude raw post text', () => {
  const marker = 'PRIVATE_FIXTURE_CONTENT_123';

  const records = [
    row(1, {
      text: `gTrust ${marker}`
    })
  ];

  const normalized = normalizeRelevantPosts(records, scope);
  const result = summarize(records);

  assert.equal(JSON.stringify(normalized).includes(marker), false);
  assert.equal(JSON.stringify(result).includes(marker), false);
});
