const dns = require('dns');
dns.setDefaultResultOrder('ipv4first');

async function test() {
  try {
    const handle = 'scishowkids';
    const url = `https://www.youtube.com/@${handle}/videos`;
    const r = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9'
      }
    });
    const html = await r.text();
    const dataMatch = html.match(/var ytInitialData = ({.*?});<\/script>/s) || html.match(/window\["ytInitialData"\] = ({.*?});<\/script>/s);
    if (dataMatch) {
      const json = JSON.parse(dataMatch[1]);
      
      const videos = [];
      const seenIds = new Set();
      function traverse(o) {
        if (!o || typeof o !== 'object') return;
        if (o.videoId && (o.title || o.headline)) {
          if (!seenIds.has(o.videoId)) {
            seenIds.add(o.videoId);
            const title = o.title?.runs?.[0]?.text || o.title?.simpleText || o.headline?.simpleText;
            const duration = o.lengthText?.simpleText || (o.thumbnailOverlays?.[0]?.thumbnailOverlayTimeStatusRenderer?.text?.simpleText) || '';
            if (title) {
              videos.push({
                id: o.videoId,
                title,
                duration: duration || 'Video',
                format: duration && duration.length <= 4 && parseInt(duration.split(':')[0]) < 1 ? 'Short' : 'Video'
              });
            }
          }
        }
        for (const k in o) traverse(o[k]);
      }
      traverse(json);
      console.log('Total videos extracted from /videos:', videos.length);
      console.log('Sample videos:', videos.slice(0, 5));
    }
  } catch (err) {
    console.error('Error:', err);
  }
}

test();
