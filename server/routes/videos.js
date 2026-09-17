const express = require('express');
const router = express.Router();
const { db } = require('../db');

// Helper to authenticate request (via Bearer token or x-profile-id)
async function authenticateRequest(req) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    const result = await db.execute({
      sql: `SELECT * FROM api_tokens WHERE token = ?`,
      args: [token]
    });
    if (result.rows.length > 0) {
      const apiToken = result.rows[0];
      // Update last_used_at
      await db.execute({
        sql: `UPDATE api_tokens SET last_used_at = CURRENT_TIMESTAMP WHERE id = ?`,
        args: [apiToken.id]
      });
      return { account_id: apiToken.account_id, profile_id: apiToken.profile_id };
    }
  }

  const profileId = req.headers['x-profile-id'] || req.body.profile_id || 'prof_david';
  return { account_id: 'acc_household_1', profile_id: profileId };
}

// Helper to parse video ID
function parseVideoDetails(url) {
  const trimmed = (url || '').trim();
  const ytMatch = trimmed.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/i);
  if (ytMatch) {
    return {
      platform: 'youtube',
      id: ytMatch[1],
      thumbnail: `https://img.youtube.com/vi/${ytMatch[1]}/hqdefault.jpg`,
      embedUrl: `https://www.youtube.com/embed/${ytMatch[1]}`
    };
  }

  const vimeoMatch = trimmed.match(/vimeo\.com\/(?:channels\/(?:\w+\/)?|groups\/([^\/]*)\/videos\/|album\/(\d+)\/video\/|video\/|)(\d+)/i);
  if (vimeoMatch && vimeoMatch[3]) {
    return {
      platform: 'vimeo',
      id: vimeoMatch[3],
      thumbnail: '',
      embedUrl: `https://player.vimeo.com/video/${vimeoMatch[3]}`
    };
  }

  const tiktokMatch = trimmed.match(/tiktok\.com\/(?:@[^\/]+\/video\/|v\/)(\d+)/i);
  if (tiktokMatch) {
    return {
      platform: 'tiktok',
      id: tiktokMatch[1],
      thumbnail: '',
      embedUrl: `https://www.tiktok.com/embed/v2/${tiktokMatch[1]}`
    };
  }

  return {
    platform: 'generic',
    id: 'gen_' + Date.now(),
    thumbnail: '',
    embedUrl: trimmed
  };
}

