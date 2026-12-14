const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { db } = require('../db');
const { createSession, revokeSession, tokenFromRequest } = require('../lib/session');

function normalizePhone(phone) {
  if (!phone) return '';
  let clean = phone.replace(/[^0-9]/g, '');
  if (clean.startsWith('0')) clean = '254' + clean.substring(1);
  if (clean.startsWith('7')) clean = '254' + clean;
  return clean;
}

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { name, phone, email, plan = 'free' } = req.body;
    // The parent's credential is a numeric PIN (4-8 digits), not a password.
    const pin = String(req.body.pin ?? req.body.password ?? '').trim();

    if (!name || (!phone && !email)) {
      return res.status(400).json({ error: 'Name and either phone or email are required' });
    }
    if (!/^\d{4,8}$/.test(pin)) {
      return res.status(400).json({ error: 'PIN must be 4 to 8 digits.' });
    }

    const normPhone = normalizePhone(phone);
    const normEmail = email ? email.trim().toLowerCase() : null;

    let existingUser = null;
    if (normPhone) {
      const pRes = await db.execute({
        sql: 'SELECT * FROM users WHERE phone = ?',
        args: [normPhone]
      });
      if (pRes.rows.length > 0) existingUser = pRes.rows[0];
    }

    if (!existingUser && normEmail) {
      const eRes = await db.execute({
        sql: 'SELECT * FROM users WHERE email = ?',
        args: [normEmail]
      });
      if (eRes.rows.length > 0) existingUser = eRes.rows[0];
    }

    if (existingUser) {
      return res.status(409).json({ error: 'Account already exists. Please sign in.' });
    }

    const accountId = 'acc_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6);
    const householdName = name + "'s Household";
    const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let householdCode = '';
    for (let i = 0; i < 6; i++) householdCode += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];

    await db.execute({
      sql: 'INSERT INTO accounts (id, name, household_name, household_code) VALUES (?, ?, ?, ?)',
      args: [accountId, name, householdName, householdCode]
    });

    let passwordHash = null;
    if (pin) {
      passwordHash = await bcrypt.hash(pin, 10);
    }

    const userId = 'usr_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6);

    await db.execute({
      sql: 'INSERT INTO users (id, account_id, name, email, phone, password_hash, provider, plan_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      args: [userId, accountId, name, normEmail, normPhone || null, passwordHash, 'local', plan]
    });

    // Every new parent gets their own adult profile in their own household
    // (no shared defaults). They can set a PIN later from the curator.
    const ownerProfileId = 'prof_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6);
    await db.execute({
      sql: `INSERT INTO profiles (id, account_id, name, avatar, type, role, status, age_band, pin_hash)
            VALUES (?, ?, ?, '🛡️', 'adult', 'primary_owner', 'active', 'all', ?)`,
      args: [ownerProfileId, accountId, name, passwordHash]
    });

    const session = await createSession({
      account_id: accountId,
      role: 'parent',
      device_label: req.headers['user-agent']
    });

    res.status(201).json({
      success: true,
      message: 'Account created successfully',
      session_token: session.token,
      session_expires_at: session.expires_at,
      user: {
        id: userId,
        account_id: accountId,
        name,
        phone: normPhone,
        email: normEmail,
        plan,
        household_code: householdCode
      }
    });
  } catch (err) {
    console.error('Error during registration:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const identifier = req.body.identifier || req.body.email || req.body.phone || req.body.username;
    // Accept `pin` (new UI) or `password` (legacy clients).
    const pin = req.body.pin ?? req.body.password;

    if (!identifier) {
      return res.status(400).json({ error: 'Email or phone is required' });
    }

    const idStr = String(identifier).trim();
    const isEmail = idStr.includes('@');
    const normPhone = normalizePhone(idStr);

    let result;
    if (isEmail) {
      result = await db.execute({
        sql: 'SELECT * FROM users WHERE LOWER(email) = LOWER(?)',
        args: [idStr]
      });
    } else {
      result = await db.execute({
        sql: 'SELECT * FROM users WHERE phone = ? OR phone = ?',
        args: [idStr, normPhone]
      });
    }

    let user = result.rows[0];

    if (!user) {
      return res.status(401).json({ error: 'Account not found. Please register first.' });
    }

    if (!pin) {
      return res.status(401).json({ error: 'PIN is required.' });
    }
    if (!user.password_hash) {
      return res.status(401).json({ error: 'This account has no PIN set. Please reset or contact support.' });
    }
    const match = await bcrypt.compare(String(pin), user.password_hash);
    if (!match) {
      return res.status(401).json({ error: 'Incorrect PIN. Please try again.' });
    }

    const profsRes = await db.execute({
      sql: "SELECT id, account_id, name, avatar, type, age_band FROM profiles WHERE account_id = ? ORDER BY type DESC, created_at ASC",
      args: [user.account_id]
    });

    const session = await createSession({
      account_id: user.account_id,
      role: 'parent',
      device_label: req.headers['user-agent']
    });

    res.json({
      success: true,
      message: 'Logged in successfully',
      session_token: session.token,
      session_expires_at: session.expires_at,
      user: {
        id: user.id,
        account_id: user.account_id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        plan: user.plan_id || 'free'
      },
      profiles: profsRes.rows
    });
  } catch (err) {
    console.error('Error during login:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/auth/google
router.post('/google', async (req, res) => {
  try {
    const { uid, name, email, avatar, plan = 'free' } = req.body;

    if (!uid) {
      return res.status(400).json({ error: 'Google UID required' });
    }

    const normEmail = email ? email.trim().toLowerCase() : null;

    let userRes = await db.execute({
      sql: 'SELECT * FROM users WHERE id = ? OR (email IS NOT NULL AND email = ?)',
      args: [uid, normEmail]
    });

    let user = userRes.rows[0];

    if (!user) {
      const accountId = 'acc_' + Date.now();
      await db.execute({
        sql: 'INSERT OR IGNORE INTO accounts (id, name, household_name) VALUES (?, ?, ?)',
        args: [accountId, name || 'Parent', (name || 'Family') + "'s Household"]
      });

      await db.execute({
        sql: 'INSERT INTO users (id, account_id, name, email, phone, provider, plan_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
        args: [uid, accountId, name || 'Parent', normEmail, null, 'google', plan]
      });

      user = {
        id: uid,
        account_id: accountId,
        name: name || 'Parent',
        email: normEmail,
        plan_id: plan
      };
    }

    const profsRes = await db.execute({
      sql: "SELECT id, account_id, name, avatar, type, age_band FROM profiles WHERE account_id = ? ORDER BY type DESC, created_at ASC",
      args: [user.account_id]
    });

    const session = await createSession({
      account_id: user.account_id,
      role: 'parent',
      device_label: req.headers['user-agent']
    });

    res.json({
      success: true,
      message: 'Google login successful',
      session_token: session.token,
      session_expires_at: session.expires_at,
      user: {
        id: user.id,
        account_id: user.account_id,
        name: user.name,
        email: user.email,
        phone: user.phone || '',
        plan: user.plan_id || 'free'
      },
      profiles: profsRes.rows
    });
  } catch (err) {
    console.error('Error with Google auth:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/auth/session - who is signed in on this device?
router.get('/session', async (req, res) => {
  try {
    if (!req.session) return res.status(401).json({ error: 'No active session' });

    const accRes = await db.execute({
      sql: 'SELECT id, name, household_name, household_code FROM accounts WHERE id = ?',
      args: [req.session.account_id]
    });
    const account = accRes.rows[0] || { id: req.session.account_id };

    let profile = null;
    if (req.session.profile_id) {
      const profRes = await db.execute({
        sql: 'SELECT id, account_id, name, avatar, type, role, age_band, status FROM profiles WHERE id = ?',
        args: [req.session.profile_id]
      });
      profile = profRes.rows[0] || null;
    }

    res.json({
      success: true,
      session: {
        role: req.session.role,
        expires_at: req.session.expires_at,
        created_at: req.session.created_at
      },
      account,
      profile
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/auth/logout - revoke this device's session
router.post('/logout', async (req, res) => {
  try {
    await revokeSession(tokenFromRequest(req));
    res.json({ success: true, message: 'Signed out of this device.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/auth/set-pin - set or reset the account sign-in PIN.
// Two ways to prove ownership:
//   1. A valid device session (already signed in) + new_pin.
//   2. Recovery: email + an adult profile PIN of that household + new_pin.
// This is how an account like david@tunza.app gets its first sign-in PIN.
router.post('/set-pin', async (req, res) => {
  try {
    const { new_pin, email, profile_pin } = req.body;
    if (!/^\d{4,8}$/.test(String(new_pin ?? ''))) {
      return res.status(400).json({ error: 'PIN must be 4 to 8 digits.' });
    }

    let user = null;

    if (req.session?.account_id) {
      const r = await db.execute({
        sql: `SELECT * FROM users WHERE account_id = ?
              ORDER BY CASE WHEN is_admin = 1 THEN 0 ELSE 1 END, created_at ASC LIMIT 1`,
        args: [req.session.account_id]
      });
      user = r.rows[0] || null;
    } else if (email && profile_pin) {
      const u = await db.execute({
        sql: `SELECT * FROM users WHERE LOWER(email) = LOWER(?)`,
        args: [String(email).trim()]
      });
      user = u.rows[0] || null;
      if (!user) return res.status(404).json({ error: 'No account found with that email.' });

      const adults = await db.execute({
        sql: `SELECT id, pin_hash FROM profiles WHERE account_id = ? AND type = 'adult'`,
        args: [user.account_id]
      });
      let ok = false;
      for (const adult of adults.rows) {
        if (adult.pin_hash && await bcrypt.compare(String(profile_pin), adult.pin_hash)) { ok = true; break; }
      }
      if (!ok) return res.status(401).json({ error: 'That parent profile PIN is not correct.' });
    } else {
      return res.status(401).json({ error: 'Sign in first, or provide your email and a parent profile PIN.' });
    }

    if (!user) return res.status(404).json({ error: 'No sign-in account exists for this household yet.' });

    const hash = await bcrypt.hash(String(new_pin), 10);
    await db.execute({ sql: `UPDATE users SET password_hash = ? WHERE id = ?`, args: [hash, user.id] });

    res.json({
      success: true,
      message: 'PIN saved. Sign in with your email and the new PIN.',
      email: user.email
    });
  } catch (err) {
    console.error('Error setting PIN:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
