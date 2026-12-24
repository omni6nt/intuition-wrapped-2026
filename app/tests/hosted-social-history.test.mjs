import test from 'node:test';
import assert from 'node:assert/strict';

import {
  makeHostedSocialHistory
} from '../../server/hosted-social-history.mjs';

import {
  ProviderError
} from '../../server/social-providers.mjs';

const NOW = Date.parse('2026-12-23T12:00:00Z');

const ENV = {
  SOCIAL_ENABLED: 'true',
  TWEXAPI_KEY: 'fixture',
  TWEX_FREE_ONLY: 'confirmed',
  APIFY_TOKEN: 'fixture',
  APIFY_FREE_ONLY: 'confirmed'
};

function fixture({
  twexStatus = 200,
  apifyStatus = 200,
  now = NOW,
  quotaFailure = false,
  busy = false,
  env = ENV
} = {}) {

  const cache = new Map();
  const calls = [];
  const reservations = [];
  const pacing = [];
  const cooldowns = new Map();

  let releases = 0;

  const quota = {
    getCache: async key => cache.get(key) ?? null,

    setCache: async (key, value) => {
      cache.set(key, value);
    },

    acquireLock: async () => !busy,

    releaseLock: async () => {
      releases++;
    },

    getCooldown: async id => cooldowns.get(id) ?? 0,

    setCooldown: async (id, until) => {
      cooldowns.set(id, until);
    },

    reserve: async (...args) => {
      if (quotaFailure) {
        throw new ProviderError(
          'quota_store_unavailable'
        );
      }

      reservations.push(args);
    },

    acquireProviderSlot: async (id, operation) => {
      pacing.push({ id, operation });
      return 0;
    }
  };

  const fetcher = async url => {
    const u = new URL(url);

    calls.push({
      host: u.hostname,
      path: u.pathname
    });

    if (u.pathname === '/balance') {
      return Response.json({
        code: 200,
        data: 19700
      });
    }

    if (u.hostname === 'api.twexapi.io') {
      if (twexStatus !== 200) {
        return new Response(null, {
          status: twexStatus,
          headers: {
            'Retry-After': '10.5'
          }
        });
      }

      return Response.json({
        code: 200,
        data: [
          {
            tweet_id: '101',
            text: 'gTrust',
            created_at_datetime:
              '2026-12-01T12:00:00Z',
            user: {
              screen_name: 'omni6nt'
            }
          },
          {
            tweet_id: '102',
            text: 'Intuition Protocol',
            created_at_datetime:
              '2026-12-02T12:00:00Z',
            user: {
              screen_name: 'omni6nt'
            }
          }
        ],
        has_next_page: false
      });
    }

    if (u.pathname.endsWith('/limits')) {
      return Response.json({
        data: {
          limits: {
            maxMonthlyUsageUsd: 5
          },
          current: {
            monthlyUsageUsd: 0.04
          },
          monthlyUsageCycle: {
            startAt: '2026-12-22T00:00:00Z',
            endAt: '2027-01-21T00:00:00Z'
          }
        }
      });
    }

    if (u.hostname === 'api.apify.com') {
      if (apifyStatus !== 200) {
        return new Response(null, {
          status: apifyStatus
        });
      }

      return Response.json([
        {
          id: '102',
          text: 'Intuition Protocol',
          createdAt: '2026-12-02T12:00:00Z',
          author: {
            userName: 'omni6nt'
          }
        },
        {
          id: '103',
          text: 'gTrust',
          createdAt: '2026-12-03T12:00:00Z',
          author: {
            userName: 'omni6nt'
          }
        }
      ]);
    }

    throw new Error('Unexpected provider request');
  };

  const engine = makeHostedSocialHistory({
    env,
    quota,
    fetcher,
    now: () => now
  });

  return {
    engine,
    cache,
    calls,
    reservations,
    pacing,
    cooldowns,
    releases: () => releases
  };
}

test('merges providers and removes duplicate posts', async () => {
  const f = fixture();
  const r = await f.engine.lookup('omni6nt');

  assert.equal(r.status, 'observed');
  assert.equal(r.coverage, 'partial');
  assert.equal(r.totalPosts, 3);
  assert.equal(r.authoredPosts, 3);
  assert.equal(r.counts.original, 3);
  assert.equal(r.activity.activeDays, 3);

  assert.deepEqual(r.providers, [
    'TwexAPI',
    'Apify'
  ]);

  assert.equal(f.releases(), 1);
});

