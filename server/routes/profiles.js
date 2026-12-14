const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { db } = require('../db');
const { createSession } = require('../lib/session');

// Account context comes from the session middleware, an explicit header/query,
// or nothing. It is NEVER a hard-coded household: a stranger must not see
// another family's profiles.
function accountIdFrom(req) {
  return req.session?.account_id || req.headers['x-account-id'] || req.query.account_id || req.body?.account_id || null;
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
    if (!accountId) return res.json([]);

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
             CASE WHEN pin_hash IS NOT NULL AND pin_hash != '' THEN 1 ELSE 0 END as has_pin,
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

      // Get assigned pools
      const poolsRes = await db.execute({
        sql: `
          SELECT p.id, p.name, p.is_shared, p.is_personal
          FROM pools p
          JOIN profile_pools pp ON p.id = pp.pool_id
          WHERE pp.profile_id = ?
        `,
        args: [prof.id]
      });

      profiles.push({
        ...prof,
        status: currentStatus,
        is_dormant: currentStatus === 'dormant_locked',
        pools: poolsRes.rows
      });
    }

    res.json(profiles);
  } catch (err) {
    console.error('Error fetching profiles:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/profiles/verify-pin - profile PIN verification (adult or kid)
router.post('/verify-pin', async (req, res) => {
  try {
    const { profile_id, pin } = req.body;
    if (!profile_id || !pin) {
      return res.status(400).json({ error: 'Profile ID and PIN are required' });
    }

    const result = await db.execute({
      sql: `SELECT id, name, avatar, type, pin_hash FROM profiles WHERE id = ?`,
      args: [profile_id]
    });

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Profile not found' });
    }

    const profile = result.rows[0];
    if (!profile.pin_hash) {
      return res.json({ success: true, message: 'No PIN set for this profile' });
    }

    const isMatch = await bcrypt.compare(String(pin), profile.pin_hash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid PIN. Access denied.' });
    }

    res.json({
      success: true,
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
    const { id, account_id, name, avatar = '🧒', type = 'child', role, age_band = null, pin = null, password = null, username = null, preferences = {}, notes = '', assigned_pool_ids = [] } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Profile name is required' });
    }

    const targetAccountId = account_id || req.headers['x-account-id'] || req.session?.account_id;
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
      pinRev = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    }
    const normUsername = username ? String(username).trim().toLowerCase() : null;
    let passwordHash = null;
    let passwordRev = null;
    if (password) {
      passwordHash = await bcrypt.hash(String(password), 10);
      passwordRev = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    }
    if (normUsername) {
      const existingU = await db.execute({ sql: `SELECT id FROM profiles WHERE account_id = ? AND LOWER(username) = ? AND id != ?`, args: [targetAccountId, normUsername, id || ''] });
      if (existingU.rows.length > 0) return res.status(409).json({ error: 'That username is already taken. Choose another.' });
    }

    const profileId = id || 'prof_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6);

    // Check if profile already exists in database
    let profileExists = false;
    if (id) {
      const checkRes = await db.execute({
        sql: `SELECT id FROM profiles WHERE id = ?`,
        args: [id]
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
      updateSql += ` WHERE id = ?`;
      updateArgs.push(profileId);
      await db.execute({ sql: updateSql, args: updateArgs });
    } else {
      // Insert new or restore
      await db.execute({
        sql: `INSERT OR REPLACE INTO profiles (id, account_id, name, avatar, type, role, status, age_band, pin_hash, pin_rev, username, password_hash, password_rev, preferences, notes) VALUES (?, ?, ?, ?, ?, ?, 'active', ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [profileId, targetAccountId, name, avatar, type, computedRole, age_band, pinHash, pinRev || '', normUsername, passwordHash, passwordRev || '', prefStr, notes || '']
      });
    }

    // Update pool assignments safely
    let poolsToAssign = assigned_pool_ids && Array.isArray(assigned_pool_ids) ? [...assigned_pool_ids] : [];
    if (poolsToAssign.length === 0 && type === 'child') {
      // Auto-assign default general pool and calibrated age-band pool
      poolsToAssign.push('pool_general');
      if (['0-2', '0-4'].includes(age_band)) {
        poolsToAssign.push('pool_toddler');
      } else if (['9-12'].includes(age_band)) {
        poolsToAssign.push('pool_tweens');
      } else if (['13-17', '13+'].includes(age_band)) {
        poolsToAssign.push('pool_teens');
      } else {
        poolsToAssign.push('pool_kids');
      }
    }

    if (poolsToAssign.length > 0) {
      try {
        await db.execute({
          sql: `DELETE FROM profile_pools WHERE profile_id = ?`,
          args: [profileId]
        });
        for (const poolId of poolsToAssign) {
          if (!poolId) continue;
          // Ensure pool exists before linking
          await db.execute({
            sql: `INSERT OR IGNORE INTO pools (id, account_id, name, description, is_shared, is_personal) VALUES (?, ?, 'Family Pool', 'Curated videos', 1, 0)`,
            args: [poolId, targetAccountId]
          });
          await db.execute({
            sql: `INSERT OR REPLACE INTO profile_pools (profile_id, pool_id) VALUES (?, ?)`,
            args: [profileId, poolId]
          });
        }
      } catch (poolErr) {
        console.warn('Warning updating pool assignments:', poolErr.message);
      }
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
    const { id } = req.params;
    const { pin, video_url } = req.body;

    // Verify parent PIN first
    const adultRes = await db.execute({
      sql: `SELECT id, pin_hash FROM profiles WHERE type = 'adult' LIMIT 1`
    });
    if (adultRes.rows.length === 0) {
      return res.status(400).json({ error: 'No adult profile found.' });
    }
    const adult = adultRes.rows[0];
    const match = await bcrypt.compare(String(pin || ''), adult.pin_hash || '');
    if (!match) {
      return res.status(401).json({ error: 'Incorrect Parent PIN.' });
    }

    // Get child profile
    const childRes = await db.execute({
      sql: `SELECT * FROM profiles WHERE id = ?`,
      args: [id]
    });
    if (childRes.rows.length === 0) {
      return res.status(404).json({ error: 'Child profile not found.' });
    }
    const child = childRes.rows[0];

    // Determine age pool
    let agePoolId = 'pool_kids';
    if (['0-2', '0-4'].includes(child.age_band)) agePoolId = 'pool_toddler';
    else if (['9-12', '6-9'].includes(child.age_band)) agePoolId = 'pool_tweens';
    else if (['13-17', '13+'].includes(child.age_band)) agePoolId = 'pool_teens';

    // Assign pools if not already assigned
    await db.execute({
      sql: `INSERT OR IGNORE INTO profile_pools (profile_id, pool_id) VALUES (?, 'pool_general')`,
      args: [id]
    });
    await db.execute({
      sql: `INSERT OR IGNORE INTO profile_pools (profile_id, pool_id) VALUES (?, ?)`,
      args: [id, agePoolId]
    });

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
          JSON.stringify(['parent-approved', 'family']), child.age_band, child.age_band, adult.id
        ]
      });

      await db.execute({
        sql: `INSERT OR REPLACE INTO video_pools (video_id, pool_id) VALUES (?, ?)`,
        args: [videoId, agePoolId]
      });
      await db.execute({
        sql: `INSERT OR REPLACE INTO video_pools (video_id, pool_id) VALUES (?, 'pool_general')`,
        args: [videoId]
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
    let accountId = req.session?.account_id || req.headers['x-account-id'] || req.query.account_id || null;
    if (!accountId) accountId = await accountIdFromHouseholdCode(req.query.household_code);
    if (!accountId) return res.json([]);
    const rows = await db.execute({
      sql: `SELECT id, account_id, name, avatar, age_band, username,
                   CASE WHEN password_hash IS NOT NULL AND password_hash != '' THEN 1 ELSE 0 END as has_password
            FROM profiles
            WHERE account_id = ? AND type = 'child' AND COALESCE(status, 'active') != 'dormant_locked'
            ORDER BY created_at ASC`,
      args: [accountId]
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
    const { username, password, account_id, household_code } = req.body;
    let accountId = account_id || req.headers['x-account-id'] || req.session?.account_id || null;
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
    let accountId = req.body.account_id || req.headers['x-account-id'] || req.session?.account_id || null;
    if (!accountId && req.body.household_code) accountId = await accountIdFromHouseholdCode(req.body.household_code);
    if (!accountId) return res.status(400).json({ error: 'Household code is required.' });
    const prof = await db.execute({ sql: `SELECT id, account_id, name FROM profiles WHERE id = ? AND account_id = ?`, args: [id, accountId] });
    if (prof.rows.length === 0) return res.status(404).json({ error: 'Profile not found' });
    // reuse recent pending request if any
    const existing = await db.execute({ sql: `SELECT id, status, created_at FROM kid_login_requests WHERE profile_id = ? AND status = 'pending' ORDER BY created_at DESC LIMIT 1`, args: [id] });
    if (existing.rows.length > 0) {
      return res.json({ success: true, request: existing.rows[0], profile_name: prof.rows[0].name });
    }
    const reqId = 'klr_' + Date.now() + '_' + Math.random().toString(36).slice(2,7);
    await db.execute({ sql: `INSERT INTO kid_login_requests (id, account_id, profile_id, status) VALUES (?, ?, ?, 'pending')`, args: [reqId, accountId, id] });
    res.json({ success: true, request: { id: reqId, status: 'pending' }, profile_name: prof.rows[0].name });
  } catch (err) {
    console.error('ask-parent error:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/profiles/login-requests?account_id=...
router.get('/login-requests/list', async (req, res) => {
  try {
    const accountId = req.session?.account_id || req.headers['x-account-id'] || req.query.account_id || null;
    if (!accountId) return res.json([]);
    const r = await db.execute({
      sql: `SELECT r.id, r.profile_id, r.status, r.created_at, p.name as profile_name, p.avatar, p.username, p.age_band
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
    const { parent_profile_id, pin } = req.body;
    if (!parent_profile_id || !pin) return res.status(400).json({ error: 'Parent profile and PIN required' });
    const parent = await db.execute({ sql: `SELECT id, pin_hash, type FROM profiles WHERE id = ?`, args: [parent_profile_id] });
    if (parent.rows.length === 0 || parent.rows[0].type !== 'adult') return res.status(400).json({ error: 'Invalid parent profile' });
    const ok = await bcrypt.compare(String(pin), parent.rows[0].pin_hash || '');
    if (!ok) return res.status(401).json({ error: 'Incorrect parent PIN.' });
    const rr = await db.execute({ sql: `SELECT id, profile_id, status FROM kid_login_requests WHERE id = ?`, args: [req.params.id] });
    if (rr.rows.length === 0) return res.status(404).json({ error: 'Request not found' });
    await db.execute({ sql: `UPDATE kid_login_requests SET status='approved', resolved_at=CURRENT_TIMESTAMP, resolved_by_profile_id=? WHERE id=?`, args: [parent_profile_id, req.params.id] });
    const p = await db.execute({ sql: `SELECT id, account_id, name, avatar, type, age_band FROM profiles WHERE id = ?`, args: [rr.rows[0].profile_id] });
    res.json({ success: true, profile: p.rows[0] || null });
  } catch (err) {
    console.error('login-request approve error:', err);
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/profiles/:id
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (id === 'prof_david' || id === 'prof_guardian_default') {
      return res.status(400).json({ error: 'Cannot delete primary master adult profile' });
    }

    // Check if profile is primary owner
    const profRes = await db.execute({
      sql: `SELECT role FROM profiles WHERE id = ?`,
      args: [id]
    });
    if (profRes.rows.length > 0 && profRes.rows[0].role === 'primary_owner') {
      return res.status(400).json({ error: 'Cannot delete the primary household owner profile.' });
    }

    await db.execute({ sql: `DELETE FROM profile_pools WHERE profile_id = ?`, args: [id] });
    await db.execute({ sql: `DELETE FROM profiles WHERE id = ?`, args: [id] });

    res.json({ message: 'Profile deleted successfully' });
  } catch (err) {
    console.error('Error deleting profile:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;


