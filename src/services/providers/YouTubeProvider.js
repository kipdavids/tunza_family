import { VideoProvider } from './VideoProvider';

export class YouTubeProvider extends VideoProvider {
  name = 'youtube';

  matchUrl(url) {
    if (!url) return false;
    return /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)[a-zA-Z0-9_-]{11}/i.test(url);
  }

  extractId(url) {
    if (!url) return '';
    const match = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/i);
    return match ? match[1] : '';
  }

  async fetchMetadata(idOrUrl) {
    const id = this.extractId(idOrUrl) || idOrUrl;
    const standardUrl = `https://www.youtube.com/watch?v=${id}`;

    try {
      const resp = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(standardUrl)}&format=json`);
      if (resp.ok) {
        const data = await resp.json();
        return {
          title: data.title || 'YouTube Video',
          thumbnail: `https://img.youtube.com/vi/${id}/hqdefault.jpg`,
          duration: '00:00',
          author: data.author_name || 'YouTube Creator'
        };
      }
    } catch (e) {
      console.warn('Direct YouTube oEmbed failed, using fallback thumbnail:', e);
    }

    return {
      title: `YouTube Video (${id})`,
      thumbnail: `https://img.youtube.com/vi/${id}/hqdefault.jpg`,
      duration: '00:00',
      author: 'YouTube Creator'
    };
  }

  getEmbedUrl(id, options = {}) {
    const autoplay = options.autoplay ? '1' : '0';
    const loop = options.loop ? `1&playlist=${id}` : '0';
    // Strict privacy-enhanced distraction-free embed
    return `https://www.youtube-nocookie.com/embed/${id}?autoplay=${autoplay}&rel=0&modestbranding=1&controls=1&iv_load_policy=3&fs=1&playsinline=1&loop=${loop}`;
  }
}
