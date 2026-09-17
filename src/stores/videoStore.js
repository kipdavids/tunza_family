import { defineStore } from 'pinia';
import { api } from '../services/api';

export const useVideoStore = defineStore('videos', {
  state: () => ({
    videos: [],
    activeVideo: null,
    isPlaying: false,
    selectedCategory: 'all',
    searchQuery: '',
    loading: false,
    error: null,
  }),

  getters: {
    filteredVideos: (state) => {
      let list = state.videos;
      if (state.selectedCategory && state.selectedCategory !== 'all') {
        list = list.filter(v => (v.category_tags || []).includes(state.selectedCategory));
      }
      if (state.searchQuery && state.searchQuery.trim()) {
        const q = state.searchQuery.toLowerCase();
        list = list.filter(v =>
          (v.title || '').toLowerCase().includes(q) ||
          (v.author || '').toLowerCase().includes(q)
        );
      }
      return list;
    }
  },

  actions: {
    async fetchVideos(params = {}) {
      this.loading = true;
      try {
        this.videos = await api.getVideos(params);
      } catch (err) {
        this.error = err.message;
      } finally {
        this.loading = false;
      }
    },

    playVideo(video) {
      this.activeVideo = video;
      this.isPlaying = true;
    },

    closePlayer() {
      this.activeVideo = null;
      this.isPlaying = false;
    },

    playNextVideo() {
      if (!this.activeVideo || this.videos.length <= 1) return;
      const currentIndex = this.videos.findIndex(v => v.id === this.activeVideo.id);
      const nextIndex = (currentIndex + 1) % this.videos.length;
      this.activeVideo = this.videos[nextIndex];
    },

    playPreviousVideo() {
      if (!this.activeVideo || this.videos.length <= 1) return;
      const currentIndex = this.videos.findIndex(v => v.id === this.activeVideo.id);
      const prevIndex = (currentIndex - 1 + this.videos.length) % this.videos.length;
      this.activeVideo = this.videos[prevIndex];
    },

    async addVideo(videoData) {
      const res = await api.addVideo(videoData);
      await this.fetchVideos();
      return res;
    },

    async updateVideo(videoId, videoData) {
      const res = await api.updateVideo(videoId, videoData);
      await this.fetchVideos();
      return res;
    },

    async deleteVideo(videoId) {
      const res = await api.deleteVideo(videoId);
      await this.fetchVideos();
      if (this.activeVideo?.id === videoId) {
        this.closePlayer();
      }
      return res;
    }
  }
});