test('falls back to Apify when TwexAPI fails', async () => {
  const f = fixture({
    twexStatus: 503
  });

  const r = await f.engine.lookup('omni6nt');

  assert.equal(r.status, 'observed');
  assert.equal(r.totalPosts, 2);
  assert.deepEqual(r.providers, ['Apify']);
});

test('preserves TwexAPI results when Apify fails', async () => {
  const f = fixture({
    apifyStatus: 503
  });

  const r = await f.engine.lookup('omni6nt');

  assert.equal(r.status, 'observed');
  assert.equal(r.totalPosts, 2);
  assert.deepEqual(r.providers, ['TwexAPI']);
});

test('reuses cached results without new provider requests', async () => {
  const f = fixture();

  const first = await f.engine.lookup('omni6nt');
  const requestCount = f.calls.length;
  const reservationCount = f.reservations.length;

  const second = await f.engine.lookup('omni6nt');

  assert.deepEqual(first, second);
  assert.equal(f.calls.length, requestCount);

  assert.equal(
    f.reservations.length,
    reservationCount
  );

  assert.equal(f.cache.size, 1);

  const key = [...f.cache.keys()][0];

  assert.ok(key.includes('social-5'));
});

test('cached summary excludes raw post content', async () => {
  const f = fixture();

  await f.engine.lookup('omni6nt');

  const stored = JSON.stringify([
    ...f.cache.values()
  ]);

  assert.ok(!stored.includes('"gTrust"'+String.fromCharCode(44))); assert.ok(!stored.includes('"text"')); assert.ok(!stored.includes('"contextAccount"'));
  assert.ok(!stored.includes('Intuition Protocol'));
  assert.ok(!stored.includes('tweet_id'));
});

test('expired TwexAPI allowance prevents all TwexAPI requests', async () => {
  const f = fixture({
    now: Date.parse('2026-12-30T12:00:00Z')
  });

  const r = await f.engine.lookup('omni6nt');

  assert.equal(r.status, 'observed');
  assert.deepEqual(r.providers, ['Apify']);

  assert.ok(
    !f.calls.some(
      c => c.host === 'api.twexapi.io'
    )
  );
});

test('TwexAPI uses shared pacing for balance and search', async () => {
  const f = fixture();

  await f.engine.lookup('omni6nt');

  assert.deepEqual(f.pacing, Array.from({length:4}, () => [{id:'twex',operation:'read'},{id:'twex',operation:'search'}]).flat());
});

test('rate-limited provider enters cooldown and fallback works', async () => {
  const f = fixture({
    twexStatus: 429
  });

  const r = await f.engine.lookup('omni6nt');

  assert.equal(r.status, 'observed');
  assert.deepEqual(r.providers, ['Apify']);

  assert.ok(
    f.cooldowns.get('twex') >= NOW + 60000
  );
});

test('quota failure prevents chargeable search requests', async () => {
  const f = fixture({
    quotaFailure: true
  });

  const r = await f.engine.lookup('omni6nt');

  assert.equal(r.status, 'unavailable');

  assert.equal(
    r.reason,
    'quota_store_unavailable'
  );

  assert.equal(f.calls.length, 1);
  assert.equal(f.calls[0].path, '/balance');
  assert.equal(f.releases(), 1);
});

test('busy lock prevents concurrent provider retrieval', async () => {
  const f = fixture({
    busy: true
  });

  const r = await f.engine.lookup('omni6nt');

  assert.equal(r.status, 'unavailable');
  assert.equal(r.reason, 'busy');
  assert.equal(f.calls.length, 0);
  assert.equal(f.releases(), 0);
});

test('invalid username never reaches providers', async () => {
  const f = fixture();

  const r = await f.engine.lookup(
    'invalid username'
  );

  assert.equal(r.status, 'invalid');
  assert.equal(f.calls.length, 0);
});

test('disabled social integration never reaches providers', async () => {
  const f = fixture({
    env: {
      ...ENV,
      SOCIAL_ENABLED: 'false'
    }
  });

  const r = await f.engine.lookup('omni6nt');

  assert.equal(f.engine.enabled, false);
  assert.equal(r.status, 'unavailable');
  assert.equal(r.reason, 'disabled');
  assert.equal(f.calls.length, 0);
});

test('all providers failing returns unavailable instead of false zero activity', async () => {
  const f = fixture({
    twexStatus: 503,
    apifyStatus: 503
  });

  const r = await f.engine.lookup('omni6nt');

  assert.equal(r.status, 'unavailable');
  assert.equal(f.cache.size, 0);
  assert.equal(f.releases(), 1);
});