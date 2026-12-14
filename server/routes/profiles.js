const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { db } = require('../db');
const { createSession } = require('../lib/session');
const pinAttemptWindow = new Map();

// Account context comes from the session middleware, an explicit header/query,
// or nothing. It is NEVER a hard-coded household: a stranger must not see
// another family's profiles.
function accountIdFrom(req) {
  return req.session?.account_id || null;
}

async function accountIdFromHouseholdCode(code) {
  if (!code) return null;
  const res = await db.execute({
    sql: 'SELECT id FROM accounts WHERE UPPER(household_code) = UPPER(?)',
    args: [String(code).trim()]
  });
  return res.rows[0]?.id || null;
}

// GET /api/profiles - list household profiles (for profile-picker screen)
router.get('/', async (req, res) => {
  try {
    const accountId = accountIdFrom(req);
    if (!accountId) return res.status(401).json({ error: 'Sign in to view family profiles.' });

    // Check account subscription status
    const subRes = await db.execute({
      sql: `SELECT plan_id, status, trial_ends_at, current_period_ends_at FROM subscriptions WHERE account_id = ?`,
      args: [accountId]
    });

    let isPremium = false;
    if (subRes.rows.length > 0) {
      const sub = subRes.rows[0];
      const now = new Date();
      if (sub.status === 'active' || (sub.status === 'cancelling' && sub.current_period_ends_at && new Date(sub.current_period_ends_at) > now)) {
        isPremium = true;
      } else if (sub.status === 'trialing' && sub.trial_ends_at && new Date(sub.trial_ends_at) > now) {
        isPremium = true;
      }
    }

    let sql = `
      SELECT id, account_id, name, avatar, type, COALESCE(role, CASE WHEN type = 'adult' THEN 'secondary_guardian' ELSE 'child' END) as role,
             COALESCE(status, 'active') as status, age_band, personal_playlist_id, preferences, COALESCE(notes, '') as notes,
             CASE WHEN pin_hash IS NOT NULL AND pin_hash != '' AND (type != 'adult' OR COALESCE(pin_rev, '') != '') THEN 1 ELSE 0 END as has_pin,
             COALESCE(pin_rev, '') as pin_rev,
             username,
             CASE WHEN password_hash IS NOT NULL AND password_hash != '' THEN 1 ELSE 0 END as has_password,
             COALESCE(password_rev, '') as password_rev,
             created_at
      FROM profiles
      WHERE account_id = ?
      ORDER BY type DESC, created_at ASC
    `;

    let result = await db.execute({ sql, args: [accountId] });

    const profiles = [];
    let childCount = 0;

    for (const prof of result.rows) {
      let currentStatus = prof.status || 'active';

      // Enforce zero-loss dormancy policy: if on Free plan and more than 1 child profile, mark subsequent children dormant_locked
      if (!isPremium && prof.type === 'child') {
        childCount++;
        if (childCount > 1) {
          currentStatus = 'dormant_locked';
        }
      }

      let preferences = {};
      try { preferences = typeof prof.preferences === 'string' ? JSON.parse(prof.preferences || '{}') : (prof.preferences || {}); } catch (_) {}
      profiles.push({
        ...prof,
        preferences,
        status: currentStatus,
        is_dormant: currentStatus === 'dormant_locked',
        pools: []
      });
    }

    res.json(profiles);
  } catch (err) {
    console.error('Error fetching profiles:', err);
    res.status(500).json({ error: err.message });
  }
});

/**
 * A kid device that proves the parent PIN gets a short-lived parent session for
 * this tab. Without it, the router guard would still see a kid session and send
 * the parent straight back to the kid feed. The long-lived kid session is left
 * untouched, so handing the device back to the child drops into the kid feed.
 */
