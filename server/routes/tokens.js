const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const { db } = require('../db');

// GET /api/auth/tokens - list active extension / API tokens
router.get('/', async (req, res) => {
  try {
    const result = await db.execute(`
      SELECT t.id, t.name, t.token, t.last_used_at, t.created_at, p.name AS profile_name
      FROM api_tokens t
      LEFT JOIN profiles p ON t.profile_id = p.id
      ORDER BY t.created_at DESC
    `);
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching tokens:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/auth/token - issue long-lived token (specified in §6)
router.post('/', async (req, res) => {
  try {
    const { name = 'Desktop Extension', profile_id = 'prof_david' } = req.body;
    const rawToken = 'tunza_ext_' + crypto.randomBytes(24).toString('hex');
    const tokenId = 'tok_' + Date.now();

    await db.execute({
      sql: `INSERT INTO api_tokens (id, account_id, profile_id, token, name) VALUES (?, ?, ?, ?, ?)`,
      args: [tokenId, 'acc_household_1', profile_id, rawToken, name]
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
    const { id } = req.params;
    await db.execute({
      sql: `DELETE FROM api_tokens WHERE id = ?`,
      args: [id]
    });
    res.json({ message: 'Token revoked successfully' });
  } catch (err) {
    console.error('Error revoking token:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
