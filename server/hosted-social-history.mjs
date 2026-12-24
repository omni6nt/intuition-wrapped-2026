import { randomUUID } from 'node:crypto';
import { edition } from '../app/app/edition.mjs';

import {
  combinedDates,
  normalizeRelevantPosts,
  normalizeX,
  relevanceVersion,
  summarizeSocialPosts
} from '../app/app/social.mjs';

import {
  configuredProviders,
  providerClients,
  ProviderError,
  providerNames
} from './social-providers.mjs';

import { makeHostedQuota } from './hosted-quota.mjs';

const SOCIAL_VERSION = 'social-5';
const TARGET_POSTS = 20;
const TWEX_EXPIRY = Date.parse(
  '2026-12-29T16:20:26+01:00'
);

export function makeHostedSocialHistory({
  env = process.env,
  fetcher = fetch,
  now = Date.now,
  quota
} = {}) {

  const enabled = configuredProviders(env)
    .filter(id => ['twex', 'apify'].includes(id));

  if (!enabled.length) {
    return {
      enabled: false,
      lookup: async () => ({
        status: 'unavailable',
        reason: 'disabled'
      })
    };
  }

  async function lookup(handle) {
    if (!handle || normalizeX(handle) !== handle) {
      return { status: 'invalid' };
    }

    const key = [
      edition.id,
      edition.cutoff,
      relevanceVersion,
      SOCIAL_VERSION,
      handle
    ].join(':');

    const owner = randomUUID();

    let store;
    let locked = false;

    try {
      store = quota ?? makeHostedQuota({
        env,
        fetcher
      });

      const cached = await store.getCache(key);

      if (cached) return cached;

      locked = await store.acquireLock(owner);

      if (!locked) {
        return {
          status: 'unavailable',
          reason: 'busy'
        };
      }

      const secondCheck = await store.getCache(key);

      if (secondCheck) return secondCheck;

      const client = providerClients({
        env,
        fetcher,
        now,
        pace: async (id, operation) => {
          if (id === 'twex' && now() >= TWEX_EXPIRY) {
            throw new ProviderError(
              'free_allowance_expired'
            );
          }

          return store.acquireProviderSlot(
            id,
            operation
          );
        }
      });

      const signal = AbortSignal.timeout(45000);
      const deadline = now() + 45000;

      const records = [];
      const providers = new Set();

      let successfulQueries = 0;
      let lastReason = 'provider_unavailable';

      for (const id of enabled) {
        if (signal.aborted) break;

        if (id === 'twex' && now() >= TWEX_EXPIRY) {
          lastReason = 'free_allowance_expired';
          continue;
        }

        if ((await store.getCooldown(id)) > now()) {
          lastReason = 'rate_limited';
          continue;
        }

        const existing = normalizeRelevantPosts(
          records,
          {
            start: edition.start,
            cutoff: edition.cutoff
          }
        );

        const existingActive = existing.filter(
          post => post.kind !== 'repost'
        );

        if (existingActive.length >= TARGET_POSTS) {
          break;
        }

        const remainingTime = deadline - now();

        if (id === 'apify' && remainingTime < 15000) {
          continue;
        }

        try {
          const providerSignal = id === "twex" && enabled.includes("apify") ? AbortSignal.any([signal, AbortSignal.timeout(25000)]) : signal;
          const rows = await client.pages(
            id,
            handle,
            edition.start,
            edition.cutoff,
            async (...args) => {
              providerSignal.throwIfAborted();

              await store.reserve(...args);

              providerSignal.throwIfAborted();
            },
            providerSignal
          );

          successfulQueries++;

          records.push(...rows);

          const relevant = normalizeRelevantPosts(
            rows,
            {
              start: edition.start,
              cutoff: edition.cutoff
            }
          );

          if (relevant.length) {
            providers.add(providerNames[id]);
          }

        } catch (error) {
          console.error("SOCIAL_PROVIDER_FAILURE", JSON.stringify({provider:id,name:error?.name,code:error?.code,cause:error?.cause?.code,elapsedMs:45000-(deadline-now())}));
          lastReason = error instanceof ProviderError
            ? error.code
            : 'provider_unavailable';

          if (lastReason === 'rate_limited') {
            await store.setCooldown(
              id,
              Math.max(
                now() + 60000,
                Number.isFinite(error.retryAt)
                  ? error.retryAt
                  : 0
              )
            );
          }

          if (
            lastReason === 'quota_store_unavailable'
          ) {
            throw error;
          }

          continue;
        }
      }

      const posts = normalizeRelevantPosts(
        records,
        {
          start: edition.start,
          cutoff: edition.cutoff
        }
      );

      if (!posts.length) {
        if (successfulQueries > 0) {
          const result = {
            status: 'empty_in_scope',
            reason: 'no_observed_posts'
          };

          await store.setCache(key, result);

          return result;
        }

        return {
          status: 'unavailable',
          reason: lastReason
        };
      }

      const metrics = summarizeSocialPosts(posts, handle);

      const active = posts.filter(
        post => post.kind !== 'repost'
      );

      const result = {
        status: 'observed',
        coverage: 'partial',

        provider: [...providers].join(' + '),
        providers: [...providers],

        handle,
        cutoff: edition.cutoff,

        totalPosts: metrics.totalPosts,
        authoredPosts: metrics.authoredPosts,

        activity: combinedDates(
          active.map(
            post => post.timestamp.slice(0, 10)
          )
        ),

        counts: metrics.counts,
        engagement: metrics.engagement,
        expressions: metrics.expressions,
        connections: metrics.connections,
        standout: metrics.standout
      };

      await store.setCache(key, result);

      return result;

    } catch {
      return {
        status: 'unavailable',
        reason: 'quota_store_unavailable'
      };

    } finally {
      if (locked && store) {
        try {
          await store.releaseLock(owner);
        } catch {
          // The lock expires automatically.
        }
      }
    }
  }

  return {
    enabled: true,
    lookup
  };
}