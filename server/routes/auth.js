const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { db } = require('../db');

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
    const { name, phone, email, password, plan = 'free' } = req.body;

    if (!name || (!phone && !email)) {
      return res.status(400).json({ error: 'Name and either phone or email are required' });
    }
    if (!password || String(password).length < 4) {
      return res.status(400).json({ error: 'Password is required (min 4 characters).' });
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

    await db.execute({
      sql: 'INSERT INTO accounts (id, name, household_name) VALUES (?, ?, ?)',
      args: [accountId, name, householdName]
    });

    let passwordHash = null;
    if (password) {
      passwordHash = await bcrypt.hash(String(password), 10);
    }

    const userId = 'usr_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6);

    await db.execute({
      sql: 'INSERT INTO users (id, account_id, name, email, phone, password_hash, provider, plan_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      args: [userId, accountId, name, normEmail, normPhone || null, passwordHash, 'local', plan]
    });

    res.status(201).json({
      success: true,
      message: 'Account created successfully',
      user: {
        id: userId,
        account_id: accountId,
        name,
        phone: normPhone,
        email: normEmail,
        plan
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
    const password = req.body.password;

    if (!identifier) {
      return res.status(400).json({ error: 'Phone or email is required' });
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

    if (!password) {
      return res.status(401).json({ error: 'Password is required.' });
    }
    if (!user.password_hash) {
      return res.status(401).json({ error: 'This account has no password set. Please reset or contact support.' });
    }
    const match = await bcrypt.compare(String(password), user.password_hash);
    if (!match) {
      return res.status(401).json({ error: 'Incorrect password. Please try again.' });
    }

    const profsRes = await db.execute({
      sql: "SELECT id, account_id, name, avatar, type, age_band FROM profiles WHERE account_id = ? ORDER BY type DESC, created_at ASC",
      args: [user.account_id]
    });

    res.json({
      success: true,
      message: 'Logged in successfully',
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

    res.json({
      success: true,
      message: 'Google login successful',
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

module.exports = router;
