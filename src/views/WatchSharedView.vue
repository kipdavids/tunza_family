<template>
  <div class="watch-page" :data-theme="currentTheme">
    <!-- Clean Minimalist Header -->
    <header class="watch-header">
      <div class="wrap header-content">
        <router-link to="/" class="logo-link">
          <i class="ti ti-shield-check"></i>
          <span>Tunza</span>
          <span class="sub-badge">Safe Video</span>
        </router-link>

        <div class="header-actions">
          <PalettePicker />
          <router-link to="/profiles" class="btn btn-primary">
            <span>Launch App</span>
            <i class="ti ti-arrow-right"></i>
          </router-link>
        </div>
      </div>
    </header>

    <!-- Main Content -->
    <main class="wrap main-area">
      <!-- Loading State -->
      <div v-if="loading" class="state-box">
        <i class="ti ti-loader animate-spin" style="font-size:28px;color:var(--teal);"></i>
        <p>Loading clean video player...</p>
      </div>

      <!-- Expired State -->
      <div v-else-if="videoData?.is_expired" class="state-card expired-card">
        <div class="expired-icon">⏳</div>
        <h2>This safe preview has expired</h2>
        <p class="expired-lead">
          Guest links expire after 1 hour to prevent uncontrolled viewing.
          Free Tunza accounts keep links active for 24 hours, and Tunza Household keeps them permanently.
        </p>

        <div class="expired-actions">
          <router-link to="/" class="btn btn-primary">
            <i class="ti ti-plus"></i> Paste Another Link
          </router-link>
          <router-link to="/profiles" class="btn btn-ghost" style="color:var(--ink);border-color:var(--line);">
            Create Free Account (24h Links)
          </router-link>
        </div>
      </div>

      <!-- Active Watch Player -->
      <div v-else-if="videoData" class="watch-container">
        <!-- Top Status Banner -->
        <div class="status-banner">
          <div class="status-left">
            <i class="ti ti-shield-check" style="color:#8fd6c2;font-size:18px;"></i>
            <span>Shared via Tunza • Clean playback active</span>
          </div>
          <div v-if="remainingTime" class="status-right">
            <i class="ti ti-hourglass-empty"></i>
            <span>{{ remainingTime }}</span>
          </div>
        </div>

        <!-- Video Player Frame -->
        <div class="player-wrapper relative overflow-hidden">
          <iframe
            :src="embedUrl"
            class="player-iframe"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowfullscreen
          ></iframe>

          <!-- Top Shield: Banner preventing external navigation -->
          <div
            class="absolute top-0 left-0 right-0 h-11 z-20 bg-gradient-to-b from-black/80 via-black/40 to-transparent flex items-center px-4 select-none cursor-default"
            @click.stop.prevent
          >
            <span class="text-[11px] text-[#bfd4cc] font-medium truncate flex items-center space-x-1.5 opacity-90">
              <i class="ti ti-shield-check text-teal-400"></i>
              <span>Tunza Safe Stream · External Recommendations Blocked</span>
            </span>
          </div>

          <!-- Bottom Right Shield: Covers 'More videos' and YouTube logo without blocking scrubber or fullscreen -->
          <div
            class="absolute bottom-0 right-9 sm:right-10 h-10 w-36 sm:w-44 z-20 bg-black flex items-center justify-center select-none cursor-default border-t border-[#0a241c]/60 shadow-lg"
            title="External recommendations & 'More videos' blocked by Tunza"
            @click.stop.prevent
          >
            <span class="text-[9px] sm:text-[10px] text-[#8fb0a3] font-bold tracking-wider flex items-center space-x-1 opacity-80 pointer-events-none">
              <i class="ti ti-shield-check text-teal-400"></i>
              <span>TUNZA SAFE</span>
            </span>
          </div>
        </div>

        <!-- Video Details & Actions -->
        <div class="video-meta-card">
          <div class="video-info">
            <h1>{{ videoData.title }}</h1>
            <p class="video-author">Channel: {{ videoData.author }}</p>
          </div>

          <div class="action-buttons">
            <button @click="copyShareLink" class="btn btn-ghost" style="color:var(--ink);border-color:var(--line);">
              <i class="ti ti-brand-whatsapp" style="color:#25d366;"></i>
              <span>{{ shareCopied ? 'Link Copied! ✓' : 'Share on WhatsApp' }}</span>
            </button>
            <router-link to="/curator" class="btn btn-primary">
              <i class="ti ti-plus"></i> Save to Family Pool
            </router-link>
          </div>
        </div>

        <!-- Why This Player Banner -->
        <div class="trust-banner">
          <div class="trust-item">
            <i class="ti ti-ad-off"></i>
            <span>No ads or pre-rolls</span>
          </div>
          <div class="trust-item">
            <i class="ti ti-route-off"></i>
            <span>No rabbit holes or autoplay</span>
          </div>
          <div class="trust-item">
            <i class="ti ti-message-off"></i>
            <span>No comment section</span>
          </div>
        </div>
      </div>

      <!-- Error State -->
      <div v-else class="state-card">
        <h2>Link not found</h2>
        <p>This link may have been removed or formatted incorrectly.</p>
        <router-link to="/" class="btn btn-primary" style="margin-top:16px;">
          Go to Tunza Home
        </router-link>
      </div>
    </main>

    <!-- Footer -->
    <footer class="watch-footer">
      <div class="wrap">
        <p>Tunza — Child-Safe, Curated Video Platform • <router-link to="/" style="color:#8fd6c2;">Home</router-link></p>
      </div>
    </footer>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRoute } from 'vue-router';
