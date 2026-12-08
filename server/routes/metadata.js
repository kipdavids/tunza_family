const express = require('express');
const router = express.Router();
const {
  isFacebookUrl,
  extractFacebookId,
  fetchFacebookMetadata
} = require('../lib/facebook');

// Helper to extract video ID and platform from URL
function detectPlatform(url) {
  if (!url) return null;
  const trimmed = url.trim();

  // YouTube
  // Matches: youtube.com/watch?v=..., youtu.be/..., youtube.com/shorts/..., youtube.com/embed/...
  const ytMatch = trimmed.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/i);
  if (ytMatch) {
    return { platform: 'youtube', id: ytMatch[1] };
  }

  // Vimeo
  // Matches: vimeo.com/123456789
  const vimeoMatch = trimmed.match(/vimeo\.com\/(?:channels\/(?:\w+\/)?|groups\/([^\/]*)\/videos\/|album\/(\d+)\/video\/|video\/|)(\d+)/i);
  if (vimeoMatch && vimeoMatch[3]) {
    return { platform: 'vimeo', id: vimeoMatch[3] };
  }

  // TikTok
  const tiktokMatch = trimmed.match(/tiktok\.com\/(?:@[^\/]+\/video\/|v\/)(\d+)/i);
  if (tiktokMatch) {
    return { platform: 'tiktok', id: tiktokMatch[1] };
  }

  // Facebook reel / video / watch
  if (isFacebookUrl(trimmed)) {
    const fbId = extractFacebookId(trimmed);
    if (fbId) {
      return { platform: 'facebook', id: fbId };
    }
  }

  return { platform: 'generic', id: trimmed };
}

router.get('/', async (req, res) => {
  const { url } = req.query;
  if (!url) {
    return res.status(400).json({ error: 'Missing required query param: url' });
  }

  const detected = detectPlatform(url);
  if (!detected) {
    return res.status(400).json({ error: 'Unsupported video platform' });
  }

  try {
    if (detected.platform === 'youtube') {
      const oembedUrl = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${detected.id}&format=json`;
      const response = await fetch(oembedUrl);
      if (!response.ok) {
        // Fallback if oembed fails
        return res.json({
          platform: 'youtube',
          platform_video_id: detected.id,
          title: 'YouTube Video (' + detected.id + ')',
          thumbnail: `https://img.youtube.com/vi/${detected.id}/hqdefault.jpg`,
          duration: '00:00',
          author: 'YouTube Creator',
          source_url: `https://www.youtube.com/watch?v=${detected.id}`
        });
      }
      const data = await response.json();
      return res.json({
        platform: 'youtube',
        platform_video_id: detected.id,
        title: data.title || 'YouTube Video',
        thumbnail: `https://img.youtube.com/vi/${detected.id}/hqdefault.jpg`,
        duration: '00:00',
        author: data.author_name || 'YouTube Creator',
        source_url: `https://www.youtube.com/watch?v=${detected.id}`
      });
    }

    if (detected.platform === 'vimeo') {
      const oembedUrl = `https://vimeo.com/api/oembed.json?url=https://vimeo.com/${detected.id}`;
      const response = await fetch(oembedUrl);
      if (response.ok) {
        const data = await response.json();
        const minutes = Math.floor((data.duration || 0) / 60);
        const seconds = (data.duration || 0) % 60;
        const formattedDuration = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
        return res.json({
          platform: 'vimeo',
          platform_video_id: detected.id,
          title: data.title || 'Vimeo Video',
          thumbnail: data.thumbnail_url || '',
          duration: formattedDuration,
          author: data.author_name || 'Vimeo Creator',
          source_url: `https://vimeo.com/${detected.id}`
        });
      }
    }

    if (detected.platform === 'tiktok') {
      const oembedUrl = `https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`;
      const response = await fetch(oembedUrl);
      if (response.ok) {
        const data = await response.json();
        return res.json({
          platform: 'tiktok',
          platform_video_id: detected.id,
          title: data.title || 'TikTok Video',
          thumbnail: data.thumbnail_url || '',
          duration: '00:30',
          author: data.author_name || 'TikTok Creator',
          source_url: url
        });
      }
    }

    // Facebook: no oEmbed, harvest public og: tags
    if (detected.platform === 'facebook') {
      const meta = await fetchFacebookMetadata(url, detected.id);
      return res.json({
        ...meta,
        title: meta.title || 'Facebook Video',
        author: meta.author || 'Facebook',
        source_url: meta.source_url || url
      });
    }

    // Generic fallback
    return res.json({
      platform: detected.platform,
      platform_video_id: detected.id,
      title: 'Video Link',
      thumbnail: '',
      duration: '00:00',
      author: 'Curated Video',
      source_url: url
    });
  } catch (err) {
    console.error('Metadata fetch error:', err);
    return res.json({
      platform: detected.platform,
      platform_video_id: detected.id,
      title: 'Video Link',
      thumbnail: detected.platform === 'youtube' ? `https://img.youtube.com/vi/${detected.id}/hqdefault.jpg` : '',
      duration: '00:00',
      author: 'Tunza Video',
      source_url: url
    });
  }
});

module.exports = router;
