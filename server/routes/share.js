const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const { db } = require('../db');

function extractYouTubeId(url) {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = String(url).match(regExp);
  return (match && match[2].length === 11) ? match[2] : null;
}

function generateToken() {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  let token = 'tz_';
  for (let i = 0; i < 6; i++) {
    token += chars.charAt(crypto.randomInt(chars.length));
  }
  return token;
}

// POST /api/share/create - Create a real, unique shareable Tunza link
router.post('/create', async (req, res) => {
  try {
    const { url, duration_type = 'guest_1h', created_by_name = 'A Tunza Parent' } = req.body;

    if (!url) {
      return res.status(400).json({ error: 'Video URL is required' });
    }

    const videoId = extractYouTubeId(url);
    if (!videoId) {
      return res.status(400).json({ error: 'Please enter a valid YouTube video link.' });
    }

    // Attempt to fetch real metadata via YouTube oEmbed
    let title = 'Clean YouTube Video';
    let author = 'YouTube Creator';
    let thumbnail = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;

    try {
      const oembedRes = await fetch(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`);
      if (oembedRes.ok) {
        const oembedData = await oembedRes.json();
        title = oembedData.title || title;
        author = oembedData.author_name || author;
        thumbnail = oembedData.thumbnail_url || thumbnail;
      }
    } catch (e) {
      // Fallback to default thumbnail and generic title
    }

    // Calculate expiration
    let expiresAt = null;
    if (duration_type === 'guest_1h') {
      expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    } else if (duration_type === 'user_24h') {
      expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    } // 'permanent' leaves expiresAt as null

    const token = generateToken();
    const id = 'sh_' + Date.now() + '_' + crypto.randomBytes(3).toString('hex');

    await db.execute({
      sql: `
        INSERT INTO shared_links
        (id, token, video_url, platform, platform_video_id, title, thumbnail, author, created_by_name, expires_at, duration_type)
        VALUES (?, ?, ?, 'youtube', ?, ?, ?, ?, ?, ?, ?)
      `,
      args: [id, token, url, videoId, title, thumbnail, author, created_by_name, expiresAt, duration_type]
    });

    res.json({
      success: true,
      token,
      share_path: `#/watch?s=${token}`,
      video: {
        id,
        platform_video_id: videoId,
        title,
        thumbnail,
        author,
        expires_at: expiresAt,
        duration_type
      }
    });
  } catch (err) {
    console.error('Error creating share link:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/share/:token - Retrieve video and check expiration
router.get('/:token', async (req, res) => {
  try {
    const { token } = req.params;

    const result = await db.execute({
      sql: `SELECT * FROM shared_links WHERE token = ?`,
      args: [token]
    });

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Share link not found.' });
    }

    const row = result.rows[0];

    // Check expiration
    let isExpired = false;
    if (row.expires_at) {
      const expiryDate = new Date(row.expires_at);
      if (expiryDate < new Date()) {
        isExpired = true;
      }
    }

    if (isExpired) {
      return res.json({
        is_expired: true,
        title: row.title,
        thumbnail: row.thumbnail,
        message: 'This safe link expired after 1 hour. Create a free Tunza account to generate 24-hour links or keep videos permanently.'
      });
    }

    // Increment view count asynchronously
    db.execute({
      sql: `UPDATE shared_links SET view_count = view_count + 1 WHERE token = ?`,
      args: [token]
    }).catch(() => {});

    res.json({
      is_expired: false,
      token: row.token,
      video_url: row.video_url,
      platform: row.platform,
      platform_video_id: row.platform_video_id,
      title: row.title,
      thumbnail: row.thumbnail,
      author: row.author,
      created_by_name: row.created_by_name,
      expires_at: row.expires_at,
      duration_type: row.duration_type
    });
  } catch (err) {
    console.error('Error fetching share link:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
