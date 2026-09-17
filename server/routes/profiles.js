const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { db } = require('../db');

// GET /api/profiles - list household profiles (for profile-picker screen)
router.get('/', async (req, res) => {
  try {
    const result = await db.execute(`
      SELECT id, account_id, name, avatar, type, age_band, personal_playlist_id, created_at
      FROM profiles
      ORDER BY type DESC, created_at ASC
    `);

    const profiles = [];
    for (const prof of result.rows) {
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
        pools: poolsRes.rows
      });
    }

    res.json(profiles);
  } catch (err) {
    console.error('Error fetching profiles:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/profiles/verify-pin - adult profile PIN verification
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
    if (profile.type !== 'adult') {
      return res.json({ success: true, message: 'No PIN needed for child profile' });
    }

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
    const { id, name, avatar = '👤', type = 'child', age_band = null, pin = null, assigned_pool_ids = [] } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Profile name is required' });
    }

    let pinHash = null;
    if (pin && type === 'adult') {
      pinHash = await bcrypt.hash(String(pin), 10);
    }

    const profileId = id || 'prof_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6);

    if (id) {
      // Update existing
      let updateSql = `UPDATE profiles SET name = ?, avatar = ?, type = ?, age_band = ?`;
      const updateArgs = [name, avatar, type, age_band];
      if (pinHash) {
        updateSql += `, pin_hash = ?`;
        updateArgs.push(pinHash);
      }
      updateSql += ` WHERE id = ?`;
      updateArgs.push(id);
      await db.execute({ sql: updateSql, args: updateArgs });
    } else {
      // Insert new
      await db.execute({
        sql: `INSERT INTO profiles (id, account_id, name, avatar, type, age_band, pin_hash) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        args: [profileId, 'acc_household_1', name, avatar, type, age_band, pinHash]
      });
    }

    // Update pool assignments
    if (assigned_pool_ids && Array.isArray(assigned_pool_ids)) {
      await db.execute({
        sql: `DELETE FROM profile_pools WHERE profile_id = ?`,
        args: [profileId]
      });
      for (const poolId of assigned_pool_ids) {
        await db.execute({
          sql: `INSERT OR REPLACE INTO profile_pools (profile_id, pool_id) VALUES (?, ?)`,
          args: [profileId, poolId]
        });
      }
    }

    res.status(201).json({
      message: 'Profile saved successfully',
      profile: { id: profileId, name, avatar, type, age_band }
    });
  } catch (err) {
    console.error('Error saving profile:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