import PalettePicker from '../components/PalettePicker.vue';

const route = useRoute();
const loading = ref(true);
const videoData = ref(null);
const remainingTime = ref('');
const shareCopied = ref(false);
let timerInterval = null;

const embedUrl = computed(() => {
  if (!videoData.value?.platform_video_id) return '';
  return `https://www.youtube-nocookie.com/embed/${videoData.value.platform_video_id}?autoplay=1&rel=0&modestbranding=1`;
});

function calculateRemaining() {
  if (!videoData.value?.expires_at) return '';
  const diff = new Date(videoData.value.expires_at) - new Date();
  if (diff <= 0) {
    if (videoData.value) videoData.value.is_expired = true;
    return 'Expired';
  }
  const mins = Math.floor(diff / 60000);
  const secs = Math.floor((diff % 60000) / 1000);
  return `Link valid for ${mins}m ${secs}s`;
}

async function fetchSharedVideo() {
  loading.value = true;
  const token = route.query.s || route.params.token;

  if (!token) {
    loading.value = false;
    return;
  }

  try {
    const res = await fetch(`/api/share/${token}`);
    const data = await res.json();
    videoData.value = data;
    if (data.expires_at && !data.is_expired) {
      remainingTime.value = calculateRemaining();
      timerInterval = setInterval(() => {
        remainingTime.value = calculateRemaining();
      }, 1000);
    }
  } catch (err) {
    console.error('Failed to load shared video:', err);
  } finally {
    loading.value = false;
  }
}

function copyShareLink() {
  navigator.clipboard.writeText(window.location.href).then(() => {
    shareCopied.value = true;
    setTimeout(() => { shareCopied.value = false; }, 3000);
  }).catch(() => {});
}

onMounted(() => {
  try {
    const saved = localStorage.getItem('tunza-theme');
    if (saved) {
      currentTheme.value = saved;
      document.documentElement.setAttribute('data-theme', saved);
    }
  } catch (e) {}

  void fetchSharedVideo();
});

onUnmounted(() => {
  if (timerInterval) clearInterval(timerInterval);
});
</script>

