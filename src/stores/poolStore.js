import { defineStore } from 'pinia';
import { api } from '../services/api';

export const usePoolStore = defineStore('pools', {
  state: () => ({
    pools: [],
    activePoolId: 'all',
    loading: false,
    error: null,
  }),

  actions: {
    async fetchPools() {
      this.loading = true;
      try {
        this.pools = await api.getPools();
      } catch (err) {
        this.error = err.message;
      } finally {
        this.loading = false;
      }
    },

    setActivePool(poolId) {
      this.activePoolId = poolId;
    },

    async createPool(poolData) {
      const res = await api.createPool(poolData);
      await this.fetchPools();
      return res;
    },

    async updatePool(poolId, poolData) {
      const res = await api.updatePool(poolId, poolData);
      await this.fetchPools();
      return res;
    },

    async deletePool(poolId) {
      const res = await api.deletePool(poolId);
      await this.fetchPools();
      return res;
    }
  }
});