async function parentElevation(req, profile) {
  if (req.session?.role !== 'kid') return {};
  try {
    const elevated = await createSession({
      account_id: profile.account_id,
      profile_id: profile.id,
      role: 'parent',
      device_label: 'parent-elevation',
      days: 0.5
    });
    return { elevated_token: elevated.token, elevated_expires_at: elevated.expires_at };
  } catch (_) {
    return {};
  }
}

// POST /api/profiles/verify-pin - profile PIN verification (adult or kid)
// A parent switch always checks the primary parent profile server-side. This
// avoids relying on whichever adult profile happens to appear first in UI state.
router.post('/verify-parent-pin', async (req, res) => {
  try {
    const accountId = req.session?.account_id;
    const pin = String(req.body?.pin || '');
    if (!accountId) return res.status(401).json({ error: 'Sign in to switch to parent mode.' });
    if (!/^\d{4,8}$/.test(pin)) return res.status(400).json({ error: 'Enter your Parent PIN (4–8 digits).' });

    const result = await db.execute({
      sql: `SELECT id, account_id, name, avatar, type, pin_hash, COALESCE(pin_rev, '') AS pin_rev, role
            FROM profiles WHERE account_id = ? AND type = 'adult'
            ORDER BY CASE WHEN role = 'primary_owner' THEN 0 ELSE 1 END, created_at ASC LIMIT 1`,
      args: [accountId]
    });
    const profile = result.rows[0];
    if (!profile || !profile.pin_hash || !profile.pin_rev) {
      return res.status(409).json({ error: 'Parent PIN is not set. Set one in Parent Settings first.' });
    }

    const attemptKey = `${accountId}:${profile.id}`;
    const now = Date.now();
    let attempts = pinAttemptWindow.get(attemptKey);
    if (!attempts || now - attempts.startedAt >= 15 * 60 * 1000) {
      attempts = { startedAt: now, failures: 0 };
      pinAttemptWindow.set(attemptKey, attempts);
    }
    if (attempts.failures >= 5) {
      return res.status(429).json({ error: 'Too many PIN attempts. Try again in 15 minutes.' });
    }

    if (!(await bcrypt.compare(pin, profile.pin_hash))) {
      attempts.failures += 1;
      return res.status(401).json({ error: 'Incorrect Parent PIN. Please try again.' });
    }

    pinAttemptWindow.delete(attemptKey);
    const elevation = await parentElevation(req, profile);
    res.json({
      success: true,
      ...elevation,
      profile: { id: profile.id, account_id: profile.account_id, name: profile.name, avatar: profile.avatar, type: profile.type, role: profile.role }
    });
  } catch (err) {
    console.error('Error verifying parent PIN:', err);
    res.status(500).json({ error: 'Could not verify the Parent PIN.' });
  }
});

