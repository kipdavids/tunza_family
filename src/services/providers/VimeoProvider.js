import { VideoProvider } from './VideoProvider';

export class VimeoProvider extends VideoProvider {
  name = 'vimeo';

  matchUrl(url) {
    if (!url) return false;
    return /vimeo\.com\/(?:channels\/(?:\w+\/)?|groups\/([^\/]*)\/videos\/|album\/(\d+)\/video\/|video\/|)(\d+)/i.test(url);
  }

  extractId(url) {
    if (!url) return '';
    const match = url.match(/vimeo\.com\/(?:channels\/(?:\w+\/)?|groups\/([^\/]*)\/videos\/|album\/(\d+)\/video\/|video\/|)(\d+)/i);
    return match && match[3] ? match[3] : '';
  }

  async fetchMetadata(idOrUrl) {
    const id = this.extractId(idOrUrl) || idOrUrl;
    try {
      const resp = await fetch(`https://vimeo.com/api/oembed.json?url=https://vimeo.com/${id}`);
      if (resp.ok) {
        const data = await resp.json();
        const minutes = Math.floor((data.duration || 0) / 60);
        const seconds = (data.duration || 0) % 60;
        const formattedDuration = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
        return {
          title: data.title || 'Vimeo Video',
          thumbnail: data.thumbnail_url || '',
          duration: formattedDuration,
          author: data.author_name || 'Vimeo Creator'
        };
      }
    } catch (e) {
      console.warn('Vimeo oEmbed fetch failed:', e);
    }

    return {
      title: `Vimeo Video (${id})`,
      thumbnail: '',
      duration: '00:00',
      author: 'Vimeo Creator'
    };
  }

  getEmbedUrl(id, options = {}) {
    const autoplay = options.autoplay ? '1' : '0';
    const loop = options.loop ? '1' : '0';
    return `https://player.vimeo.com/video/${id}?autoplay=${autoplay}&loop=${loop}&title=0&byline=0&portrait=0&badge=0&autopause=0`;
  }
}
