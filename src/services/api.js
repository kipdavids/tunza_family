/**
 * Tunza API client with dynamic subpath awareness
 */
function getApiBase() {
  const envBase = import.meta.env?.VITE_API_URL;
  if (envBase) return String(envBase).replace(/\/$/, '');
  if (typeof window !== 'undefined' && window.location.pathname.includes('/tunza')) {
    return '/tunza/api';
  }
  return '/api';
}

// The device session token is kept in localStorage (not sessionStorage) so an
// installed PWA stays signed in across launches and downloads. When the parent
// unchecks "remember this device", it goes to sessionStorage instead and ends
// when the browser closes.
const SESSION_KEY = 'tunza_session_token';
// A parent unlock from a kid device is tab-scoped and short-lived. It is kept
// apart from the long-lived kid session so the child can pick the device back
// up without the parent being signed out.
const ELEVATED_KEY = 'tunza_elevated_token';

export const session = {
  token: () => {
    try {
      return sessionStorage.getItem(ELEVATED_KEY)
        || localStorage.getItem(SESSION_KEY)
        || sessionStorage.getItem(SESSION_KEY)
        || '';
    } catch (e) { return ''; }
  },
  save: (token, remember = true) => {
    try {
      if (!token) return;
      sessionStorage.removeItem(ELEVATED_KEY);
      localStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(SESSION_KEY);
      (remember ? localStorage : sessionStorage).setItem(SESSION_KEY, token);
    } catch (e) {}
  },
  elevate: (token) => {
    try {
      if (token) sessionStorage.setItem(ELEVATED_KEY, token);
    } catch (e) {}
  },
  isElevated: () => {
    try { return Boolean(sessionStorage.getItem(ELEVATED_KEY)); } catch (e) { return false; }
  },
  clearElevated: () => {
    try { sessionStorage.removeItem(ELEVATED_KEY); } catch (e) {}
  },
  clear: () => {
    try {
      sessionStorage.removeItem(ELEVATED_KEY);
      localStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(SESSION_KEY);
    } catch (e) {}
  }
};

export async function apiRequest(endpoint, options = {}) {
  const base = getApiBase();
  const url = `${base}${endpoint.startsWith('/') ? endpoint : '/' + endpoint}`;

  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  // A valid session is authoritative on the server: it decides the household.
  const sessionToken = options.auth === false ? '' : session.token();
  if (sessionToken) headers['Authorization'] = `Bearer ${sessionToken}`;

  const response = await fetch(url, {
    ...options,
    headers
  });

  if (!response.ok) {
    let errorMsg = `API Error: ${response.status} ${response.statusText}`;
    try {
      const errJson = await response.json();
      if (errJson.error) errorMsg = errJson.error;
    } catch (e) {}
    throw new Error(errorMsg);
  }

  return response.json();
}

