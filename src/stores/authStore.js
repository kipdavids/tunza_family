import { defineStore } from 'pinia';
import { api } from '../services/api';

export const useAuthStore = defineStore('auth', {
  state: () => ({
    profiles: [],
    activeProfile: JSON.parse(localStorage.getItem('tunza_active_profile') || 'null'),
    isCuratorUnlocked: sessionStorage.getItem('tunza_curator_unlocked') === 'true',
    loading: false,
    error: null,
  }),

  getters: {
    isAdult: (state) => state.activeProfile?.type === 'adult',
    isChild: (state) => state.activeProfile?.type === 'child',
    activeAgeBand: (state) => state.activeProfile?.age_band || 'all',
  },

  actions: {
    async fetchProfiles() {
      this.loading = true;
      try {
        this.profiles = await api.getProfiles();
        // If active profile exists in state, update its data
        if (this.activeProfile) {
          const fresh = this.profiles.find(p => p.id === this.activeProfile.id);
          if (fresh) this.activeProfile = fresh;
        }
      } catch (err) {
        this.error = err.message;
      } finally {
        this.loading = false;
      }
    },

    selectProfile(profile) {
      this.activeProfile = profile;
      localStorage.setItem('tunza_active_profile', JSON.stringify(profile));
      if (profile.type === 'child') {
        this.isCuratorUnlocked = false;
        sessionStorage.removeItem('tunza_curator_unlocked');
      }
    },

    async verifyAdultPin(profileId, pin) {
      try {
        const res = await api.verifyPin(profileId, pin);
        if (res.success) {
          this.isCuratorUnlocked = true;
          sessionStorage.setItem('tunza_curator_unlocked', 'true');
          const prof = this.profiles.find(p => p.id === profileId);
          if (prof) this.selectProfile(prof);
          return true;
        }
        return false;
      } catch (err) {
        throw err;
      }
    },

    lockCurator() {
      this.isCuratorUnlocked = false;
      sessionStorage.removeItem('tunza_curator_unlocked');
    },

    clearProfile() {
      this.activeProfile = null;
      this.isCuratorUnlocked = false;
      localStorage.removeItem('tunza_active_profile');
      sessionStorage.removeItem('tunza_curator_unlocked');
    }
  }
});
