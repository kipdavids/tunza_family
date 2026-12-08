import { VideoProvider } from './VideoProvider';
import { api } from '../api';

/**
 * Facebook video / reel provider.
 *
 * Facebook does not expose a public oEmbed API, so metadata is resolved by the
 * Tunza API (which reads the public og: tags). Playback uses Facebook's official
 * video plugin, which can be embedded without an SDK.
 */
export class FacebookProvider extends VideoProvider {
  name = 'facebook';

  matchUrl(url) {
    if (!url) return false;
    return /(^|\.)facebook\.com\//i.test(url) || /^https?:\/\/fb\.watch\//i.test(url);
  }

  extractId(url) {
    const match = String(url || '').match(
      /(?:\/reel\/|\/videos\/|video\.php\?v=|[?&]v=|\/watch\/?\?v=)(\d{6,})/i
    );
    return match ? match[1] : '';
  }

  async fetchMetadata(idOrUrl) {
    const url = idOrUrl;
    try {
      const data = await api.getMetadata(url);
      if (data && (data.title || data.thumbnail)) {
        return {
          title: data.title || '',
          thumbnail: data.thumbnail || '',
          duration: data.duration || '00:00',
          author: data.author || 'Facebook'
        };
      }
    } catch (e) {
      // Fall through to the empty preview; the share sheet title is used.
    }

    return {
      title: '',
      thumbnail: '',
      duration: '00:00',
      author: 'Facebook'
    };
  }

  getEmbedUrl(id, options = {}) {
    const videoId = String(id || '');
    const autoplay = options.autoplay === false ? '0' : '1';
    const href = `https://www.facebook.com/video.php?v=${videoId}`;
    return (
      'https://www.facebook.com/plugins/video.php?href=' +
      encodeURIComponent(href) +
      `&show_text=false&autoplay=${autoplay}&width=640`
    );
  }
}
