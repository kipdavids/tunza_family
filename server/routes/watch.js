/**
 * Watch-time ledger, reporting and screen-time limits.
 *
 * Every playback session writes one `watch_events` row. Reports aggregate in
 * JS so the same code works on SQLite and Turso. Days/weeks/months are
 * computed in Africa/Nairobi (UTC+3, no DST).
 */
const express = require('express');
const crypto = require('crypto');
const { db } = require('../db');

const router = express.Router();

const NAIROBI_OFFSET_MS = 3 * 60 * 60 * 1000;
const PERIODS = ['daily', 'weekly', 'monthly'];

function nairobiNow() {
  return new Date(Date.now() + NAIROBI_OFFSET_MS);
}

/** ISO timestamp (UTC) for the start of the Nairobi day/week/month. */
function nairobiStart(kind) {
  const n = nairobiNow();
  const y = n.getUTCFullYear();
  const m = n.getUTCMonth();
  const d = n.getUTCDate();
  let startMs;
  if (kind === 'week') {
    const sinceMonday = (n.getUTCDay() + 6) % 7;
    startMs = Date.UTC(y, m, d - sinceMonday);
  } else if (kind === 'month') {
    startMs = Date.UTC(y, m, 1);
  } else {
    startMs = Date.UTC(y, m, d);
  }
  return new Date(startMs - NAIROBI_OFFSET_MS).toISOString();
}

function nairobiKey(iso, period) {
  const n = new Date(new Date(iso).getTime() + NAIROBI_OFFSET_MS);
  const y = n.getUTCFullYear();
  const m = String(n.getUTCMonth() + 1).padStart(2, '0');
  const d = String(n.getUTCDate()).padStart(2, '0');
  if (period === 'monthly') return `${y}-${m}`;
  if (period === 'weekly') {
    const sinceMonday = (n.getUTCDay() + 6) % 7;
    const monday = new Date(Date.UTC(y, n.getUTCMonth(), n.getUTCDate() - sinceMonday));
    return monday.toISOString().slice(0, 10);
  }
  return `${y}-${m}-${d}`;
}

/** Ordered bucket keys for a period, ending today. */
function buildBuckets(period, from, to) {
  const keys = [];
  const now = nairobiNow();
  if (period === 'monthly') {
    for (let i = 5; i >= 0; i--) {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
      keys.push(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`);
    }
  } else if (period === 'weekly') {
    for (let i = 7; i >= 0; i--) {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i * 7));
      const sinceMonday = (d.getUTCDay() + 6) % 7;
      const monday = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - sinceMonday));
      const key = monday.toISOString().slice(0, 10);
      if (!keys.includes(key)) keys.push(key);
    }
  } else {
    for (let i = 13; i >= 0; i--) {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i));
      keys.push(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`);
    }
  }
  if (from && to) {
    // Keep only buckets inside an explicit range when provided.
    const filtered = keys.filter(k => k >= String(from).slice(0, k.length) && k <= String(to).slice(0, k.length));
    if (filtered.length) return filtered;
  }
  return keys;
}

function accountId(req) {
  return req.session?.account_id || null;
}

function isParent(req) {
  return req.session?.role === 'parent';
}

function canSeeProfile(req, profileId) {
  if (!req.session) return false;
  if (isParent(req)) return true;
  return req.session.profile_id === profileId;
}

async function profileOwned(accountIdValue, profileId) {
  const r = await db.execute({
    sql: `SELECT id, name, avatar, type, age_band FROM profiles WHERE id = ? AND account_id = ?`,
    args: [profileId, accountIdValue]
  });
  return r.rows[0] || null;
}

