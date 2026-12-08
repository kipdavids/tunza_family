import { YouTubeProvider } from './YouTubeProvider';
import { VimeoProvider } from './VimeoProvider';
import { TikTokProvider } from './TikTokProvider';
import { FacebookProvider } from './FacebookProvider';

class GenericProvider {
  name = 'generic';
  matchUrl() { return true; }
  extractId(url) { return url; }
  async fetchMetadata(url) {
    return {
      title: 'Curated Video',
      thumbnail: '',
      duration: '00:00',
      author: 'Web Source'
    };
  }
  getEmbedUrl(url) {
    return url;
  }
}

export class ProviderRegistry {
  constructor() {
    this.providers = [
      new YouTubeProvider(),
      new VimeoProvider(),
      new TikTokProvider(),
      new FacebookProvider(),
      new GenericProvider()
    ];
  }

  /**
   * Find the matching provider for a given URL
   * @param {string} url 
   * @returns {import('./VideoProvider').VideoProvider}
   */
  getProviderForUrl(url) {
    if (!url) return this.providers[this.providers.length - 1];
    for (const provider of this.providers) {
      if (provider.matchUrl(url)) {
        return provider;
      }
    }
    return this.providers[this.providers.length - 1];
  }

  /**
   * Resolve platform, id, and preview metadata for any URL
   * @param {string} url 
   */
  async resolve(url) {
    const provider = this.getProviderForUrl(url);
    const id = provider.extractId(url);
    const metadata = await provider.fetchMetadata(url);
    return {
      platform: provider.name,
      platform_video_id: id,
      ...metadata,
      source_url: url
    };
  }
}

export const providerRegistry = new ProviderRegistry();
