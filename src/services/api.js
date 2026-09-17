/**
 * Tunza API client with dynamic subpath awareness
 */
function getApiBase() {
  if (typeof window !== 'undefined' && window.location.pathname.includes('/tunza')) {
    return '/tunza/api';
  }
  return '/api';
}

export async function apiRequest(endpoint, options = {}) {
  const base = getApiBase();
  const url = `${base}${endpoint.startsWith('/') ? endpoint : '/' + endpoint}`;

  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  // Attach active profile id if stored
  const activeProfile = localStorage.getItem('tunza_active_profile');
  if (activeProfile) {
    try {
      const parsed = JSON.parse(activeProfile);
      if (parsed?.id) {
        headers['x-profile-id'] = parsed.id;
      }
    } catch (e) {}
  }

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
  // Profiles
  getProfiles: () => apiRequest('/profiles'),
  verifyPin: (profile_id, pin) => apiRequest('/profiles/verify-pin', {
    method: 'POST',
    body: JSON.stringify({ profile_id, pin })
  }),
  saveProfile: (profileData) => apiRequest('/profiles', {
    method: 'POST',
    body: JSON.stringify(profileData)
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

  // Videos
  getVideos: (params = {}) => {
    const searchParams = new URLSearchParams();
    if (params.pool_id) searchParams.append('pool_id', params.pool_id);
    if (params.category) searchParams.append('category', params.category);
    if (params.search) searchParams.append('search', params.search);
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
  })
};
