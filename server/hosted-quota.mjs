import { ProviderError } from './social-providers.mjs';

const PREFIX = 'intuition-wrapped:social:v1';

const RESERVE = `
local used = tonumber(redis.call('HGET', KEYS[1], 'used') or '0')
local requests = tonumber(redis.call('HGET', KEYS[1], 'requests') or '0')
local units = tonumber(ARGV[1])
local ceiling = tonumber(ARGV[2])
local remaining = tonumber(ARGV[3])
local maximum = tonumber(ARGV[4])

if units > remaining or used + units > ceiling or requests >= maximum then
  return 0
end

redis.call('HINCRBY', KEYS[1], 'used', units)
redis.call('HINCRBY', KEYS[1], 'requests', 1)
return 1
`;

const RELEASE = `
if redis.call('GET', KEYS[1]) == ARGV[1] then
  return redis.call('DEL', KEYS[1])
end
return 0
`;

export function makeHostedQuota({
  env = process.env,
  fetcher = fetch
} = {}) {
  const url = env.UPSTASH_REDIS_REST_URL;
  const token = env.UPSTASH_REDIS_REST_TOKEN;

  if (!url || !token) {
    throw new ProviderError('quota_store_unavailable');
  }

  const endpoint = new URL(url);

  if (
    endpoint.protocol !== 'https:' ||
    !endpoint.hostname.endsWith('.upstash.io')
  ) {
    throw new ProviderError('quota_store_unavailable');
  }

  async function command(...args) {
    try {
      const response = await fetcher(endpoint.origin, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(args),
        redirect: 'error',
        signal: AbortSignal.timeout(5000)
      });

      if (!response.ok) {
        throw new Error('Redis request failed');
      }

      const data = await response.json();

      if (data.error || !Object.hasOwn(data, 'result')) {
        throw new Error('Invalid Redis response');
      }

      return data.result;
    } catch {
      throw new ProviderError('quota_store_unavailable');
    }
  }

  return {
async allowRequest(visitor) {
  if (
    typeof visitor !== 'string' ||
    !/^[a-f0-9]{64}$/.test(visitor)
  ) {
    throw new ProviderError('invalid_visitor');
  }

  const script = `
    local visitorCount = tonumber(redis.call('GET', KEYS[1]) or '0')
    local globalCount = tonumber(redis.call('GET', KEYS[2]) or '0')

    if visitorCount >= 3 or globalCount >= 100 then
      return 0
    end

    if redis.call('INCR', KEYS[1]) == 1 then
      redis.call('EXPIRE', KEYS[1], 600)
    end

    if redis.call('INCR', KEYS[2]) == 1 then
      redis.call('EXPIRE', KEYS[2], 3600)
    end

    return 1
  `;

  const result = await command(
    'EVAL',
    script,
    2,
    `${PREFIX}:rate:visitor:${visitor}`,
    `${PREFIX}:rate:global`
  );

  return result === 1;
},
async acquireProviderSlot(id, operation = 'read') {
  if (id !== 'twex') {
    throw new ProviderError('unsupported_provider');
  }

  if (!['read', 'search'].includes(operation)) {
    throw new ProviderError('invalid_operation');
  }

  const script = `
    local general = redis.call('PTTL', KEYS[1])
    local search = redis.call('PTTL', KEYS[2])
    local wait = math.max(0, general)

    if ARGV[1] == 'search' then
      wait = math.max(wait, search)
    end

    if wait > 0 then
      return wait
    end

    redis.call('SET', KEYS[1], '1', 'PX', 5500)

    if ARGV[1] == 'search' then
      redis.call('SET', KEYS[2], '1', 'PX', 10500)
    end

    return 0
  `;

  const wait = await command(
    'EVAL',
    script,
    2,
    `${PREFIX}:pace:${id}:general`,
    `${PREFIX}:pace:${id}:search`,
    operation
  );

  if (!Number.isSafeInteger(wait) || wait < 0) {
    throw new ProviderError('quota_store_unavailable');
  }

  return wait;
},
    async reserve(id, budget, units, maxRequests = 100) {
      const values = [
        units,
        budget.ceiling,
        budget.remaining,
        maxRequests
      ];

      if (
        !values.every(Number.isSafeInteger) ||
        units <= 0 ||
        budget.ceiling < 0 ||
        budget.remaining < 0 ||
        maxRequests <= 0 ||
        typeof budget.window !== 'string' ||
        !budget.window
      ) {
        throw new ProviderError('uncertified_balance');
      }

      const result = await command(
        'EVAL',
        RESERVE,
        1,
        `${PREFIX}:quota:${id}:${budget.window}`,
        units,
        budget.ceiling,
        budget.remaining,
        maxRequests
      );

      if (result !== 1) {
        throw new ProviderError('free_allowance_exhausted');
      }
    },

    async getCache(key) {
      const value = await command(
        'GET',
        `${PREFIX}:cache:${key}`
      );

      return value === null ? null : JSON.parse(value);
    },

    async setCache(key, value) {
      await command(
        'SET',
        `${PREFIX}:cache:${key}`,
        JSON.stringify(value),
        'EX',
        value.status === 'observed' ? 31536000 : 3600
      );
    },

    async acquireLock(owner) {
      const result = await command(
        'SET',
        `${PREFIX}:lock`,
        owner,
        'NX',
        'EX',
        120
      );

      return result === 'OK';
    },

    async releaseLock(owner) {
      await command(
        'EVAL',
        RELEASE,
        1,
        `${PREFIX}:lock`,
        owner
      );
    },

    async getCooldown(id) {
      const value = await command(
        'GET',
        `${PREFIX}:cooldown:${id}`
      );

      return Number(value ?? 0);
    },

    async setCooldown(id, until) {
      const seconds = Math.max(
        1,
        Math.ceil((until - Date.now()) / 1000)
      );

      await command(
        'SET',
        `${PREFIX}:cooldown:${id}`,
        String(until),
        'EX',
        seconds
      );
    }
  };
}