router.post('/verify-pin', async (req, res) => {
  try {
    const { profile_id, pin } = req.body;
    if (!profile_id || !pin) {
      return res.status(400).json({ error: 'Profile ID and PIN are required' });
    }

    const result = await db.execute({
      sql: `SELECT id, account_id, name, avatar, type, pin_hash, COALESCE(pin_rev, '') AS pin_rev FROM profiles WHERE id = ?`,
      args: [profile_id]
    });

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Profile not found' });
    }

    const profile = result.rows[0];
    // A child session may verify an adult profile in its own household to
    // switch back to parent mode. It still cannot verify another child.
    if (req.session?.role === 'kid' && req.session.profile_id !== profile.id && profile.type !== 'adult') {
      return res.status(403).json({ error: 'A child device can only open its signed-in profile.' });
    }
    if (!req.session?.account_id || req.session.account_id !== profile.account_id) {
      return res.status(401).json({ error: 'Sign in to verify a family profile.' });
    }
    if (profile.type === 'adult' && (!profile.pin_hash || !profile.pin_rev)) {
      return res.status(409).json({ error: 'Parent PIN is not set. Set one in Parent Settings first.' });
    }
    if (!profile.pin_hash) {
      return res.json({ success: true, message: 'No PIN set for this profile' });
    }

    const attemptKey = `${profile.account_id}:${profile.id}`;
    const now = Date.now();
    let attempts = pinAttemptWindow.get(attemptKey);
    if (!attempts || now - attempts.startedAt >= 15 * 60 * 1000) {
      attempts = { startedAt: now, failures: 0 };
      pinAttemptWindow.set(attemptKey, attempts);
    }
    if (attempts.failures >= 5) {
      return res.status(429).json({ error: 'Too many PIN attempts. Try again in 15 minutes.' });
    }

    const isMatch = await bcrypt.compare(String(pin), profile.pin_hash);
    if (!isMatch) {
      attempts.failures += 1;
      return res.status(401).json({ error: 'Invalid PIN. Access denied.' });
    }
    pinAttemptWindow.delete(attemptKey);

    // Adult PINs unlock parent mode from a kid device.
    const elevation = profile.type === 'adult' ? await parentElevation(req, profile) : {};
    res.json({
      success: true,
      ...elevation,
      message: 'PIN verified successfully',
      profile: {
        id: profile.id,
        name: profile.name,
        avatar: profile.avatar,
        type: profile.type
      }
    });
  } catch (err) {
    console.error('Error verifying PIN:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/profiles - create or update profile
router.post('/', async (req, res) => {
  try {
    if (!req.session?.account_id || req.session.role === 'kid') {
      return res.status(401).json({ error: 'A parent account is required to manage profiles.' });
    }
    const { id, account_id, name, avatar = '🧒', type = 'child', role, age_band = null, pin = null, password = null, username = null, preferences = {}, notes = '', assigned_pool_ids = [] } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Profile name is required' });
    }

    const targetAccountId = req.session.account_id;
    if (!targetAccountId) return res.status(400).json({ error: 'Account context is required to create a profile' });
    const computedRole = role || (type === 'adult' ? 'secondary_guardian' : 'child');

    // Guarantee the account exists in accounts table before inserting profile
    await db.execute({
      sql: `INSERT OR IGNORE INTO accounts (id, name, household_name) VALUES (?, ?, ?)`,
      args: [targetAccountId, `${name}'s Household`, 'Tunza Family']
    });

    let pinHash = null;
    let pinRev = null;
    if (pin) {
      pinHash = await bcrypt.hash(String(pin), 10);
      pinRev = Date.now().toString(36) + crypto.randomBytes(4).toString('hex');
    }
    const normUsername = username ? String(username).trim().toLowerCase() : null;
    let passwordHash = null;
    let passwordRev = null;
    if (password) {
      passwordHash = await bcrypt.hash(String(password), 10);
      passwordRev = Date.now().toString(36) + crypto.randomBytes(4).toString('hex');
    }
    if (normUsername) {
      const existingU = await db.execute({ sql: `SELECT id FROM profiles WHERE account_id = ? AND LOWER(username) = ? AND id != ?`, args: [targetAccountId, normUsername, id || ''] });
      if (existingU.rows.length > 0) return res.status(409).json({ error: 'That username is already taken. Choose another.' });
    }

    const profileId = id || 'prof_' + Date.now() + '_' + crypto.randomBytes(3).toString('hex');

    // Check if profile already exists in database
    let profileExists = false;
    if (id) {
      const checkRes = await db.execute({
        sql: `SELECT id FROM profiles WHERE id = ? AND account_id = ?`,
        args: [id, targetAccountId]
      });
      profileExists = checkRes.rows.length > 0;
    }

    const prefStr = typeof preferences === 'string' ? preferences : JSON.stringify(preferences);

    if (profileExists) {
      // Update existing
      let updateSql = `UPDATE profiles SET name = ?, avatar = ?, type = ?, role = ?, age_band = ?, preferences = ?, notes = ?`;
      const updateArgs = [name, avatar, type, computedRole, age_band, prefStr, notes || ''];
      if (pinHash) { updateSql += `, pin_hash = ?, pin_rev = ?`; updateArgs.push(pinHash, pinRev); }
      if (normUsername !== null) { updateSql += `, username = ?`; updateArgs.push(normUsername); }
      if (passwordHash) { updateSql += `, password_hash = ?, password_rev = ?`; updateArgs.push(passwordHash, passwordRev); }
      updateSql += ` WHERE id = ? AND account_id = ?`;
      updateArgs.push(profileId, targetAccountId);
      await db.execute({ sql: updateSql, args: updateArgs });
    } else {
      // Insert new or restore
      await db.execute({
        sql: `INSERT OR REPLACE INTO profiles (id, account_id, name, avatar, type, role, status, age_band, pin_hash, pin_rev, username, password_hash, password_rev, preferences, notes) VALUES (?, ?, ?, ?, ?, ?, 'active', ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [profileId, targetAccountId, name, avatar, type, computedRole, age_band, pinHash, pinRev || '', normUsername, passwordHash, passwordRev || '', prefStr, notes || '']
      });
    }

    res.status(201).json({
      message: 'Profile saved successfully',
      profile: { id: profileId, name, avatar, type, role: computedRole, age_band }
    });
  } catch (err) {
    console.error('Error saving profile:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/profiles/:id/quick-approve - parent approves content on kid device without leaving kid mode
router.post('/:id/quick-approve', async (req, res) => {
  try {
    if (!req.session?.account_id || req.session.role === 'kid') {
      return res.status(401).json({ error: 'A signed-in parent is required.' });
    }
    const { id } = req.params;
    const { pin, video_url } = req.body;

    // Verify parent PIN first
    const adultRes = await db.execute({
      sql: `SELECT id, pin_hash, COALESCE(pin_rev, '') AS pin_rev FROM profiles WHERE account_id = ? AND type = 'adult' ORDER BY CASE WHEN role = 'primary_owner' THEN 0 ELSE 1 END LIMIT 1`,
      args: [req.session.account_id]
    });
    if (adultRes.rows.length === 0) {
      return res.status(400).json({ error: 'No adult profile found.' });
    }
    const adult = adultRes.rows[0];
    if (!adult.pin_rev) return res.status(409).json({ error: 'Set a Parent PIN in Settings before approving content from a child device.' });
    const match = await bcrypt.compare(String(pin || ''), adult.pin_hash || '');
    if (!match) {
      return res.status(401).json({ error: 'Incorrect Parent PIN.' });
    }

    // Get child profile
    const childRes = await db.execute({
      sql: `SELECT * FROM profiles WHERE id = ? AND account_id = ? AND type = 'child'`,
      args: [id, req.session.account_id]
    });
    if (childRes.rows.length === 0) {
      return res.status(404).json({ error: 'Child profile not found.' });
    }
    const child = childRes.rows[0];
    let childPreferences = {};
    try { childPreferences = typeof child.preferences === 'string' ? JSON.parse(child.preferences || '{}') : (child.preferences || {}); } catch (_) {}
    const childTags = Array.isArray(childPreferences.tags) ? childPreferences.tags : [];

    // If custom video URL provided, parse and add it
    if (video_url && video_url.trim()) {
      const trimmed = video_url.trim();
      const ytMatch = trimmed.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/i);
      const videoId = 'vid_' + Date.now();
      const ytId = ytMatch ? ytMatch[1] : 'custom_' + Date.now();
      const thumb = ytMatch ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : '';
      const platform = ytMatch ? 'youtube' : 'generic';

      await db.execute({
        sql: `INSERT OR REPLACE INTO videos (
          id, account_id, source_url, platform, platform_video_id, title,
          thumbnail, duration, author, category_tags, age_band_min, age_band_max, added_by_profile_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          videoId, child.account_id, trimmed, platform, ytId,
          'Parent Approved Video', thumb, 'Curated', 'Approved by Parent',
          JSON.stringify([...new Set([...childTags, 'parent-approved', 'family'])]), child.age_band, child.age_band, adult.id
        ]
      });

    }

    res.json({
      success: true,
      message: 'Parent approval granted! Library refreshed.',
      profile_id: id
    });
  } catch (err) {
    console.error('Error in quick-approve:', err);
    res.status(500).json({ error: err.message });
  }
});


// GET /api/profiles/kids - kid-safe profile list for one household.
// Used on the entry screen: either the device already has a session/account
// context, or the kid typed the household code. Only child profiles and only
// non-sensitive fields are returned.
router.get('/kids', async (req, res) => {
  try {
    let accountId = req.session?.account_id || null;
    if (!accountId) accountId = await accountIdFromHouseholdCode(req.query.household_code);
    if (!accountId) return res.json([]);
    const onlyChild = req.session?.role === 'kid' ? req.session.profile_id : null;
    const rows = await db.execute({
      sql: `SELECT id, account_id, name, avatar, age_band, username,
                   CASE WHEN password_hash IS NOT NULL AND password_hash != '' THEN 1 ELSE 0 END as has_password
            FROM profiles
            WHERE account_id = ? AND type = 'child' AND COALESCE(status, 'active') != 'dormant_locked'
              AND (? IS NULL OR id = ?)
            ORDER BY created_at ASC`,
      args: [accountId, onlyChild, onlyChild]
    });
    res.json(rows.rows);
  } catch (err) {
    console.error('kid profile lookup error:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/profiles/kid-login - kid signs in with username + password
router.post('/kid-login', async (req, res) => {
  try {
    const { username, password, household_code } = req.body;
    let accountId = req.session?.account_id || null;
    if (!accountId && household_code) accountId = await accountIdFromHouseholdCode(household_code);
    if (!accountId) return res.status(400).json({ error: 'Household code is required the first time you sign in on this device.' });
    if (!username || !password) return res.status(400).json({ error: 'Username and password are required' });
    const uname = String(username).trim().toLowerCase();
    const result = await db.execute({
      sql: `SELECT id, account_id, name, avatar, type, role, status, age_band, password_hash, COALESCE(password_rev,'') as password_rev
            FROM profiles WHERE account_id = ? AND LOWER(username) = ? AND type = 'child'`,
      args: [accountId, uname]
    });
    if (result.rows.length === 0) return res.status(401).json({ error: 'Wrong username or password.' });
    const profile = result.rows[0];
    if (req.session?.role === 'kid' && req.session.profile_id !== profile.id) {
      return res.status(403).json({ error: 'A child device can only open its signed-in profile.' });
    }
    if (!profile.password_hash) return res.status(401).json({ error: 'No password set for this profile. Ask your parent.' });
    const ok = await bcrypt.compare(String(password), profile.password_hash);
    if (!ok) return res.status(401).json({ error: 'Wrong username or password.' });

    // Long-lived kid session: a kid device should not need a password every
    // time the PWA is reopened. A parent can revoke it by changing the kid's
    // password (password_rev) or deleting the profile.
    const session = await createSession({
      account_id: accountId,
      profile_id: profile.id,
      role: 'kid',
      device_label: req.headers['user-agent']
    });

    res.json({
      success: true,
      session_token: session.token,
      session_expires_at: session.expires_at,
      profile: { id: profile.id, account_id: profile.account_id, name: profile.name, avatar: profile.avatar, type: profile.type, age_band: profile.age_band, password_rev: profile.password_rev }
    });
  } catch (err) {
    console.error('kid-login error:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/profiles/:id/ask-parent - kid requests parent help to log in
router.post('/:id/ask-parent', async (req, res) => {
  try {
    const { id } = req.params;
    let accountId = req.session?.account_id || null;
    if (!accountId && req.body.household_code) accountId = await accountIdFromHouseholdCode(req.body.household_code);
    if (!accountId) return res.status(400).json({ error: 'Household code is required.' });
    const prof = await db.execute({ sql: `SELECT id, account_id, name FROM profiles WHERE id = ? AND account_id = ?`, args: [id, accountId] });
    if (prof.rows.length === 0) return res.status(404).json({ error: 'Profile not found' });
    if (req.session?.role === 'kid' && req.session.profile_id !== id) return res.status(403).json({ error: 'A child device can only request help for its own profile.' });
    const requestType = ['login', 'access_link'].includes(String(req.body?.request_type)) ? String(req.body.request_type) : 'login';
    // reuse recent pending request if any
    const existing = await db.execute({ sql: `SELECT id, status, created_at, COALESCE(request_type,'login') AS request_type FROM kid_login_requests WHERE profile_id = ? AND status = 'pending' AND COALESCE(request_type,'login') = ? ORDER BY created_at DESC LIMIT 1`, args: [id, requestType] });
    if (existing.rows.length > 0) {
      return res.json({ success: true, request: existing.rows[0], profile_name: prof.rows[0].name });
    }
    const reqId = 'klr_' + crypto.randomBytes(24).toString('hex');
    await db.execute({ sql: `INSERT INTO kid_login_requests (id, account_id, profile_id, status, request_type) VALUES (?, ?, ?, 'pending', ?)`, args: [reqId, accountId, id, requestType] });
    res.json({ success: true, request: { id: reqId, status: 'pending', request_type: requestType }, profile_name: prof.rows[0].name });
  } catch (err) {
    console.error('ask-parent error:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/profiles/login-requests?account_id=...
router.get('/login-requests/list', async (req, res) => {
  try {
    const accountId = req.session?.role === 'parent' ? req.session.account_id : null;
    if (!accountId) return res.status(401).json({ error: 'A signed-in parent is required.' });
    const r = await db.execute({
      sql: `SELECT r.id, r.profile_id, r.status, r.created_at, COALESCE(r.request_type,'login') AS request_type, p.name as profile_name, p.avatar, p.username, p.age_band
            FROM kid_login_requests r JOIN profiles p ON p.id = r.profile_id
            WHERE r.account_id = ? AND r.status = 'pending' ORDER BY r.created_at DESC`,
      args: [accountId]
    });
    res.json(r.rows);
  } catch (err) {
    console.error('login-requests list error:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/profiles/login-requests/:id - poll status
router.get('/login-requests/:id', async (req, res) => {
  try {
    const r = await db.execute({ sql: `SELECT id, profile_id, status, created_at, resolved_at FROM kid_login_requests WHERE id = ?`, args: [req.params.id] });
    if (r.rows.length === 0) return res.status(404).json({ error: 'Request not found' });
    const reqRow = r.rows[0];
    let profile = null;
    if (reqRow.status === 'approved') {
      const p = await db.execute({ sql: `SELECT id, account_id, name, avatar, type, age_band FROM profiles WHERE id = ?`, args: [reqRow.profile_id] });
      profile = p.rows[0] || null;
    }
    res.json({ request: reqRow, profile });
  } catch (err) {
    console.error('login-request get error:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/profiles/login-requests/:id/approve - parent approves with PIN
router.post('/login-requests/:id/approve', async (req, res) => {
  try {
    if (req.session?.role !== 'parent') return res.status(401).json({ error: 'A signed-in parent is required.' });
    const rr = await db.execute({ sql: `SELECT id, account_id, profile_id, status FROM kid_login_requests WHERE id = ? AND account_id = ?`, args: [req.params.id, req.session.account_id] });
    if (rr.rows.length === 0) return res.status(404).json({ error: 'Request not found' });
    const owner = await db.execute({ sql: `SELECT id FROM profiles WHERE account_id = ? AND type = 'adult' AND role = 'primary_owner' LIMIT 1`, args: [req.session.account_id] });
    const resolvedBy = req.session.profile_id || owner.rows[0]?.id || null;
    await db.execute({ sql: `UPDATE kid_login_requests SET status='approved', resolved_at=CURRENT_TIMESTAMP, resolved_by_profile_id=? WHERE id=? AND account_id=?`, args: [resolvedBy, req.params.id, req.session.account_id] });
    const p = await db.execute({ sql: `SELECT id, account_id, name, avatar, type, age_band FROM profiles WHERE id = ? AND account_id = ? AND type = 'child'`, args: [rr.rows[0].profile_id, req.session.account_id] });
    res.json({ success: true, profile: p.rows[0] || null });
  } catch (err) {
    console.error('login-request approve error:', err);
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/profiles/:id
router.delete('/:id', async (req, res) => {
  try {
    if (!req.session?.account_id || req.session.role === 'kid') return res.status(401).json({ error: 'A signed-in parent is required.' });
    const { id } = req.params;
    if (id === 'prof_david' || id === 'prof_guardian_default') {
      return res.status(400).json({ error: 'Cannot delete primary master adult profile' });
    }

    // Check if profile is primary owner
    const profRes = await db.execute({
      sql: `SELECT role FROM profiles WHERE id = ? AND account_id = ?`,
      args: [id, req.session.account_id]
    });
    if (profRes.rows.length === 0) return res.status(404).json({ error: 'Profile not found.' });
    if (profRes.rows.length > 0 && profRes.rows[0].role === 'primary_owner') {
      return res.status(400).json({ error: 'Cannot delete the primary household owner profile.' });
    }

    await db.execute({ sql: `DELETE FROM profile_pools WHERE profile_id = ?`, args: [id] });
    await db.execute({ sql: `DELETE FROM profiles WHERE id = ? AND account_id = ?`, args: [id, req.session.account_id] });

    res.json({ message: 'Profile deleted successfully' });
  } catch (err) {
    console.error('Error deleting profile:', err);
    res.status(500).json({ error: err.message });
  }
});

// ── Kid access links ─────────────────────────────────────────────────────────
// A parent generates a link; the kid opens it once on their device and gets a
// long-lived kid session. No username or password needed.
const ACCESS_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateAccessCode() {
  let out = '';
  for (let i = 0; i < 8; i++) out += ACCESS_ALPHABET[crypto.randomInt(ACCESS_ALPHABET.length)];
  return out.slice(0, 4) + '-' + out.slice(4);
}

function normalizeAccessCode(code) {
  return String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function hashAccessCode(code) {
  return crypto.createHash('sha256').update(normalizeAccessCode(code)).digest('hex');
}

// POST /api/profiles/kid-access - redeem an access code on a kid device
router.post('/kid-access', async (req, res) => {
  try {
    const code = req.body?.code;
    if (!normalizeAccessCode(code)) return res.status(400).json({ error: 'Enter the code from your parent.' });

    const row = await db.execute({
      sql: `SELECT l.*, p.name, p.avatar, p.type, p.age_band, COALESCE(p.status,'active') AS profile_status, COALESCE(p.password_rev,'') AS password_rev
            FROM kid_access_links l JOIN profiles p ON p.id = l.profile_id
            WHERE l.code_hash = ? AND l.revoked_at IS NULL`,
      args: [hashAccessCode(code)]
    });
    const link = row.rows[0];
    if (!link) return res.status(404).json({ error: 'This link is not valid. Ask your parent for a new one.' });
    if (link.expires_at && new Date(link.expires_at) < new Date()) {
      return res.status(410).json({ error: 'This link expired. Ask your parent for a new one.' });
    }
    if (link.type !== 'child') return res.status(400).json({ error: 'This link is not for a kid profile.' });
    if (link.profile_status === 'dormant_locked') {
      return res.status(403).json({ error: 'This profile is paused. Ask your parent.' });
    }

    const session = await createSession({
      account_id: link.account_id,
      profile_id: link.profile_id,
      role: 'kid',
      device_label: req.body?.device_label || req.headers['user-agent']
    });

    await db.execute({
      sql: `UPDATE kid_access_links SET use_count = use_count + 1, last_used_at = CURRENT_TIMESTAMP WHERE id = ?`,
      args: [link.id]
    });

    res.json({
      success: true,
      session_token: session.token,
      session_expires_at: session.expires_at,
      profile: {
        id: link.profile_id,
        account_id: link.account_id,
        name: link.name,
        avatar: link.avatar,
        type: 'child',
        age_band: link.age_band,
        password_rev: link.password_rev
      }
    });
  } catch (err) {
    console.error('kid-access error:', err);
    res.status(500).json({ error: 'Could not use this link. Try again.' });
  }
});

// POST /api/profiles/:id/access-link - parent creates/replaces a kid access link
router.post('/:id/access-link', async (req, res) => {
  try {
    if (!req.session?.account_id || req.session.role !== 'parent') {
      return res.status(401).json({ error: 'A signed-in parent is required.' });
    }
    const profileRes = await db.execute({
      sql: `SELECT id, name, type FROM profiles WHERE id = ? AND account_id = ?`,
      args: [req.params.id, req.session.account_id]
    });
    const kid = profileRes.rows[0];
    if (!kid) return res.status(404).json({ error: 'Profile not found in this household.' });
    if (kid.type !== 'child') return res.status(400).json({ error: 'Access links are only for kid profiles.' });

    const raw = generateAccessCode();
    const id = 'kal_' + Date.now() + '_' + crypto.randomBytes(4).toString('hex');
    const days = Math.min(Math.max(Number(req.body?.expires_days) || 7, 1), 90);
    const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

    // One active link per kid: creating a new one revokes the old one.
    await db.execute({
      sql: `UPDATE kid_access_links SET revoked_at = CURRENT_TIMESTAMP WHERE profile_id = ? AND revoked_at IS NULL`,
      args: [kid.id]
    });
    await db.execute({
      sql: `INSERT INTO kid_access_links (id, account_id, profile_id, code_hash, created_by_profile_id, expires_at)
            VALUES (?, ?, ?, ?, ?, ?)`,
      args: [id, req.session.account_id, kid.id, hashAccessCode(raw), req.session.profile_id || null, expiresAt]
    });

    // Any pending "I need a new link" request for this kid is now resolved.
    await db.execute({
      sql: `UPDATE kid_login_requests SET status = 'approved', resolved_at = CURRENT_TIMESTAMP, resolved_by_profile_id = ?
            WHERE profile_id = ? AND status = 'pending' AND COALESCE(request_type, 'login') = 'access_link'`,
      args: [req.session.profile_id || null, kid.id]
    });

    res.status(201).json({
      success: true,
      code: raw,
      url_path: `#/kid-access?code=${encodeURIComponent(raw)}`,
      expires_at: expiresAt,
      profile: { id: kid.id, name: kid.name }
    });
  } catch (err) {
    console.error('access-link error:', err);
    res.status(500).json({ error: 'Could not create the access link.' });
  }
});

// DELETE /api/profiles/access-links/:id - revoke one link
router.delete('/access-links/:id', async (req, res) => {
  try {
    if (!req.session?.account_id || req.session.role !== 'parent') {
      return res.status(401).json({ error: 'A signed-in parent is required.' });
    }
    const result = await db.execute({
      sql: `UPDATE kid_access_links SET revoked_at = CURRENT_TIMESTAMP
            WHERE id = ? AND account_id = ? AND revoked_at IS NULL`,
      args: [req.params.id, req.session.account_id]
    });
    if (!Number(result.rowsAffected || 0)) return res.status(404).json({ error: 'Link not found.' });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;


