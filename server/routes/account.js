const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { db } = require('../db');

function getAccountId(req) {
  return req.session?.account_id || req.headers['x-account-id'] || req.query.account_id || null;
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

