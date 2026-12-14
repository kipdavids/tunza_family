/**
 * Facebook video helpers.
 *
 * Facebook has no public oEmbed endpoint, so metadata is harvested from the
 * public og: meta tags. The `facebookexternalhit` user agent is what Facebook
 * serves link previews to, which reliably includes og:title / og:image even
 * when the normal page is login-gated.
 *
 * Playback uses the official Video plugin, which is embeddable:
 *   https://www.facebook.com/plugins/video.php?href=<encoded video url>
 */

const FACEBOOK_HOST = /(^|\.)(facebook\.com|fb\.watch)$/i;

function isFacebookUrl(url) {
  if (!url) return false;
  try {
    const host = new URL(String(url)).hostname;
    return FACEBOOK_HOST.test(host);
  } catch (_) {
    return /(?:facebook\.com|fb\.watch)\//i.test(String(url));
  }
}

function extractFacebookId(url) {
  const value = String(url || '');
  const match = value.match(
    /(?:\/reel\/|\/videos\/|video\.php\?v=|[?&]v=|\/watch\/?\?v=)(\d{6,})/i
  );
  return match ? match[1] : '';
}

function isReel(url) {
  return /\/reel\//i.test(String(url || ''));
}

/** Canonical, login-free form of the video URL. */
function canonicalFacebookUrl(url, id) {
  if (isReel(url)) return `https://www.facebook.com/reel/${id}`;
  return `https://www.facebook.com/video.php?v=${id}`;
}

function facebookEmbedUrl(url, id) {
  const href = canonicalFacebookUrl(url, id);
  // NOTE: FB's official embed uses the bare `autoplay=1` token.
  return (
    'https://www.facebook.com/plugins/video.php?href=' +
    encodeURIComponent(href) +
    '&show_text=false&autoplay=1&width=640'
  );
}

function decodeEntities(value) {
  return String(value || '')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      try { return String.fromCodePoint(Number.parseInt(hex, 16)); } catch (_) { return ''; }
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      try { return String.fromCodePoint(Number(dec)); } catch (_) { return ''; }
    })
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

function metaContent(html, property) {
  const wanted = String(property || '').toLowerCase();
  const tags = String(html || '').match(/<meta\b[^>]*>/gi) || [];
  for (const tag of tags) {
    const prop = tag.match(/\bproperty\s*=\s*["']([^"']+)["']/i);
    const content = tag.match(/\bcontent\s*=\s*["']([^"']*)["']/i);
    if (prop && content && prop[1].toLowerCase() === wanted) {
      return decodeEntities(content[1]);
    }
  }
  return '';
}

function cleanTitle(value) {
  return decodeEntities(value)
    .replace(/\s*#[\w]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function deriveTitle(ogTitle, ogDescription) {
  const description = (ogDescription || '').split('\n').map(cleanTitle).find(Boolean);
  if (description) return description;

  const parts = (ogTitle || '').split('|').map((part) => part.trim()).filter(Boolean);
  if (parts.length > 1) return cleanTitle(parts[1]);
  return cleanTitle(parts[0] || '');
}

function deriveAuthor(ogTitle) {
  const parts = (ogTitle || '').split('|').map((part) => part.trim()).filter(Boolean);
  return parts.length > 1 ? cleanTitle(parts[parts.length - 1]) : '';
}

/**
 * Best-effort metadata for a public Facebook video/reel.
 * Never throws: callers can always fall back to a placeholder.
 */
async function fetchFacebookMetadata(url, id = '') {
  const videoId = String(id || extractFacebookId(url) || '').trim();
  const fallback = {
    platform: 'facebook',
    platform_video_id: videoId,
    title: '',
    thumbnail: '',
    duration: '00:00',
    author: 'Facebook',
    source_url: url
  };
  // The id is interpolated into a URL: accept digits only (no path traversal).
  if (!/^\d+$/.test(videoId)) return fallback;

  try {
    const target = canonicalFacebookUrl(url, videoId);
    const response = await fetch(target, {
      headers: {
        'user-agent': 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
        'accept-language': 'en-US,en;q=0.9'
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(8000)
    });
    if (!response.ok) return fallback;
    // Refuse a redirect that left Facebook's own hosts.
    try {
      if (!FACEBOOK_HOST.test(new URL(response.url).hostname)) return fallback;
    } catch (_) {
      return fallback;
    }

    const html = await response.text();
    const ogTitle = metaContent(html, 'og:title');
    const ogDescription = metaContent(html, 'og:description');
    const ogImage = metaContent(html, 'og:image');

    return {
      platform: 'facebook',
      platform_video_id: videoId,
      title: deriveTitle(ogTitle, ogDescription) || `Facebook Video (${videoId})`,
      thumbnail: ogImage || '',
      duration: '00:00',
      author: deriveAuthor(ogTitle) || 'Facebook',
      source_url: target
    };
  } catch (err) {
    return fallback;
  }
}

module.exports = {
  isFacebookUrl,
  extractFacebookId,
  canonicalFacebookUrl,
  facebookEmbedUrl,
  fetchFacebookMetadata
};