export const api = {
  // Authentication
  register: (userData) => apiRequest('/auth/register', {
    method: 'POST',
    body: JSON.stringify(userData),
    auth: false
  }),
  login: (credentials) => apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
    auth: false
  }),
  googleLogin: (googleData) => apiRequest('/auth/google', {
    method: 'POST',
    body: JSON.stringify(googleData)
  }),
  getSession: () => apiRequest('/auth/session'),
  logout: () => apiRequest('/auth/logout', { method: 'POST' }),
  endElevation: () => apiRequest('/auth/end-elevation', { method: 'POST' }),
  setPin: (data) => apiRequest('/auth/set-pin', {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  resetPassword: (data) => apiRequest('/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify(data),
    auth: false
  }),

  // Profiles
  getProfiles: (accountId) => apiRequest(accountId ? `/profiles?account_id=${accountId}` : '/profiles'),
  verifyPin: (profile_id, pin) => apiRequest('/profiles/verify-pin', {
    method: 'POST',
    body: JSON.stringify({ profile_id, pin })
  }),
  verifyParentPin: (pin) => apiRequest('/profiles/verify-parent-pin', {
    method: 'POST',
    body: JSON.stringify({ pin })
  }),
  kidLogin: (data) => apiRequest('/profiles/kid-login', {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  getKidProfilesByCode: (householdCode) => apiRequest(`/profiles/kids?household_code=${encodeURIComponent(householdCode || '')}`),
  redeemKidAccess: (code) => apiRequest('/profiles/kid-access', {
    method: 'POST',
    body: JSON.stringify({ code })
  }),
  createKidAccessLink: (profileId, expiresDays = 7) => apiRequest(`/profiles/${profileId}/access-link`, {
    method: 'POST',
    body: JSON.stringify({ expires_days: expiresDays })
  }),
  revokeKidAccessLink: (linkId) => apiRequest(`/profiles/access-links/${linkId}`, { method: 'DELETE' }),

  // Watch time, reports and screen-time limits
  addWatchEvent: (data) => apiRequest('/watch/events', {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  getWatchReport: (params = {}) => {
    const sp = new URLSearchParams();
    for (const key of ['period', 'from', 'to', 'profile_id']) {
      if (params[key]) sp.append(key, params[key]);
    }
    const qs = sp.toString();
    return apiRequest(`/watch/report${qs ? '?' + qs : ''}`);
  },
  getWatchLimits: () => apiRequest('/watch/limits'),
  saveWatchLimits: (profileId, data) => apiRequest(`/watch/limits/${profileId}`, {
    method: 'PUT',
    body: JSON.stringify(data)
  }),
  getWatchUsage: (profileId) => apiRequest(`/watch/usage/${profileId}`),
  askParentHelp: (profileId, account_id, household_code, request_type) => apiRequest(`/profiles/${profileId}/ask-parent`, {
    method: 'POST',
    body: JSON.stringify({ account_id, household_code, request_type })
  }),
  getLoginRequests: (accountId) => apiRequest(`/profiles/login-requests/list${accountId ? `?account_id=${encodeURIComponent(accountId)}` : ''}`),
  getLoginRequest: (id) => apiRequest(`/profiles/login-requests/${id}`),
  approveLoginRequest: (id, data) => apiRequest(`/profiles/login-requests/${id}/approve`, {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  saveProfile: (profileData) => apiRequest('/profiles', {
    method: 'POST',
    body: JSON.stringify(profileData)
  }),
  createProfile: (profileData) => apiRequest('/profiles', {
    method: 'POST',
    body: JSON.stringify(profileData)
  }),
  quickApproveForKid: (profileId, data) => apiRequest(`/profiles/${profileId}/quick-approve`, {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  deleteProfile: (profileId) => apiRequest(`/profiles/${profileId}`, {
    method: 'DELETE'
  }),

  // Pools
  getPools: () => apiRequest('/pools'),
  getPoolVideos: (poolId) => apiRequest(`/pools/${poolId}/videos`),
  createPool: (poolData) => apiRequest('/pools', {
    method: 'POST',
    body: JSON.stringify(poolData)
  }),
  updatePool: (poolId, poolData) => apiRequest(`/pools/${poolId}`, {
    method: 'PUT',
    body: JSON.stringify(poolData)
  }),
  deletePool: (poolId) => apiRequest(`/pools/${poolId}`, {
    method: 'DELETE'
  }),

  // Categories
  getCategories: (accountId) => apiRequest(accountId ? `/categories?account_id=${accountId}` : '/categories'),
  createCategory: (categoryData) => apiRequest('/categories', {
    method: 'POST',
    body: JSON.stringify(categoryData)
  }),
  updateCategory: (categoryId, categoryData) => apiRequest(`/categories/${categoryId}`, {
    method: 'PUT',
    body: JSON.stringify(categoryData)
  }),
  deleteCategory: (categoryId) => apiRequest(`/categories/${categoryId}`, {
    method: 'DELETE'
  }),

  // Videos
  getVideos: (params = {}) => {
    const searchParams = new URLSearchParams();
    if (params.pool_id) searchParams.append('pool_id', params.pool_id);
    if (params.category) searchParams.append('category', params.category);
    if (params.search) searchParams.append('search', params.search);
    if (params.profile_id) searchParams.append('profile_id', params.profile_id);
    const qs = searchParams.toString();
    return apiRequest(`/videos${qs ? '?' + qs : ''}`);
  },
  addVideo: (videoData) => apiRequest('/videos', {
    method: 'POST',
    body: JSON.stringify(videoData)
  }),
  updateVideo: (videoId, videoData) => apiRequest(`/videos/${videoId}`, {
    method: 'PUT',
    body: JSON.stringify(videoData)
  }),
  deleteVideo: (videoId) => apiRequest(`/videos/${videoId}`, {
    method: 'DELETE'
  }),

  // Metadata preview
  getMetadata: (videoUrl) => apiRequest(`/metadata?url=${encodeURIComponent(videoUrl)}`),

  // Tokens
  getTokens: () => apiRequest('/auth/tokens'),
  createToken: (name, profile_id) => apiRequest('/auth/token', {
    method: 'POST',
    body: JSON.stringify({ name, profile_id })
  }),
  deleteToken: (tokenId) => apiRequest(`/auth/tokens/${tokenId}`, {
    method: 'DELETE'
  }),

  // Share links
  createShareLink: (payload) => apiRequest('/share/create', {
    method: 'POST',
    body: JSON.stringify(payload)
  }),
  getShareLink: (token) => apiRequest(`/share/${token}`),

  // Household Billing & Subscription
  getSubscription: () => apiRequest('/billing/subscription'),
  startTrial: (plan_id = 'monthly') => apiRequest('/plans/start-trial', {
    method: 'POST',
    body: JSON.stringify({ plan_id })
  }),
  getBillingHistory: () => apiRequest('/billing/history'),
  getInvoice: (invoiceId) => apiRequest(`/billing/invoice/${invoiceId}`),
  cancelSubscription: (reason, feedback) => apiRequest('/billing/cancel', {
    method: 'POST',
    body: JSON.stringify({ reason, feedback })
  }),
  reactivateSubscription: () => apiRequest('/billing/reactivate', {
    method: 'POST'
  }),
  pauseSubscription: (pause_months, resume_date) => apiRequest('/billing/pause', {
    method: 'POST',
    body: JSON.stringify({ pause_months, resume_date })
  }),

  // Account Settings & Data Protection
  updateBillingDetails: (details) => apiRequest('/account/billing-details', {
    method: 'PUT',
    body: JSON.stringify(details)
  }),
  saveTheme: (theme) => apiRequest('/account/theme', {
    method: 'PUT',
    body: JSON.stringify({ theme })
  }),
  getAccountBranding: () => apiRequest('/account/branding'),
  saveAccountBranding: (branding) => apiRequest('/account/branding', {
    method: 'PUT',
    body: JSON.stringify(branding)
  }),
  getParentPinStatus: () => apiRequest('/account/parent-pin'),
  saveParentPin: (current_password, new_pin) => apiRequest('/account/parent-pin', {
    method: 'PUT',
    body: JSON.stringify({ current_password, new_pin })
  }),
  getKidLockSeconds: () => apiRequest('/account/kid-lock'),
  saveKidLockSeconds: (seconds) => apiRequest('/account/kid-lock', {
    method: 'PUT',
    body: JSON.stringify({ seconds })
  }),
  getHouseholdCode: () => apiRequest('/account/household-code'),
  deleteAccount: (pin, confirmation) => apiRequest('/account', {
    method: 'DELETE',
    body: JSON.stringify({ pin, confirmation })
  }),

  // Owner Superadmin Dashboard
  getAdminMetrics: () => apiRequest('/admin/metrics'),
  getAdminAccounts: (params = {}) => {
    const sp = new URLSearchParams();
    if (params.search) sp.append('search', params.search);
    if (params.plan) sp.append('plan', params.plan);
    if (params.status) sp.append('status', params.status);
    const qs = sp.toString();
    return apiRequest(`/admin/accounts${qs ? '?' + qs : ''}`);
  },
  getAdminUsers: (search = '') => apiRequest(`/admin/users${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  createAdminPasswordReset: (userId) => apiRequest(`/admin/users/${encodeURIComponent(userId)}/reset-link`, {
    method: 'POST',
    body: JSON.stringify({})
  }),
  completePasswordReset: (token, new_password) => apiRequest('/auth/complete-password-reset', {
    method: 'POST',
    body: JSON.stringify({ token, new_password }),
    auth: false
  }),
  getAdminAccount: (id) => apiRequest(`/admin/accounts/${id}`),
  overrideAdminSubscription: (id, data) => apiRequest(`/admin/accounts/${id}/override-subscription`, {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  setAdminAccountStatus: (id, status, reason) => apiRequest(`/admin/accounts/${id}/status`, {
    method: 'POST',
    body: JSON.stringify({ status, reason })
  }),
  getAdminTransactions: () => apiRequest('/admin/transactions'),
  getAdminCancellations: () => apiRequest('/admin/cancellations')
};