// POST /api/watch/events - record a playback session
router.post('/events', async (req, res) => {
  try {
    const account = accountId(req);
    if (!account) return res.status(401).json({ error: 'Sign in to record watch time.' });

    const requestedProfile = req.body?.profile_id;
    const profileId = req.session?.profile_id || requestedProfile;
    if (!profileId) return res.status(400).json({ error: 'profile_id is required.' });
    if (!canSeeProfile(req, profileId)) return res.status(403).json({ error: 'Not your profile.' });
    const profile = await profileOwned(account, profileId);
    if (!profile) return res.status(404).json({ error: 'Profile not found in this household.' });

    const seconds = Math.round(Number(req.body?.seconds) || 0);
    if (seconds < 5) return res.json({ success: true, skipped: true });
    if (seconds > 6 * 60 * 60) return res.status(400).json({ error: 'Watch time is too large.' });

    let tags = [];
    if (Array.isArray(req.body?.category_tags)) tags = req.body.category_tags.map(String).slice(0, 12);

    const id = 'we_' + Date.now() + '_' + crypto.randomBytes(4).toString('hex');
    await db.execute({
      sql: `INSERT INTO watch_events (id, account_id, profile_id, video_id, video_title, category_tags, seconds, started_at, ended_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
      args: [
        id, account, profileId,
        req.body?.video_id ? String(req.body.video_id) : null,
        req.body?.video_title ? String(req.body.video_title).slice(0, 300) : null,
        JSON.stringify(tags),
        seconds,
        req.body?.started_at || null
      ]
    });

    res.status(201).json({ success: true, id, seconds });
  } catch (err) {
    console.error('watch event error:', err);
    res.status(500).json({ error: 'Could not record watch time.' });
  }
});

// GET /api/watch/report?period=daily|weekly|monthly&from=&to=&profile_id=
router.get('/report', async (req, res) => {
  try {
    const account = accountId(req);
    if (!account || !isParent(req)) return res.status(401).json({ error: 'A signed-in parent is required.' });

    const period = PERIODS.includes(String(req.query.period)) ? String(req.query.period) : 'daily';
    const from = req.query.from ? String(req.query.from) : null;
    const to = req.query.to ? String(req.query.to) : null;
    const profileFilter = req.query.profile_id ? String(req.query.profile_id) : null;

    const profilesRes = await db.execute({
      sql: `SELECT id, name, avatar, type, age_band FROM profiles WHERE account_id = ? ORDER BY type DESC, created_at ASC`,
      args: [account]
    });
    const profiles = profilesRes.rows.map(p => ({
      id: p.id, name: p.name, avatar: p.avatar, type: p.type, age_band: p.age_band
    }));

    let since = nairobiStart(period === 'monthly' ? 'month' : period === 'weekly' ? 'week' : 'day');
    // Reports look back further than "today" by default.
    const nowMs = Date.now();
    const lookback = period === 'monthly' ? 190 : period === 'weekly' ? 60 : 15;
    since = new Date(nowMs - lookback * 24 * 60 * 60 * 1000).toISOString();
    const until = to ? new Date(to) : new Date(nowMs);
    const start = from ? new Date(from) : new Date(since);

    const rowsRes = await db.execute({
      sql: `SELECT profile_id, video_id, category_tags, seconds, ended_at
            FROM watch_events
            WHERE account_id = ? AND ended_at >= ? AND ended_at <= ?
            ${profileFilter ? 'AND profile_id = ?' : ''}
            ORDER BY ended_at ASC`,
      args: [account, start.toISOString(), until.toISOString(), ...(profileFilter ? [profileFilter] : [])]
    });

    const buckets = buildBuckets(period, from, to);
    const byProfile = new Map();
    for (const p of profiles) {
      byProfile.set(p.id, {
        ...p,
        total_seconds: 0,
        sessions: 0,
        videos: new Set(),
        categories: {},
        series: Object.fromEntries(buckets.map(k => [k, 0]))
      });
    }

    for (const row of rowsRes.rows) {
      const entry = byProfile.get(row.profile_id);
      if (!entry) continue;
      const secs = Number(row.seconds) || 0;
      entry.total_seconds += secs;
      entry.sessions += 1;
      if (row.video_id) entry.videos.add(row.video_id);
      let tags = [];
      try { tags = JSON.parse(row.category_tags || '[]'); } catch (_) {}
      if (!tags.length) tags = ['uncategorized'];
      for (const tag of tags) {
        const key = String(tag || '').trim().toLowerCase() || 'uncategorized';
        entry.categories[key] = (entry.categories[key] || 0) + secs;
      }
      const key = nairobiKey(row.ended_at, period);
      if (entry.series[key] !== undefined) entry.series[key] += secs;
    }

    const limitsRes = await db.execute({
      sql: `SELECT * FROM screen_time_limits WHERE account_id = ?`,
      args: [account]
    });
    const limitsByProfile = new Map(limitsRes.rows.map(l => [l.profile_id, l]));

    const report = [...byProfile.values()].map(entry => {
      const limits = limitsByProfile.get(entry.id) || {};
      const categoryRanking = Object.entries(entry.categories)
        .map(([tag, seconds]) => ({ tag, seconds }))
        .sort((a, b) => b.seconds - a.seconds)
        .slice(0, 8);
      return {
        profile: { id: entry.id, name: entry.name, avatar: entry.avatar, type: entry.type, age_band: entry.age_band },
        total_seconds: entry.total_seconds,
        total_minutes: Math.round(entry.total_seconds / 60),
        sessions: entry.sessions,
        videos: entry.videos.size,
        category_ranking: categoryRanking,
        series: buckets.map(key => ({ key, seconds: entry.series[key] || 0 })),
        limits: {
          daily_minutes: limits.daily_minutes ?? null,
          weekly_minutes: limits.weekly_minutes ?? null,
          monthly_minutes: limits.monthly_minutes ?? null
        }
      };
    });

    res.json({ period, from: start.toISOString(), to: until.toISOString(), buckets, report });
  } catch (err) {
    console.error('watch report error:', err);
    res.status(500).json({ error: 'Could not build the report.' });
  }
});

// GET /api/watch/limits - every screen-time allowance in the household
router.get('/limits', async (req, res) => {
  try {
    const account = accountId(req);
    if (!account || !isParent(req)) return res.status(401).json({ error: 'A signed-in parent is required.' });
    const profiles = await db.execute({
      sql: `SELECT id, name, avatar, type FROM profiles WHERE account_id = ? ORDER BY type DESC, created_at ASC`,
      args: [account]
    });
    const limits = await db.execute({
      sql: `SELECT * FROM screen_time_limits WHERE account_id = ?`,
      args: [account]
    });
    const byProfile = new Map(limits.rows.map(l => [l.profile_id, l]));
    res.json(profiles.rows.map(p => ({
      profile: p,
      daily_minutes: byProfile.get(p.id)?.daily_minutes ?? null,
      weekly_minutes: byProfile.get(p.id)?.weekly_minutes ?? null,
      monthly_minutes: byProfile.get(p.id)?.monthly_minutes ?? null
    })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/watch/limits/:profileId - set daily/weekly/monthly allowances
router.put('/limits/:profileId', async (req, res) => {
  try {
    const account = accountId(req);
    if (!account || !isParent(req)) return res.status(401).json({ error: 'A signed-in parent is required.' });
    const profile = await profileOwned(account, req.params.profileId);
    if (!profile) return res.status(404).json({ error: 'Profile not found in this household.' });

    const clean = (value) => {
      if (value === null || value === '' || value === undefined) return null;
      const n = Math.round(Number(value));
      if (!Number.isFinite(n) || n < 0 || n > 60 * 24 * 31) return null;
      return n;
    };
    const daily = clean(req.body?.daily_minutes);
    const weekly = clean(req.body?.weekly_minutes);
    const monthly = clean(req.body?.monthly_minutes);

    await db.execute({
      sql: `INSERT INTO screen_time_limits (profile_id, account_id, daily_minutes, weekly_minutes, monthly_minutes, updated_at)
            VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
            ON CONFLICT(profile_id) DO UPDATE SET
              daily_minutes = excluded.daily_minutes,
              weekly_minutes = excluded.weekly_minutes,
              monthly_minutes = excluded.monthly_minutes,
              updated_at = CURRENT_TIMESTAMP`,
      args: [profile.id, account, daily, weekly, monthly]
    });

    res.json({ success: true, profile_id: profile.id, daily_minutes: daily, weekly_minutes: weekly, monthly_minutes: monthly });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/watch/usage/:profileId - used this day/week/month + limits + block
router.get('/usage/:profileId', async (req, res) => {
  try {
    const account = accountId(req);
    if (!account || !canSeeProfile(req, req.params.profileId)) return res.status(401).json({ error: 'Sign in to check screen time.' });
    const profile = await profileOwned(account, req.params.profileId);
    if (!profile) return res.status(404).json({ error: 'Profile not found.' });

    const limitsRes = await db.execute({
      sql: `SELECT daily_minutes, weekly_minutes, monthly_minutes FROM screen_time_limits WHERE profile_id = ?`,
      args: [profile.id]
    });
    const limits = limitsRes.rows[0] || { daily_minutes: null, weekly_minutes: null, monthly_minutes: null };

    const sumSince = async (iso) => {
      const r = await db.execute({
        sql: `SELECT COALESCE(SUM(seconds), 0) AS s FROM watch_events WHERE profile_id = ? AND ended_at >= ?`,
        args: [profile.id, iso]
      });
      return Number(r.rows[0]?.s || 0);
    };

    const today = await sumSince(nairobiStart('day'));
    const week = await sumSince(nairobiStart('week'));
    const month = await sumSince(nairobiStart('month'));

    const exceeded = {
      daily: limits.daily_minutes != null && today >= Number(limits.daily_minutes) * 60,
      weekly: limits.weekly_minutes != null && week >= Number(limits.weekly_minutes) * 60,
      monthly: limits.monthly_minutes != null && month >= Number(limits.monthly_minutes) * 60
    };

    res.json({
      profile: { id: profile.id, name: profile.name, avatar: profile.avatar },
      used_seconds: { today, week, month },
      limits: {
        daily_minutes: limits.daily_minutes ?? null,
        weekly_minutes: limits.weekly_minutes ?? null,
        monthly_minutes: limits.monthly_minutes ?? null
      },
      exceeded,
      blocked: exceeded.daily || exceeded.weekly || exceeded.monthly
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
