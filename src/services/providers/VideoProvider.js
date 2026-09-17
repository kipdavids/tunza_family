/**
 * Abstract base class for Video Providers (§5 of Tunza Spec)
 */
export class VideoProvider {
  /**
   * Check if a URL belongs to this provider
   * @param {string} url 
   * @returns {boolean}
   */
  matchUrl(url) {
    throw new Error('matchUrl must be implemented');
  }

  /**
   * Extract unique video ID from URL
   * @param {string} url 
   * @returns {string}
   */
  extractId(url) {
    throw new Error('extractId must be implemented');
  }

  /**
   * Fetch metadata preview (title, thumbnail, duration, author)
   * @param {string} idOrUrl 
   * @returns {Promise<{ title: string, thumbnail: string, duration: string, author: string }>}
   */
  async fetchMetadata(idOrUrl) {
    throw new Error('fetchMetadata must be implemented');
  }

  /**
   * Generate clean distraction-free embed URL
   * @param {string} id 
   * @param {object} options 
   * @returns {string}
   */
  getEmbedUrl(id, options = {}) {
    throw new Error('getEmbedUrl must be implemented');
  }
}