// GET /api/videos
router.get('/', async (req, res) => {
  try {
    const { pool_id, category, age_band, search } = req.query;

    let query = `
      SELECT DISTINCT v.*
      FROM videos v
    `;
    const conditions = [];
    const args = [];

    if (pool_id) {
      query += ` JOIN video_pools vp ON v.id = vp.video_id`;
      conditions.push(`vp.pool_id = ?`);
      args.push(pool_id);
    }

    if (category) {
      conditions.push(`v.category_tags LIKE ?`);
      args.push(`%"${category}"%`);
    }

    if (search) {
      conditions.push(`(v.title LIKE ? OR v.author LIKE ?)`);
      args.push(`%${search}%`, `%${search}%`);
    }

    if (conditions.length > 0) {
      query += ` WHERE ` + conditions.join(' AND ');
    }

    query += ` ORDER BY v.created_at DESC`;

    const result = await db.execute({ sql: query, args });
    const videos = [];

    for (const row of result.rows) {
      // Fetch attached pools for this video
      const poolsRes = await db.execute({
        sql: `
          SELECT p.id, p.name, p.is_shared, p.is_personal
          FROM pools p
          JOIN video_pools vp ON p.id = vp.pool_id
          WHERE vp.video_id = ?
        `,
        args: [row.id]
      });

      let tags = [];
      try {
        tags = JSON.parse(row.category_tags || '[]');
      } catch (e) {
        tags = [];
      }

      videos.push({
        ...row,
        category_tags: tags,
        pools: poolsRes.rows
      });
    }

    res.json(videos);
  } catch (err) {
    console.error('Error fetching videos:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/videos
router.post('/', async (req, res) => {
  try {
    const auth = await authenticateRequest(req);
    const {
      url,
      title,
      thumbnail,
      duration,
      author,
      category_tags = [],
      target_pool_ids = ['pool_shared'],
      age_band_min = '0-2',
      age_band_max = '13-17'
    } = req.body;

    if (!url) {
      return res.status(400).json({ error: 'Video URL is required' });
    }

    const parsed = parseVideoDetails(url);
    let finalTitle = title;
    let finalThumbnail = thumbnail || parsed.thumbnail;
    let finalAuthor = author || 'Curated';
    let finalDuration = duration || '00:00';

    // Auto-fetch metadata if title is empty
    if (!finalTitle) {
      if (parsed.platform === 'youtube') {
        try {
          const resp = await fetch(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${parsed.id}&format=json`);
          if (resp.ok) {
            const data = await resp.json();
            finalTitle = data.title;
            finalAuthor = data.author_name || finalAuthor;
          }
        } catch (e) {}
      } else if (parsed.platform === 'vimeo') {
        try {
          const resp = await fetch(`https://vimeo.com/api/oembed.json?url=https://vimeo.com/${parsed.id}`);
          if (resp.ok) {
            const data = await resp.json();
            finalTitle = data.title;
            finalThumbnail = data.thumbnail_url || finalThumbnail;
            finalAuthor = data.author_name || finalAuthor;
          }
        } catch (e) {}
      }
    }

    finalTitle = finalTitle || `${parsed.platform.toUpperCase()} Video (${parsed.id})`;

    const videoId = 'vid_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);
    const tagsJson = JSON.stringify(category_tags);

    await db.execute({
      sql: `
        INSERT INTO videos (
          id, account_id, source_url, platform, platform_video_id,
          title, thumbnail, duration, author, category_tags,
          age_band_min, age_band_max, added_by_profile_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      args: [
        videoId,
        auth.account_id,
        url,
        parsed.platform,
        parsed.id,
        finalTitle,
        finalThumbnail,
        finalDuration,
        finalAuthor,
        tagsJson,
        age_band_min,
        age_band_max,
        auth.profile_id
      ]
    });

    // Attach to requested pools (or pool_shared if empty)
    const poolsToAttach = target_pool_ids.length > 0 ? target_pool_ids : ['pool_shared'];
    for (const poolId of poolsToAttach) {
      await db.execute({
        sql: `INSERT OR REPLACE INTO video_pools (video_id, pool_id) VALUES (?, ?)`,
        args: [videoId, poolId]
      });
    }

    res.status(201).json({
      message: 'Video added successfully to Tunza!',
      video: {
        id: videoId,
        title: finalTitle,
        source_url: url,
        platform: parsed.platform,
        thumbnail: finalThumbnail,
        category_tags,
        pools: poolsToAttach
      }
    });
  } catch (err) {
    console.error('Error adding video:', err);
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/videos/:id
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { title, category_tags, target_pool_ids, age_band_min, age_band_max } = req.body;

    const updates = [];
    const args = [];

    if (title !== undefined) {
      updates.push(`title = ?`);
      args.push(title);
    }
    if (category_tags !== undefined) {
      updates.push(`category_tags = ?`);
      args.push(JSON.stringify(category_tags));
    }
    if (age_band_min !== undefined) {
      updates.push(`age_band_min = ?`);
      args.push(age_band_min);
    }
    if (age_band_max !== undefined) {
      updates.push(`age_band_max = ?`);
      args.push(age_band_max);
    }

    if (updates.length > 0) {
      args.push(id);
      await db.execute({
        sql: `UPDATE videos SET ${updates.join(', ')} WHERE id = ?`,
        args
      });
    }

    if (target_pool_ids && Array.isArray(target_pool_ids)) {
      // Re-link pools
      await db.execute({
        sql: `DELETE FROM video_pools WHERE video_id = ?`,
        args: [id]
      });

      for (const poolId of target_pool_ids) {
        await db.execute({
          sql: `INSERT OR REPLACE INTO video_pools (video_id, pool_id) VALUES (?, ?)`,
          args: [id, poolId]
        });
      }
    }

    res.json({ message: 'Video updated successfully' });
  } catch (err) {
    console.error('Error updating video:', err);
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/videos/:id
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await db.execute({
      sql: `DELETE FROM video_pools WHERE video_id = ?`,
      args: [id]
    });
    await db.execute({
      sql: `DELETE FROM videos WHERE id = ?`,
      args: [id]
    });
    res.json({ message: 'Video deleted from Tunza' });
  } catch (err) {
    console.error('Error deleting video:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
