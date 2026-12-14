const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const { db } = require('../db');

router.use((req, res, next) => {
  if (!req.session?.account_id || req.session.role === 'kid') return res.status(401).json({ error: 'A signed-in parent is required.' });
  next();
});

function getAccountId(req) {
  return req.session?.account_id || null;
}

// GET /api/auth/tokens - list active extension / API tokens
router.get('/', async (req, res) => {
  try {
    const accountId = getAccountId(req);
    const result = await db.execute({
      sql: `
        SELECT t.id, t.name, t.token, t.last_used_at, t.created_at, p.name AS profile_name
        FROM api_tokens t
        LEFT JOIN profiles p ON t.profile_id = p.id
        WHERE t.account_id = ?
        ORDER BY t.created_at DESC
      `,
      args: [accountId]
    });
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching tokens:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/auth/token - issue long-lived token (specified in §6)
router.post('/', async (req, res) => {
  try {
    const accountId = getAccountId(req);
    const { name = 'Desktop Extension', profile_id } = req.body || {};
    const rawToken = 'tunza_ext_' + crypto.randomBytes(24).toString('hex');
    const tokenId = 'tok_' + Date.now();

    let profileId = profile_id || null;
    if (profileId) {
      const own = await db.execute({
        sql: `SELECT id FROM profiles WHERE id = ? AND account_id = ?`,
        args: [profileId, accountId]
      });
      if (own.rows.length === 0) {
        return res.status(400).json({ error: 'Invalid profile for this account' });
      }
    } else {
      const fallback = await db.execute({
        sql: `SELECT id FROM profiles WHERE account_id = ? AND type = 'adult' ORDER BY created_at ASC LIMIT 1`,
        args: [accountId]
      });
      profileId = fallback.rows[0]?.id || null;
    }

    await db.execute({
      sql: `INSERT INTO api_tokens (id, account_id, profile_id, token, name) VALUES (?, ?, ?, ?, ?)`,
      args: [tokenId, accountId, profileId, rawToken, name]
    });

    res.status(201).json({
      message: 'Extension token generated successfully',
      token: rawToken,
      id: tokenId,
      name
    });
  } catch (err) {
    console.error('Error generating token:', err);
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/auth/tokens/:id - revoke token
router.delete('/:id', async (req, res) => {
  try {
    const accountId = getAccountId(req);
    const { id } = req.params;
    const result = await db.execute({
      sql: `DELETE FROM api_tokens WHERE id = ? AND account_id = ?`,
      args: [id, accountId]
    });
    if (Number(result.rowsAffected || 0) === 0) {
      return res.status(404).json({ error: 'Token not found' });
    }
    res.json({ message: 'Token revoked successfully' });
  } catch (err) {
    console.error('Error revoking token:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

