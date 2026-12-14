/**
 * Small in-memory rate limiter for credential and payment endpoints.
 *
 * This is intentionally dependency-free. On a single long-lived server it is
 * exact; on serverless platforms each instance keeps its own window, so it is
 * a brake, not a wall. The per-account PIN lockout in the profiles route is the
 * second layer.
 */

function clientKey(req) {
  const forwarded = String(req.headers?.['x-forwarded-for'] || '').split(',')[0].trim();
  return forwarded || req.ip || req.socket?.remoteAddress || 'unknown';
}

function rateLimit({ windowMs = 15 * 60 * 1000, max = 40, message = 'Too many attempts. Please try again later.' } = {}) {
  const hits = new Map();

  return function limiter(req, res, next) {
    const now = Date.now();
    const key = clientKey(req);
    let entry = hits.get(key);
    if (!entry || now - entry.startedAt >= windowMs) {
      entry = { startedAt: now, count: 0 };
      hits.set(key, entry);
    }
    entry.count += 1;

    // Keep the map bounded on a long-running process.
    if (hits.size > 5000) {
      for (const [k, v] of hits) if (now - v.startedAt >= windowMs) hits.delete(k);
    }

    if (entry.count > max) {
      const retryAfter = Math.max(1, Math.ceil((windowMs - (now - entry.startedAt)) / 1000));
      res.setHeader('Retry-After', String(retryAfter));
      return res.status(429).json({ error: message });
    }
    next();
  };
}

module.exports = { rateLimit };
