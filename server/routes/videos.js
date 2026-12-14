const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const { db } = require('../db');
const {
  isFacebookUrl,
  extractFacebookId,
  facebookEmbedUrl,
  fetchFacebookMetadata
} = require('../lib/facebook');

// Resolve account scope from a verified session or a scoped extension token.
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

  const profileId = req.session?.profile_id || null;
  return {
    account_id: req.session?.account_id || null,
    profile_id: profileId
  };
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

  if (isFacebookUrl(trimmed)) {
    const fbId = extractFacebookId(trimmed);
    if (fbId) {
      return {
        platform: 'facebook',
        id: fbId,
        thumbnail: '',
        embedUrl: facebookEmbedUrl(trimmed, fbId)
      };
    }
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
    const { category, search, profile_id } = req.query;
    const auth = await authenticateRequest(req);
    const accountId = auth.account_id;
    if (!accountId) return res.status(401).json({ error: 'Sign in to view this family library.' });
    if (req.session?.role === 'kid') {
      const childProfile = await db.execute({ sql: `SELECT id FROM profiles WHERE id = ? AND account_id = ? AND type = 'child'`, args: [req.session.profile_id, accountId] });
      if (!childProfile.rows.length) return res.status(403).json({ error: 'Child profile is no longer available.' });
    }

    let query = `
      SELECT DISTINCT v.*
      FROM videos v
    `;
    const conditions = [];
    const args = [];

    conditions.push(`v.account_id = ?`);
    args.push(accountId);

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
      let tags = [];
      try {
        tags = JSON.parse(row.category_tags || '[]');
      } catch (e) {
        tags = [];
      }

      videos.push({
        ...row,
        category_tags: tags,
        pools: []
      });
    }

    const feedProfileId = req.session?.role === 'kid' ? req.session.profile_id : profile_id;
    if (req.session?.role === 'kid' && !feedProfileId) return res.status(403).json({ error: 'Child profile is no longer available.' });
    if (feedProfileId) {
      const profileRes = await db.execute({
        sql: `SELECT age_band, preferences FROM profiles WHERE id = ? AND account_id = ? AND type = 'child'`,
        args: [feedProfileId, accountId]
      });
      if (!profileRes.rows.length) return res.status(403).json({ error: 'Child profile is no longer available.' });
      let preferences = {};
      try {
        const raw = profileRes.rows[0].preferences;
        preferences = typeof raw === 'string' ? JSON.parse(raw || '{}') : (raw || {});
      } catch (_) {}
      const categoryRows = await db.execute({
        sql: `SELECT id, slug, name FROM categories WHERE account_id = ? OR is_system = 1`,
        args: [accountId]
      });
      const tagAliases = new Map();
      for (const category of categoryRows.rows) {
        const slug = String(category.slug || category.name || '').trim().toLowerCase().replace(/\s+/g, '-');
        tagAliases.set(String(category.id).toLowerCase(), slug);
        tagAliases.set(String(category.name || '').trim().toLowerCase(), slug);
        tagAliases.set(slug, slug);
      }
      const normalizeTag = (tag) => {
        const raw = String(tag || '').trim().toLowerCase();
        return tagAliases.get(raw) || raw.replace(/\s+/g, '-');
      };
      const wantedTags = Array.isArray(preferences.tags) ? preferences.tags.map(normalizeTag) : [];
      const bandBounds = (value) => {
        const text = String(value || '');
        const match = text.match(/(\d+)\s*(?:-|–|\+)?\s*(\d+)?/);
        if (!match) return null;
        const min = Number(match[1]);
        const max = text.includes('+') ? Infinity : (match[2] ? Number(match[2]) : min);
        return { min, max };
      };
      const childRange = bandBounds(profileRes.rows[0].age_band);
      const safeVideos = videos.filter(video => {
        // Parent-only videos never appear in a child's feed, even when no
        // specific parent profile was chosen.
        if (String(video.target_audience || '').toLowerCase() === 'adult') return false;
        const tags = (video.category_tags || []).map(normalizeTag);
        const explicitlyAssigned = video.target_profile_id === feedProfileId;
        const tagsMatch = explicitlyAssigned || tags.length === 0 || wantedTags.length === 0 || wantedTags.some(tag => tags.includes(tag));
        const videoMin = bandBounds(video.age_band_min);
        const videoMax = bandBounds(video.age_band_max);
        const ageMatch = !childRange || !videoMin || !videoMax || (childRange.max >= videoMin.min && childRange.min <= videoMax.max);
        const profileMatch = !video.target_profile_id || explicitlyAssigned;
        return profileMatch && tagsMatch && ageMatch;
      });
      return res.json(safeVideos);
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
    if (!auth.account_id || req.session?.role === 'kid') return res.status(401).json({ error: 'A signed-in parent is required to add videos.' });
    const {
      url,
      title,
      thumbnail,
      duration,
      author,
      category_tags = [],
      age_band_min = '0-2',
      age_band_max = '13-17',
      profile_id,
      target_profile_id,
      target_audience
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
      } else if (parsed.platform === 'facebook' && (!finalTitle || !finalThumbnail)) {
        try {
          const meta = await fetchFacebookMetadata(url, parsed.id);
          finalTitle = finalTitle || meta.title;
          finalThumbnail = finalThumbnail || meta.thumbnail;
          if (!author && meta.author) finalAuthor = meta.author;
        } catch (e) {}
      }
    }

    finalTitle = finalTitle || `${parsed.platform.toUpperCase()} Video (${parsed.id})`;

    let accountId = auth.account_id;
    if (!accountId) return res.status(400).json({ error: 'Account context is required to add a video' });
    // Validate account exists
    const accCheck = await db.execute({
      sql: `SELECT id FROM accounts WHERE id = ?`,
      args: [accountId]
    });
    if (accCheck.rows.length === 0) {
      return res.status(400).json({ error: 'Unknown account for this device. Sign in again.' });
    }

    const requestedTargetProfileId = target_profile_id !== undefined ? target_profile_id : profile_id;
    const targetProfileId = requestedTargetProfileId && requestedTargetProfileId !== 'all'
      ? String(requestedTargetProfileId)
      : null;
    let targetProfileType = null;
    if (targetProfileId) {
      const targetProfile = await db.execute({
        sql: `SELECT id, type FROM profiles WHERE id = ? AND account_id = ?`,
        args: [targetProfileId, accountId]
      });
      if (!targetProfile.rows.length) return res.status(400).json({ error: 'Choose a profile in this family.' });
      targetProfileType = targetProfile.rows[0].type;
    }
    // The chosen profile decides the audience; an explicit audience covers
    // "all parents" / "all kids" where no single profile is selected.
    const requestedAudience = String(target_audience || '').toLowerCase();
    const audience = targetProfileType
      ? (targetProfileType === 'adult' ? 'adult' : 'kid')
      : (['kid', 'adult', 'all'].includes(requestedAudience) ? requestedAudience : 'all');

    const videoId = 'vid_' + Date.now() + '_' + crypto.randomBytes(3).toString('hex');
    const tagsJson = JSON.stringify(category_tags);

    await db.execute({
      sql: `
        INSERT INTO videos (
          id, account_id, source_url, platform, platform_video_id,
          title, thumbnail, duration, author, category_tags,
          age_band_min, age_band_max, target_profile_id, target_audience, added_by_profile_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      args: [
        videoId,
        accountId,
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
        targetProfileId,
        audience,
        auth.profile_id
      ]
    });

    res.status(201).json({
      message: 'Video added successfully to Tunza!',
      video: {
        id: videoId,
        title: finalTitle,
        source_url: url,
        platform: parsed.platform,
        thumbnail: finalThumbnail,
        category_tags,
        target_profile_id: targetProfileId,
        target_audience: audience,
        pools: []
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
    const auth = await authenticateRequest(req);
    if (!auth.account_id || req.session?.role === 'kid') return res.status(401).json({ error: 'A signed-in parent is required to update this family library.' });
    const { id } = req.params;
    const { title, author, thumbnail, category_tags, age_band_min, age_band_max, added_by_profile_id, target_profile_id, target_audience } = req.body;

    let resolvedAudience;
    if (target_profile_id) {
      const targetProfile = await db.execute({
        sql: `SELECT id, type FROM profiles WHERE id = ? AND account_id = ?`,
        args: [target_profile_id, auth.account_id]
      });
      if (!targetProfile.rows.length) return res.status(400).json({ error: 'Choose a profile in this family.' });
      resolvedAudience = targetProfile.rows[0].type === 'adult' ? 'adult' : 'kid';
    }

    const updates = [];
    const args = [];

    if (title !== undefined) {
      updates.push(`title = ?`);
      args.push(title);
    }
    if (author !== undefined) {
      updates.push(`author = ?`);
      args.push(author);
    }
    if (thumbnail !== undefined) {
      updates.push(`thumbnail = ?`);
      args.push(thumbnail);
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
    // Persist which profile the editor targeted, so the modal can restore it.
    if (added_by_profile_id !== undefined) {
      updates.push(`added_by_profile_id = ?`);
      args.push(added_by_profile_id || null);
    }
    if (target_profile_id !== undefined) {
      updates.push(`target_profile_id = ?`);
      args.push(target_profile_id || null);
    }
    // Keep the audience in sync with the chosen profile. When the target is
    // cleared ("All kids"/"All parents") the explicit audience decides.
    const audienceToSave = target_profile_id
      ? resolvedAudience
      : (target_profile_id !== undefined || target_audience !== undefined
        ? (['kid', 'adult', 'all'].includes(String(target_audience || '').toLowerCase())
          ? String(target_audience).toLowerCase()
          : (target_profile_id !== undefined ? 'all' : undefined))
        : undefined);
    if (audienceToSave !== undefined) {
      updates.push(`target_audience = ?`);
      args.push(audienceToSave);
    }

    if (updates.length > 0) {
      args.push(id, auth.account_id);
      await db.execute({
        sql: `UPDATE videos SET ${updates.join(', ')} WHERE id = ? AND account_id = ?`,
        args
      });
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
    const auth = await authenticateRequest(req);
    const accountId = auth.account_id;
    if (!accountId || req.session?.role === 'kid') return res.status(401).json({ error: 'A signed-in parent is required to remove videos.' });
    const own = await db.execute({ sql: `SELECT id FROM videos WHERE id = ? AND account_id = ?`, args: [id, accountId] });
    if (own.rows.length === 0) return res.status(404).json({ error: 'Video not found' });

    await db.execute({
      sql: `DELETE FROM video_pools WHERE video_id = ?`,
      args: [id]
    });
    await db.execute({
      sql: `DELETE FROM videos WHERE id = ? AND account_id = ?`,
      args: [id, accountId]
    });
    res.json({ message: 'Video deleted from Tunza' });
  } catch (err) {
    console.error('Error deleting video:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

