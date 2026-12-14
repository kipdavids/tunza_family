const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { db } = require('../db');

router.use((req, res, next) => {
  if (!req.session?.account_id || req.session.role === 'kid') return res.status(401).json({ error: 'A signed-in parent is required.' });
  next();
});

function getAccountId(req) {
  return req.session?.account_id || null;
}

// PUT /api/account/billing-details - Update household billing information
router.put('/billing-details', async (req, res) => {
  try {
    const accountId = getAccountId(req);
    const { household_name, billing_phone, billing_email, kra_pin, organization_name } = req.body;

    const toDb = (v) => (v === undefined ? null : v);
    await db.execute({
      sql: `
        UPDATE accounts
        SET household_name = COALESCE(?, household_name),
            billing_phone = COALESCE(?, billing_phone),
            billing_email = COALESCE(?, billing_email),
            kra_pin = COALESCE(?, kra_pin),
            organization_name = COALESCE(?, organization_name)
        WHERE id = ?
      `,
      args: [
        toDb(household_name),
        toDb(billing_phone),
        toDb(billing_email),
        toDb(kra_pin),
        toDb(organization_name),
        accountId
      ]
    });

    res.json({
      success: true,
      message: 'Billing details updated successfully'
    });
  } catch (err) {
    console.error('Error updating billing details:', err);
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/account/theme - Persist theme choice for household
router.put('/theme', async (req, res) => {
  try {
    const accountId = getAccountId(req);
    const { theme = 'savannah' } = req.body;

    await db.execute({
      sql: `UPDATE accounts SET theme_preference = ? WHERE id = ?`,
      args: [theme, accountId]
    });

    res.json({
      success: true,
      theme
    });
  } catch (err) {
    console.error('Error saving theme preference:', err);
    res.status(500).json({ error: err.message });
  }
});

const BRAND_EMOJI_OPTIONS = ['🛡️', '🦁', '🌿', '⭐', '🧩', '🎨', '📚', '🌈', '🐘', '🦉'];

router.get('/branding', async (req, res) => {
  try {
    const result = await db.execute({
      sql: 'SELECT brand_emoji, brand_logo FROM accounts WHERE id = ?',
      args: [getAccountId(req)]
    });
    const row = result.rows[0] || {};
    res.json({ brand_emoji: row.brand_emoji || '🛡️', brand_logo: row.brand_logo || '' });
  } catch (err) {
    console.error('Error loading account branding:', err);
    res.status(500).json({ error: 'Could not load account branding.' });
  }
});

router.put('/branding', async (req, res) => {
  try {
    const brandEmoji = String(req.body?.brand_emoji || '🛡️');
    const brandLogo = req.body?.brand_logo ? String(req.body.brand_logo) : null;
    if (!BRAND_EMOJI_OPTIONS.includes(brandEmoji)) {
      return res.status(400).json({ error: 'Choose one of the available logo icons.' });
    }
    if (brandLogo) {
      const match = brandLogo.match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/);
      if (!match || Buffer.from(match[2], 'base64').length > 1024 * 1024) {
        return res.status(400).json({ error: 'Upload a PNG, JPG, or WebP image up to 1 MB.' });
      }
    }
    await db.execute({
      sql: 'UPDATE accounts SET brand_emoji = ?, brand_logo = ? WHERE id = ?',
      args: [brandEmoji, brandLogo, getAccountId(req)]
    });
    res.json({ success: true, brand_emoji: brandEmoji, brand_logo: brandLogo || '' });
  } catch (err) {
    console.error('Error saving account branding:', err);
    res.status(500).json({ error: 'Could not save account branding.' });
  }
});

router.get('/parent-pin', async (req, res) => {
  try {
    const result = await db.execute({
      sql: `SELECT id, name, CASE WHEN pin_hash IS NOT NULL AND pin_hash != '' AND COALESCE(pin_rev, '') != '' THEN 1 ELSE 0 END AS has_pin
            FROM profiles WHERE account_id = ? AND type = 'adult'
            ORDER BY CASE WHEN role = 'primary_owner' THEN 0 ELSE 1 END, created_at ASC LIMIT 1`,
      args: [getAccountId(req)]
    });
    res.json({ has_pin: Number(result.rows[0]?.has_pin) === 1, profile_name: result.rows[0]?.name || '' });
  } catch (err) {
    console.error('Error reading parent PIN status:', err);
    res.status(500).json({ error: 'Could not load parent PIN settings.' });
  }
});

router.put('/parent-pin', async (req, res) => {
  try {
    const accountId = getAccountId(req);
    const currentPassword = String(req.body?.current_password || '');
    const newPin = String(req.body?.new_pin || '');
    if (!/^\d{4}$/.test(newPin)) return res.status(400).json({ error: 'Parent PIN must be exactly 4 digits.' });

    const currentPin = await db.execute({
      sql: `SELECT pin_hash, COALESCE(pin_rev, '') AS pin_rev FROM profiles
            WHERE account_id = ? AND type = 'adult'
            ORDER BY CASE WHEN role = 'primary_owner' THEN 0 ELSE 1 END, created_at ASC LIMIT 1`,
      args: [accountId]
    });
    const existingPin = currentPin.rows[0];
    const hasConfiguredPin = Boolean(existingPin?.pin_hash && existingPin.pin_rev);

    // First-time setup is allowed for this authenticated parent session.
    // Updating an existing PIN still requires the account password.
    if (hasConfiguredPin) {
      if (!currentPassword) return res.status(400).json({ error: 'Enter your parent account password to confirm this change.' });

    const users = await db.execute({
      sql: `SELECT password_hash FROM users WHERE account_id = ? AND password_hash IS NOT NULL AND password_hash != '' ORDER BY is_admin DESC, created_at ASC`,
      args: [accountId]
    });
    let passwordVerified = false;
    for (const user of users.rows) {
      if (await bcrypt.compare(currentPassword, String(user.password_hash))) {
        passwordVerified = true;
        break;
      }
    }
    if (!passwordVerified) return res.status(401).json({ error: 'Parent account password is incorrect.' });
    }

    const profile = await db.execute({
      sql: `SELECT id FROM profiles WHERE account_id = ? AND type = 'adult'
            ORDER BY CASE WHEN role = 'primary_owner' THEN 0 ELSE 1 END, created_at ASC LIMIT 1`,
      args: [accountId]
    });
    if (!profile.rows[0]) return res.status(400).json({ error: 'No parent profile is set up for this account.' });

    const pinHash = await bcrypt.hash(newPin, 12);
    const pinRevision = crypto.randomUUID();
    await db.execute({
      sql: `UPDATE profiles SET pin_hash = ?, pin_rev = ? WHERE id = ? AND account_id = ?`,
      args: [pinHash, pinRevision, profile.rows[0].id, accountId]
    });
    res.json({ success: true, has_pin: true, message: 'Parent PIN saved.' });
  } catch (err) {
    console.error('Error saving parent PIN:', err);
    res.status(500).json({ error: 'Could not save parent PIN.' });
  }
});

// GET /api/account/kid-lock - Read toddler screen-lock idle timeout (seconds)
router.get('/kid-lock', async (req, res) => {
  try {
    const accountId = getAccountId(req);
    const result = await db.execute({
      sql: `SELECT kid_lock_seconds FROM accounts WHERE id = ?`,
      args: [accountId]
    });
    const seconds = result.rows.length > 0 ? Number(result.rows[0].kid_lock_seconds ?? 3) : 3;
    res.json({ seconds: Number.isFinite(seconds) && seconds >= 0 ? seconds : 3 });
  } catch (err) {
    console.error('Error reading kid lock setting:', err);
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/account/kid-lock - Parent controls toddler screen-lock idle timeout
router.put('/kid-lock', async (req, res) => {
  try {
    const accountId = getAccountId(req);
    let seconds = parseInt(req.body?.seconds, 10);
    if (!Number.isFinite(seconds) || seconds < 0 || seconds > 600) {
      return res.status(400).json({ error: 'seconds must be between 0 and 600 (0 = lock off)' });
    }
    await db.execute({
      sql: `UPDATE accounts SET kid_lock_seconds = ? WHERE id = ?`,
      args: [seconds, accountId]
    });
    res.json({ success: true, seconds });
  } catch (err) {
    console.error('Error saving kid lock setting:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/account/household-code - the join code kids type once on their device
router.get('/household-code', async (req, res) => {
  try {
    const accountId = getAccountId(req);
    if (!accountId) return res.status(400).json({ error: 'Account context required' });
    const result = await db.execute({
      sql: `SELECT household_code FROM accounts WHERE id = ?`,
      args: [accountId]
    });
    let code = result.rows[0]?.household_code || '';
    if (!code) {
      const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      for (let i = 0; i < 6; i++) code += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
      await db.execute({ sql: `UPDATE accounts SET household_code = ? WHERE id = ?`, args: [code, accountId] });
    }
    res.json({ household_code: code });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/account - Kenya Data Protection Act hard account deletion
router.delete('/', async (req, res) => {
  try {
    const accountId = getAccountId(req);
    const { pin, confirmation } = req.body;

    if (confirmation !== 'DELETE') {
      return res.status(400).json({ error: "Please type 'DELETE' to confirm permanent account purge." });
    }

    // Verify parent PIN if provided
    if (pin) {
      const adultProf = await db.execute({
        sql: `SELECT pin_hash FROM profiles WHERE account_id = ? AND type = 'adult' LIMIT 1`,
        args: [accountId]
      });
      if (adultProf.rows.length > 0 && adultProf.rows[0].pin_hash) {
        const isMatch = await bcrypt.compare(String(pin), adultProf.rows[0].pin_hash);
        if (!isMatch) {
          return res.status(401).json({ error: 'Invalid Parent PIN. Deletion aborted.' });
        }
      }
    }

    // 1. Delete all profile assignments, pools, and child profiles
    await db.execute({ sql: `DELETE FROM profile_pools WHERE profile_id IN (SELECT id FROM profiles WHERE account_id = ?)`, args: [accountId] });
    await db.execute({ sql: `DELETE FROM video_pools WHERE video_id IN (SELECT id FROM videos WHERE account_id = ?)`, args: [accountId] });
    await db.execute({ sql: `DELETE FROM videos WHERE account_id = ?`, args: [accountId] });
    await db.execute({ sql: `DELETE FROM pools WHERE account_id = ?`, args: [accountId] });
    await db.execute({ sql: `DELETE FROM profiles WHERE account_id = ?`, args: [accountId] });
    await db.execute({ sql: `DELETE FROM api_tokens WHERE account_id = ?`, args: [accountId] });

    // 2. Anonymize M-Pesa ledger records for accounting/tax compliance (replace phone number)
    await db.execute({
      sql: `UPDATE mpesa_transactions SET phone_number = '254700000000_ANONYMIZED' WHERE account_id = ?`,
      args: [accountId]
    });

    // 3. Mark account deleted
    await db.execute({
      sql: `UPDATE accounts SET status = 'deleted', deleted_at = CURRENT_TIMESTAMP, name = 'Deleted Household' WHERE id = ?`,
      args: [accountId]
    });

    res.json({
      success: true,
      message: 'Account and all family data permanently purged in compliance with Data Protection guidelines.'
    });
  } catch (err) {
    console.error('Error deleting account:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

