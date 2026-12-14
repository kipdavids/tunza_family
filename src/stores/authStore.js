import { defineStore } from 'pinia';
import { api, session } from '../services/api';

function clearAccountStorage() {
  const keep = new Set(['tunza_saved_accounts', 'tunza-palette']);
  for (const storage of [localStorage, sessionStorage]) {
    for (let i = storage.length - 1; i >= 0; i--) {
      const key = storage.key(i);
      if (key?.startsWith('tunza_') && !keep.has(key)) storage.removeItem(key);
    }
  }
  session.clear();
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    // User Account State
    user: JSON.parse(localStorage.getItem('tunza_user') || sessionStorage.getItem('tunza_user') || 'null'),
    isAdmin: false,
    activePlan: localStorage.getItem('tunza_plan') || 'free', // 'free' | 'monthly' | 'annual' | 'annual_limited'
    subscriptionStatus: localStorage.getItem('tunza_sub_status') || 'free', // 'trialing' | 'active' | 'cancelling' | 'free' | 'expired'
    trialEndsAt: localStorage.getItem('tunza_trial_ends_at') || null,
    lastReceipt: localStorage.getItem('tunza_last_receipt') || '',
    paymentFailed: localStorage.getItem('tunza_payment_failed') === 'true',

    // Billing & Lifecycle details
    currentSubscription: null,
    billingHistory: { invoices: [], transactions: [] },
    billingDetails: {},
    currentTheme: localStorage.getItem('tunza-palette') || 'savannah',

    // Profiles & Session
    profiles: [],
    activeProfile: JSON.parse(localStorage.getItem('tunza_active_profile') || 'null'),
    isCuratorUnlocked: sessionStorage.getItem('tunza_curator_unlocked') === 'true',
    loading: false,
    error: null,

    // Modal UI states
    authWizard: {
      isOpen: false,
      step: 'register', // 'register' | 'login' | 'plan_selection' | 'mpesa' | 'family_wizard'
      targetPlan: 'free',
      initialPhone: '',
      isTrial: false
    },

    upgradeSheet: {
      isOpen: false,
      trigger: 'channels',
      customMessage: ''
    }
  }),

  getters: {
    isAuthenticated: (state) => !!state.user,
    isTrialActive: (state) => {
      if (state.subscriptionStatus !== 'trialing' || !state.trialEndsAt) return false;
      return new Date(state.trialEndsAt) > new Date();
    },
    trialDaysRemaining: (state) => {
      if (!state.trialEndsAt) return 0;
      const diff = new Date(state.trialEndsAt) - new Date();
      return Math.max(0, Math.ceil(diff / (24 * 60 * 60 * 1000)));
    },
    isPremium: (state) => {
      // Premium if active trial OR paid subscription OR cancelling with days left
      if (state.subscriptionStatus === 'trialing' && state.trialEndsAt && new Date(state.trialEndsAt) > new Date()) {
        return true;
      }
      if (state.subscriptionStatus === 'cancelling' && state.currentSubscription?.days_remaining > 0) {
        return true;
      }
      return state.activePlan === 'monthly' || state.activePlan === 'annual' || state.activePlan === 'annual_limited';
    },
    isAdult: (state) => state.activeProfile?.type === 'adult',
    isChild: (state) => state.activeProfile?.type === 'child',
    isPrimaryOwner: (state) => state.activeProfile?.role === 'primary_owner' || (!state.activeProfile?.role && state.activeProfile?.type === 'adult'),
    isSecondaryGuardian: (state) => state.activeProfile?.type === 'adult' && state.activeProfile?.role === 'secondary_guardian',
    isCancelling: (state) => state.subscriptionStatus === 'cancelling' || Boolean(state.currentSubscription?.is_cancelling),
    canAccessAdmin: (state) => Number(state.user?.is_admin) === 1,
    activeAgeBand: (state) => state.activeProfile?.age_band || 'all',

    // Tariff limits
    maxChannels: (state) => ((state.activePlan === 'monthly' || state.activePlan === 'annual' || state.activePlan === 'annual_limited' || (state.subscriptionStatus === 'trialing' && new Date(state.trialEndsAt) > new Date())) ? Infinity : 5),
    maxChildProfiles: (state) => ((state.activePlan === 'monthly' || state.activePlan === 'annual' || state.activePlan === 'annual_limited' || (state.subscriptionStatus === 'trialing' && new Date(state.trialEndsAt) > new Date())) ? Infinity : 1),
    maxSavedVideos: (state) => ((state.activePlan === 'monthly' || state.activePlan === 'annual' || state.activePlan === 'annual_limited' || (state.subscriptionStatus === 'trialing' && new Date(state.trialEndsAt) > new Date())) ? Infinity : 25),
    shareLinkDuration: (state) => ((state.activePlan === 'monthly' || state.activePlan === 'annual' || state.activePlan === 'annual_limited' || (state.subscriptionStatus === 'trialing' && new Date(state.trialEndsAt) > new Date())) ? 'permanent' : '24h'),
    allowsMultipleGuardians: (state) => (state.activePlan === 'monthly' || state.activePlan === 'annual' || state.activePlan === 'annual_limited' || (state.subscriptionStatus === 'trialing' && new Date(state.trialEndsAt) > new Date())),
    allowsStrictPacing: (state) => (state.activePlan === 'monthly' || state.activePlan === 'annual' || state.activePlan === 'annual_limited' || (state.subscriptionStatus === 'trialing' && new Date(state.trialEndsAt) > new Date()))
  },

  actions: {
    // Auth Wizard Controls
    openAuthWizard(step = 'register', targetPlan = 'free', initialPhone = '', isTrial = false) {
      this.authWizard = {
        isOpen: true,
        step,
        targetPlan,
        initialPhone: initialPhone || this.user?.phone || '',
        isTrial
      };
    },

    closeAuthWizard() {
      this.authWizard.isOpen = false;
    },

    setAuthWizardStep(step) {
      this.authWizard.step = step;
    },

    // Upgrade Sheet Controls
    openUpgradeSheet(trigger = 'channels', customMessage = '') {
      this.upgradeSheet = {
        isOpen: true,
        trigger,
        customMessage
      };
    },

    closeUpgradeSheet() {
      this.upgradeSheet.isOpen = false;
    },

    // Persist the signed-in parent for the next launch, or only for this
    // browser session when "Keep me signed in" is unchecked.
    persistUser(user, remember = true) {
      try {
        localStorage.removeItem('tunza_user');
        sessionStorage.removeItem('tunza_user');
        (remember ? localStorage : sessionStorage).setItem('tunza_user', JSON.stringify(user));
      } catch (e) {}
    },

    // Saved accounts on this device (like a "continue as" list). The session
    // token decides access; this list is only the friendly picker.
    getSavedAccounts() {
      try { return JSON.parse(localStorage.getItem('tunza_saved_accounts') || '[]'); } catch (e) { return []; }
    },

    rememberAccount(user) {
      if (!user?.id) return;
      try {
        const entry = {
          id: user.id,
          account_id: user.account_id,
          name: user.name,
          email: user.email || '',
          saved_at: new Date().toISOString()
        };
        const list = this.getSavedAccounts().filter(a => a.id !== entry.id);
        localStorage.setItem('tunza_saved_accounts', JSON.stringify([entry, ...list].slice(0, 5)));
      } catch (e) {}
    },

    forgetAccount(accountId) {
      try {
        const list = this.getSavedAccounts().filter(a => a.id !== accountId);
        localStorage.setItem('tunza_saved_accounts', JSON.stringify(list));
      } catch (e) {}
    },

    // User Registration
    async registerUser({ name, phone, email, password }, targetPlan = 'free', remember = true) {
      const res = await api.register({ name, phone, email, password, plan: targetPlan });
      const newUser = res?.user;
      if (!newUser) throw new Error(res?.error || 'Registration failed');

      clearAccountStorage();
      this.activeProfile = null;
      this.profiles = [];
      this.isCuratorUnlocked = false;
      if (res.session_token) session.save(res.session_token, remember);
      if (remember) this.rememberAccount(newUser);
      this.user = newUser;
      this.isAdmin = Number(newUser.is_admin) === 1;
      this.activePlan = targetPlan;
      this.persistUser(newUser, remember);
      localStorage.setItem('tunza_plan', targetPlan);
      await this.fetchProfiles(newUser.account_id);
      const owner = this.profiles.find(profile => profile.type === 'adult' && profile.role === 'primary_owner') || this.profiles.find(profile => profile.type === 'adult');
      if (owner) this.selectProfile(owner);
      this.isCuratorUnlocked = true;
      sessionStorage.setItem('tunza_curator_unlocked', 'true');
      return newUser;
    },

    // User Login
    async loginUser({ identifier, pin, password }, remember = true) {
      const res = await api.login({ identifier, pin: pin ?? password });
      const user = res?.user;
      if (!user) throw new Error(res?.error || 'Login failed');

      clearAccountStorage();
      this.activeProfile = null;
      this.profiles = [];
      this.isCuratorUnlocked = false;
      if (res.session_token) session.save(res.session_token, remember);
      if (remember) this.rememberAccount(user);
      this.user = user;
      this.isAdmin = Number(user.is_admin) === 1;
      this.closeAuthWizard();
      if (Array.isArray(res?.profiles)) this.profiles = res.profiles;
      this.persistUser(user, remember);
      await this.fetchProfiles(user.account_id);
      const owner = this.profiles.find(profile => profile.type === 'adult' && profile.role === 'primary_owner') || this.profiles.find(profile => profile.type === 'adult');
      if (owner) this.selectProfile(owner);
      this.isCuratorUnlocked = true;
      sessionStorage.setItem('tunza_curator_unlocked', 'true');
      return user;
    },

    // User Logout
    logout() {
      api.logout().catch(() => {});
      clearAccountStorage();
      this.clearKidSession();
      this.user = null;
      this.isAdmin = false;
      this.activeProfile = null;
      this.isCuratorUnlocked = false;
      this.profiles = [];
      this.activePlan = 'free';
      this.subscriptionStatus = 'free';
      this.currentSubscription = null;
      this.billingHistory = { invoices: [], transactions: [] };
    },

    // Kid device session (persists across PWA launches for up to 180 days)
    saveKidSession(profile, token, expiresAt) {
      if (!profile?.id) return;
      try {
        localStorage.setItem('tunza_kid_session', JSON.stringify({
          profile,
          token: token || '',
          expires_at: expiresAt || null,
          saved_at: new Date().toISOString()
        }));
        // On a kid device the kid session is the active device session.
        if (token) session.save(token);
      } catch (e) {}
    },

    restoreKidSession() {
      try {
        const raw = localStorage.getItem('tunza_kid_session');
        if (!raw) return null;
        const saved = JSON.parse(raw);
        if (!saved?.profile?.id) return null;
        if (saved.expires_at && new Date(saved.expires_at) < new Date()) {
          localStorage.removeItem('tunza_kid_session');
          return null;
        }
        if (saved.token) session.save(saved.token);
        this.selectProfile(saved.profile);
        return saved.profile;
      } catch (e) {
        return null;
      }
    },

    clearKidSession() {
      try { localStorage.removeItem('tunza_kid_session'); } catch (e) {}
    },

    // 7-Day Free Trial Starter
    async startFreeTrial(planId = 'monthly') {
      const trialDays = 7;
      const trialEnds = new Date(Date.now() + trialDays * 24 * 60 * 60 * 1000).toISOString();
      this.activePlan = planId;
      this.subscriptionStatus = 'trialing';
      this.trialEndsAt = trialEnds;
      this.paymentFailed = false;

      if (this.user) {
        this.user.plan = planId;
        localStorage.setItem('tunza_user', JSON.stringify(this.user));
      }

      localStorage.setItem('tunza_plan', planId);
      localStorage.setItem('tunza_sub_status', 'trialing');
      localStorage.setItem('tunza_trial_ends_at', trialEnds);

      try {
        if (!this.user?.account_id) return;
        await api.startTrial(planId);
      } catch (e) {}
    },

    // Paid Plan Upgrade
    upgradePlan(planId, receipt = '') {
      this.activePlan = planId;
      this.subscriptionStatus = 'active';
      this.trialEndsAt = null;
      this.lastReceipt = receipt || ('TZ' + Math.floor(100000 + Math.random() * 900000));
      this.paymentFailed = false;
      if (this.user) {
        this.user.plan = planId;
        localStorage.setItem('tunza_user', JSON.stringify(this.user));
      }
      localStorage.setItem('tunza_plan', planId);
      localStorage.setItem('tunza_sub_status', 'active');
      localStorage.removeItem('tunza_trial_ends_at');
      localStorage.setItem('tunza_last_receipt', this.lastReceipt);
      localStorage.removeItem('tunza_payment_failed');
    },

    recordPaymentFailure() {
      this.paymentFailed = true;
      localStorage.setItem('tunza_payment_failed', 'true');
    },

    clearPaymentFailure() {
      this.paymentFailed = false;
      localStorage.removeItem('tunza_payment_failed');
    },

    downgradePlan() {
      this.activePlan = 'free';
      this.subscriptionStatus = 'free';
      this.trialEndsAt = null;
      if (this.user) {
        this.user.plan = 'free';
        localStorage.setItem('tunza_user', JSON.stringify(this.user));
      }
      localStorage.setItem('tunza_plan', 'free');
      localStorage.setItem('tunza_sub_status', 'free');
      localStorage.removeItem('tunza_trial_ends_at');
    },

    // Profiles Management
    async fetchProfiles(accountId) {
      this.loading = true;
      try {
        const id = accountId || this.user?.account_id || this.activeProfile?.account_id || null;
        this.profiles = await api.getProfiles(id);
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

    async addProfile(profileData) {
      try {
        const accountId = this.user?.account_id || this.activeProfile?.account_id;
        if (!accountId) throw new Error('Sign in to a household before adding a profile.');
        const payload = {
          account_id: accountId,
          ...profileData
        };
        const created = await api.createProfile(payload);
        await this.fetchProfiles();
        if (profileData.type === 'adult') {
          this.isCuratorUnlocked = true;
          sessionStorage.setItem('tunza_curator_unlocked', 'true');
          const prof = this.profiles.find(p => p.id === created?.profile?.id);
          if (prof) this.selectProfile(prof);
        }
        return created;
      } catch (err) {
        throw err;
      }
    },

    selectProfile(profile) {
      this.activeProfile = profile;
      localStorage.setItem('tunza_active_profile', JSON.stringify(profile));
      if (profile.type === 'child') {
        this.isCuratorUnlocked = false;
        sessionStorage.removeItem('tunza_curator_unlocked');
        // Handing the device back to the child ends the tab-scoped parent
        // unlock, so the long-lived kid session takes over again.
        if (session.isElevated()) {
          api.endElevation().catch(() => {});
          session.clearElevated();
        }
      }
    },

    async verifyAdultPin(profileId, pin) {
      try {
        const res = await api.verifyPin(profileId, pin);
        if (res.success) {
          if (res.elevated_token) session.elevate(res.elevated_token);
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

    async verifyKidPin(profileId, pin) {
      try {
        const res = await api.verifyPin(profileId, pin);
        return Boolean(res?.success);
      } catch (err) {
        return false;
      }
    },

    async verifyParentPinOnly(pin) {
      try {
        const res = await api.verifyParentPin(pin);
        return Boolean(res.success);
      } catch (err) {
        return false;
      }
    },

    async switchToParent(pin) {
      const res = await api.verifyParentPin(pin);
      if (!res?.success || !res.profile?.id) return false;
      // A verified parent on a kid device gets a parent session for this tab;
      // otherwise the router guard would bounce /curator back to /kid.
      if (res.elevated_token) session.elevate(res.elevated_token);
      let profile = this.profiles.find(item => item.id === res.profile.id);
      if (!profile) {
        await this.fetchProfiles(res.profile.account_id);
        profile = this.profiles.find(item => item.id === res.profile.id);
      }
      profile ||= res.profile;
      this.selectProfile(profile);
      this.isCuratorUnlocked = true;
      sessionStorage.setItem('tunza_curator_unlocked', 'true');
      return true;
    },

    async quickApproveForKid(profileId, { pin, video_url }) {
      try {
        const res = await api.quickApproveForKid(profileId, { pin, video_url });
        await this.fetchProfiles();
        return res;
      } catch (err) {
        throw err;
      }
    },

    lockCurator() {
      this.isCuratorUnlocked = false;
      sessionStorage.removeItem('tunza_curator_unlocked');
      if (session.isElevated()) {
        api.endElevation().catch(() => {});
        session.clearElevated();
      }
    },

    clearProfile() {
      this.activeProfile = null;
      this.isCuratorUnlocked = false;
      localStorage.removeItem('tunza_active_profile');
      sessionStorage.removeItem('tunza_curator_unlocked');
    },

    // Subscription & Billing Actions
    async fetchSubscriptionDetails() {
      try {
        const data = await api.getSubscription();
        this.currentSubscription = data.subscription;
        this.billingDetails = data.account || {};
        if (data.subscription?.plan_id) {
          this.activePlan = data.subscription.plan_id;
          this.subscriptionStatus = data.subscription.status;
          localStorage.setItem('tunza_plan', data.subscription.plan_id);
          localStorage.setItem('tunza_sub_status', data.subscription.status);
        }
        return data;
      } catch (err) {
        console.warn('Could not fetch subscription details:', err.message);
      }
    },

    async fetchBillingHistory() {
      try {
        const data = await api.getBillingHistory();
        this.billingHistory = data;
        return data;
      } catch (err) {
        console.warn('Could not fetch billing history:', err.message);
      }
    },

    async cancelSubscription(reason, feedback) {
      try {
        const res = await api.cancelSubscription(reason, feedback);
        this.subscriptionStatus = 'cancelling';
        localStorage.setItem('tunza_sub_status', 'cancelling');
        await this.fetchSubscriptionDetails();
        return res;
      } catch (err) {
        throw err;
      }
    },

    async reactivateSubscription() {
      try {
        const res = await api.reactivateSubscription();
        this.subscriptionStatus = 'active';
        localStorage.setItem('tunza_sub_status', 'active');
        await this.fetchSubscriptionDetails();
        return res;
      } catch (err) {
        throw err;
      }
    },

    async pauseSubscription(pause_months, resume_date) {
      try {
        const res = await api.pauseSubscription(pause_months, resume_date);
        await this.fetchSubscriptionDetails();
        return res;
      } catch (err) {
        throw err;
      }
    },

    async updateBillingDetails(details) {
      try {
        const res = await api.updateBillingDetails(details);
        this.billingDetails = { ...this.billingDetails, ...details };
        return res;
      } catch (err) {
        throw err;
      }
    },

    // Theme format synchronization
    applyTheme(themeId) {
      this.currentTheme = themeId;
      document.documentElement.setAttribute('data-palette', themeId);
      if (['tunza-dark', 'midnight', 'espresso'].includes(themeId)) {
        document.documentElement.setAttribute('data-theme', 'dark');
      } else {
        document.documentElement.setAttribute('data-theme', 'light');
      }
      try {
        localStorage.setItem('tunza-palette', themeId);
        api.saveTheme(themeId).catch(() => {});
      } catch (e) {}
    }
  }
});