<style scoped>
:root {
  --navy: #0c2438;
  --paper: #faf8f3;
  --card: #ffffff;
  --line: #e7e2d6;
  --ink: #12233a;
  --ink-soft: #4c5e73;
  --teal: #1d8f76;
}
.watch-page {
  min-height: 100vh;
  background: var(--paper);
  color: var(--ink);
  font-family: 'Manrope', system-ui, sans-serif;
  display: flex;
  flex-direction: column;
}
.wrap {
  max-width: 960px;
  margin: 0 auto;
  padding: 0 20px;
  width: 100%;
}

.watch-header {
  background: var(--navy);
  color: #fff;
  border-bottom: 1px solid rgba(255,255,255,.08);
  position: sticky;
  top: 0;
  z-index: 100;
  backdrop-filter: blur(12px);
}
.header-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  height: 64px;
}
.logo-link {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #fff;
  text-decoration: none;
  font-weight: 800;
  font-size: 18px;
}
.logo-link i { color: #8fd6c2; font-size: 22px; }
.sub-badge {
  font-size: 10px;
  background: rgba(143,214,194,.18);
  color: #8fd6c2;
  padding: 2px 8px;
  border-radius: 999px;
  font-weight: 700;
  letter-spacing: .04em;
  text-transform: uppercase;
}
.header-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}
.theme-icon-btn {
  background: rgba(255,255,255,.08);
  border: 1px solid rgba(255,255,255,.15);
  color: #c7d2dc;
  width: 34px;
  height: 34px;
  border-radius: 999px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  font-size: 16px;
}

.btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 9px 16px;
  border-radius: 9px;
  font-weight: 700;
  font-size: 13.5px;
  text-decoration: none;
  cursor: pointer;
  border: 1px solid transparent;
}
.btn-primary { background: #8fd6c2; color: #0c2438; }
.btn-ghost { background: transparent; }

.main-area {
  flex: 1;
  padding-top: 32px;
  padding-bottom: 56px;
}

.status-banner {
  background: var(--navy);
  color: #fff;
  border-radius: 12px 12px 0 0;
  padding: 10px 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12.5px;
  font-weight: 600;
}
.status-left { display: flex; align-items: center; gap: 8px; }
.status-right { display: flex; align-items: center; gap: 6px; color: #fdeedc; font-family: inherit; }

.player-wrapper {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  background: #000;
  box-shadow: 0 10px 30px rgba(0,0,0,.25);
}
.player-iframe {
  width: 100%;
  height: 100%;
  border: 0;
}

.video-meta-card {
  background: var(--card);
  border: 1px solid var(--line);
  border-radius: 0 0 14px 14px;
  padding: 22px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 20px;
  flex-wrap: wrap;
  margin-bottom: 24px;
}
.video-info h1 {
  font-size: 19px;
  font-weight: 800;
  margin: 0 0 4px;
  line-height: 1.3;
}
.video-author {
  font-size: 13px;
  color: var(--ink-soft);
  margin: 0;
}
.action-buttons {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.trust-banner {
  display: flex;
  justify-content: center;
  gap: 24px;
  flex-wrap: wrap;
  padding: 18px;
  background: var(--card);
  border: 1px solid var(--line);
  border-radius: 12px;
  font-size: 13px;
  color: var(--ink-soft);
  font-weight: 600;
}
.trust-item {
  display: flex;
  align-items: center;
  gap: 8px;
}
.trust-item i {
  color: var(--teal);
  font-size: 17px;
}

.state-box {
  text-align: center;
  padding: 80px 20px;
  color: var(--ink-soft);
}
.state-card {
  background: var(--card);
  border: 1px solid var(--line);
  border-radius: 18px;
  padding: 40px;
  text-align: center;
  max-width: 540px;
  margin: 40px auto;
}
.expired-icon { font-size: 44px; margin-bottom: 12px; }
.expired-card h2 { font-size: 24px; font-weight: 800; margin: 0 0 10px; }
.expired-lead { font-size: 14px; color: var(--ink-soft); line-height: 1.6; margin: 0 0 24px; }
.expired-actions { display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; }

.watch-footer {
  background: var(--navy);
  color: #8ea0b0;
  font-size: 12px;
  text-align: center;
  padding: 20px 0;
}
</style>
