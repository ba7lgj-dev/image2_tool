import { defineStore } from "pinia";

import { getCurrentAdmin, loginAdmin, logoutAdmin } from "../api/auth";

export const useAuthStore = defineStore("auth", {
  state: () => ({
    admin: null,
    loaded: false,
    loading: false
  }),

  actions: {
    async fetchMe(force = false) {
      if (this.loaded && !force) {
        return this.admin;
      }

      this.loading = true;
      try {
        const data = await getCurrentAdmin();
        this.admin = data;
        return this.admin;
      } catch (error) {
        if (error.status === 401) {
          this.admin = null;
          return null;
        }
        throw error;
      } finally {
        this.loaded = true;
        this.loading = false;
      }
    },

    async login(credentials) {
      const data = await loginAdmin(credentials);
      this.admin = data.admin;
      this.loaded = true;
      return this.admin;
    },

    async logout() {
      try {
        await logoutAdmin();
      } finally {
        this.admin = null;
        this.loaded = true;
      }
    }
  }
});
