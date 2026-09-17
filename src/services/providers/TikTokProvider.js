import { VideoProvider } from './VideoProvider';

export class TikTokProvider extends VideoProvider {
  name = 'tiktok';

  matchUrl(url) {
    if (!url) return false;
    return /tiktok\.com\/(?:@[^\/]+\/video\/|v\/)(\d+)/i.test(url);
  }

  extractId(url) {
    if (!url) return '';
    const match = url.match(/tiktok\.com\/(?:@[^\/]+\/video\/|v\/)(\d+)/i);
    return match ? match[1] : '';
  }

  async fetchMetadata(idOrUrl) {
    try {
      const resp = await fetch(`https://www.tiktok.com/oembed?url=${encodeURIComponent(idOrUrl)}`);
      if (resp.ok) {
        const data = await resp.json();
        return {
          title: data.title || 'TikTok Video',
          thumbnail: data.thumbnail_url || '',
          duration: '00:30',
          author: data.author_name || 'TikTok Creator'
        };
      }
    } catch (e) {
      console.warn('TikTok oEmbed failed:', e);
    }

    const id = this.extractId(idOrUrl) || idOrUrl;
    return {
      title: `TikTok Video (${id})`,
      thumbnail: '',
      duration: '00:30',
      author: 'TikTok Creator'
    };
  }

  getEmbedUrl(id, options = {}) {
    return `https://www.tiktok.com/embed/v2/${id}`;
  }
}
