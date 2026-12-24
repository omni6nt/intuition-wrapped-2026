import { createHmac } from 'node:crypto';
import { isIP } from 'node:net';
import { makeHostedSocialHistory } from './hosted-social-history.mjs';
import { makeHostedQuota } from './hosted-quota.mjs';

const social = makeHostedSocialHistory();

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  const send = (status, body) => {
    res.statusCode = status;
    res.end(JSON.stringify(body));
  };

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return send(405, { status: 'invalid_method' });
  }

  const host = req.headers.host;
  const origin = req.headers.origin;

  if (!host || origin !== `https://${host}`) {
    return send(403, { status: 'invalid_origin' });
  }

  const contentType = String(
    req.headers['content-type'] ?? ''
  ).split(';')[0].trim().toLowerCase();

  if (contentType !== 'application/json') {
    return send(415, { status: 'invalid_request' });
  }

  const contentLength = Number(
    req.headers['content-length'] ?? 0
  );

  if (contentLength > 256) {
    return send(413, { status: 'invalid_request' });
  }

  let body;

  try {
    body = req.body;

    if (body === undefined) {
      const chunks = [];
      let size = 0;

      for await (const chunk of req) {
        const bytes = Buffer.from(chunk);
        size += bytes.length;

        if (size > 256) {
          return send(413, { status: 'invalid_request' });
        }

        chunks.push(bytes);
      }

      body = Buffer.concat(chunks).toString('utf8');
    }

    if (Buffer.isBuffer(body)) {
      body = body.toString('utf8');
    }

    if (typeof body === 'string') {
      if (Buffer.byteLength(body) > 256) {
        return send(413, { status: 'invalid_request' });
      }

      body = JSON.parse(body);
    }

    if (
      !body ||
      typeof body !== 'object' ||
      Array.isArray(body) ||
      Object.keys(body).length !== 1 ||
      typeof body.handle !== 'string' ||
      !/^[a-z0-9_]{1,15}$/.test(body.handle)
    ) {
      return send(400, { status: 'invalid_request' });
    }

  } catch {
    return send(400, { status: 'invalid_request' });
  }

  if (!social.enabled) {
    return send(200, {
      status: 'unavailable',
      reason: 'disabled'
    });
  }

  try {
    const secret = process.env.SOCIAL_RATE_LIMIT_SECRET;

    if (!secret || secret.length < 32) {
      return send(503, {
        status: 'unavailable',
        reason: 'security_configuration_missing'
      });
    }

    const ip = String(
      req.headers['x-vercel-forwarded-for'] ?? ''
    ).trim();

    if (!isIP(ip)) {
      return send(403, {
        status: 'unavailable',
        reason: 'visitor_unverified'
      });
    }

    const visitor = createHmac('sha256', secret)
      .update(ip)
      .digest('hex');

    const quota = makeHostedQuota();

    if (!(await quota.allowRequest(visitor))) {
      res.setHeader('Retry-After', '3600');

      return send(429, {
        status: 'unavailable',
        reason: 'rate_limited'
      });
    }

    const result = await social.lookup(body.handle);

    return send(200, result);

  } catch {
    return send(503, {
      status: 'unavailable',
      reason: 'quota_store_unavailable'
    });
  }
}