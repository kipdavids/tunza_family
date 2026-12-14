const express = require('express');
const router = express.Router();
const { db } = require('../db');

// GET /api/pools
router.get('/', async (req, res) => {
  try {
    const accountId = req.session?.account_id || null;
    if (!accountId) return res.status(401).json({ error: 'Sign in to view family playlists.' });
    if (req.session.role === 'kid') return res.status(403).json({ error: 'Child feeds use their profile tags and age settings.' });
    const poolsRes = await db.execute({
      sql: `
        SELECT p.*, COUNT(vp.video_id) AS video_count
        FROM pools p
        LEFT JOIN video_pools vp ON p.id = vp.pool_id
        WHERE p.account_id = ?
        GROUP BY p.id
        ORDER BY p.is_shared DESC, p.created_at ASC
      `,
      args: [accountId]
    });

    const pools = [];
    for (const pool of poolsRes.rows) {
      // Find profiles assigned to this pool
      const profRes = await db.execute({
        sql: `
          SELECT pr.id, pr.name, pr.avatar, pr.type
          FROM profiles pr
          JOIN profile_pools pp ON pr.id = pp.profile_id
          WHERE pp.pool_id = ? AND pr.account_id = ?
        `,
        args: [pool.id, accountId]
      });

      pools.push({
        ...pool,
        is_shared: Boolean(pool.is_shared),
        is_personal: Boolean(pool.is_personal),
        assigned_profiles: profRes.rows
      });
    }

    res.json(pools);
  } catch (err) {
    console.error('Error fetching pools:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/pools/:id/videos - playlist endpoint specified in §6
router.get('/:id/videos', async (req, res) => {
  try {
    const { id } = req.params;
    const accountId = req.session?.account_id;
    if (!accountId) return res.status(401).json({ error: 'Sign in to view family videos.' });
    if (req.session.role === 'kid') return res.status(403).json({ error: 'Child feeds use their profile tags and age settings.' });
    const result = await db.execute({
      sql: `
        SELECT v.*
        FROM videos v
        JOIN video_pools vp ON v.id = vp.video_id
        JOIN pools p ON p.id = vp.pool_id
        WHERE vp.pool_id = ? AND v.account_id = ? AND p.account_id = ?
        ORDER BY vp.created_at DESC
      `,
      args: [id, accountId, accountId]
    });

    const playlist = result.rows.map(row => {
      let tags = [];
      try {
        tags = JSON.parse(row.category_tags || '[]');
      } catch (e) {}
      return {
        ...row,
        category_tags: tags
      };
    });

    res.json(playlist);
  } catch (err) {
    console.error('Error fetching pool playlist:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/pools
router.post('/', async (req, res) => {
  try {
    const { name, description = '', is_shared = false, assigned_profile_ids = [] } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'Pool name is required' });
    }

    const accountId = req.session?.account_id;
    if (!accountId || req.session.role === 'kid') return res.status(401).json({ error: 'A signed-in parent is required.' });
    const poolId = 'pool_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6);

    await db.execute({
      sql: `INSERT INTO pools (id, account_id, name, description, is_shared, is_personal) VALUES (?, ?, ?, ?, ?, ?)`,
      args: [poolId, accountId, name, description, is_shared ? 1 : 0, 0]
    });

    for (const profileId of assigned_profile_ids) {
      const profCheck = await db.execute({
        sql: `SELECT id FROM profiles WHERE id = ? AND account_id = ?`,
        args: [profileId, accountId]
      });
      if (profCheck.rows.length > 0) {
        await db.execute({
          sql: `INSERT OR REPLACE INTO profile_pools (profile_id, pool_id) VALUES (?, ?)`,
          args: [profileId, poolId]
        });
      }
    }

    res.status(201).json({
      message: 'Pool created successfully',
      pool: { id: poolId, name, description, is_shared }
    });
  } catch (err) {
    console.error('Error creating pool:', err);
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/pools/:id
router.put('/:id', async (req, res) => {
  try {
    const accountId = req.session?.account_id;
    if (!accountId || req.session.role === 'kid') return res.status(401).json({ error: 'A signed-in parent is required.' });
    const { id } = req.params;
    const { name, description, assigned_profile_ids } = req.body;

    if (name) {
      await db.execute({
        sql: `UPDATE pools SET name = ?, description = ? WHERE id = ? AND account_id = ?`,
        args: [name, description || '', id, accountId]
      });
    }

    if (assigned_profile_ids && Array.isArray(assigned_profile_ids)) {
      await db.execute({
        sql: `DELETE FROM profile_pools WHERE pool_id = ? AND pool_id IN (SELECT id FROM pools WHERE account_id = ?)`,
        args: [id, accountId]
      });
      for (const profileId of assigned_profile_ids) {
        const profCheck = await db.execute({
          sql: `SELECT id FROM profiles WHERE id = ? AND account_id = ?`,
          args: [profileId, accountId]
        });
        if (profCheck.rows.length > 0) {
          await db.execute({
            sql: `INSERT OR REPLACE INTO profile_pools (profile_id, pool_id) VALUES (?, ?)`,
            args: [profileId, id]
          });
        }
      }
    }

    res.json({ message: 'Pool updated successfully' });
  } catch (err) {
    console.error('Error updating pool:', err);
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/pools/:id
router.delete('/:id', async (req, res) => {
  try {
    const accountId = req.session?.account_id;
    if (!accountId || req.session.role === 'kid') return res.status(401).json({ error: 'A signed-in parent is required.' });
    const { id } = req.params;
    const owned = await db.execute({ sql: `SELECT id FROM pools WHERE id = ? AND account_id = ?`, args: [id, accountId] });
    if (!owned.rows.length) return res.status(404).json({ error: 'Playlist not found.' });
    if (id === 'pool_shared') {
      return res.status(400).json({ error: 'Cannot delete the main Household Shared Pool' });
    }

    await db.execute({ sql: `DELETE FROM profile_pools WHERE pool_id = ?`, args: [id] });
    await db.execute({ sql: `DELETE FROM video_pools WHERE pool_id = ?`, args: [id] });
    await db.execute({ sql: `DELETE FROM pools WHERE id = ? AND account_id = ?`, args: [id, accountId] });

    res.json({ message: 'Pool deleted successfully' });
  } catch (err) {
    console.error('Error deleting pool:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

