<template>
  <div class="adult-shell">
    <div v-if="sidebarOpen" class="adult-scrim" @click="sidebarOpen = false"></div>

    <!-- Playlist sidebar -->
    <aside class="adult-sidebar" :class="{ open: sidebarOpen }" aria-label="Playlists">
      <div class="adult-sidebar-head">
        <div class="adult-brand">
          <span class="adult-brand-mark">{{ activeProfile?.avatar || '🛡️' }}</span>
          <div>
            <p class="adult-brand-name">Tunza<span>Watch</span></p>
            <p class="adult-brand-sub">{{ activeProfile?.name || 'Parent' }} · Adult</p>
          </div>
        </div>
        <button class="adult-icon-btn adult-sidebar-close" @click="sidebarOpen = false" aria-label="Close playlists">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>
        </button>
      </div>

      <div class="adult-scope-tabs" role="tablist" aria-label="Playlist scope">
        <button
          type="button"
          role="tab"
          :aria-selected="scope === 'mine'"
          :class="['adult-scope-tab', { active: scope === 'mine' }]"
          @click="switchScope('mine')"
        >My playlists</button>
        <button
          type="button"
          role="tab"
          :aria-selected="scope === 'all'"
          :class="['adult-scope-tab', { active: scope === 'all' }]"
          @click="switchScope('all')"
        >Everything</button>
      </div>

      <nav class="adult-pool-list" aria-label="Video lists">
        <button
          type="button"
          class="adult-pool"
          :class="{ active: selectedPoolId === 'all' }"
          @click="selectPool('all')"
        >
          <span class="adult-pool-icon">▶</span>
          <span class="adult-pool-name">{{ scope === 'mine' ? 'All my videos' : 'All videos' }}</span>
          <span class="adult-pool-count">{{ scopeTotal }}</span>
        </button>

        <button
          v-for="pool in visiblePools"
          :key="pool.id"
          type="button"
          class="adult-pool"
          :class="{ active: selectedPoolId === pool.id }"
          @click="selectPool(pool.id)"
        >
          <span class="adult-pool-icon">{{ pool.is_personal ? '🔒' : '📂' }}</span>
          <span class="adult-pool-name">{{ pool.name }}</span>
          <span class="adult-pool-count">{{ pool.video_count ?? 0 }}</span>
        </button>

        <p v-if="!visiblePools.length" class="adult-pool-note">
          No playlists yet. The Everything tab shows the whole household library.
        </p>
      </nav>

      <div class="adult-sidebar-foot">
        <div class="adult-lock-row">
          <div>
            <p class="adult-lock-title">Screen lock</p>
            <p class="adult-lock-sub">{{ lockOn ? 'Arms while playing' : 'Off' }}</p>
          </div>
          <button
            type="button"
            role="switch"
            :aria-checked="lockOn"
            aria-label="Toggle screen lock"
            class="adult-switch"
            :class="{ on: lockOn }"
            @click="lockOn = !lockOn"
          >
            <span class="adult-switch-knob"></span>
          </button>
        </div>

        <router-link to="/curator" class="adult-side-link">
          <span>🛡️</span><span>Curator dashboard</span>
        </router-link>
        <button type="button" class="adult-side-link" @click="switchProfile">
          <span>🔄</span><span>Switch profile</span>
        </button>
      </div>
    </aside>

    <!-- Main -->
    <div class="adult-main">
      <header class="adult-top">
        <button class="adult-icon-btn adult-menu" @click="sidebarOpen = true" aria-label="Open playlists">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
        </button>

        <div class="adult-title-block">
          <h1>Tunza<span>Watch</span></h1>
          <p>{{ activePoolLabel }} · {{ filteredVideos.length }} {{ filteredVideos.length === 1 ? 'video' : 'videos' }}</p>
        </div>

        <div class="adult-top-actions">
          <button class="adult-icon-btn" @click="showSearch = !showSearch" :aria-label="showSearch ? 'Close search' : 'Search'" :aria-pressed="showSearch">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="11" cy="11" r="7" stroke="currentColor" stroke-width="2"/><path d="M20 20l-3.5-3.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
          </button>
          <button class="adult-avatar" @click="goToCurator" :title="activeProfile?.name || 'Curator'">
            {{ (activeProfile?.name || 'P').slice(0, 1) }}
          </button>
        </div>
      </header>

      <div v-if="showSearch" class="adult-search">
        <input
          v-model="searchQuery"
          type="search"
          placeholder="Search your videos..."
          aria-label="Search videos"
          class="adult-search-input"
        />
        <button v-if="searchQuery" type="button" class="adult-search-clear" @click="searchQuery = ''" aria-label="Clear search">✕</button>
      </div>

      <div class="adult-cats" aria-label="Categories">
        <button
          v-for="cat in categories"
          :key="cat"
          type="button"
          class="adult-cat"
          :class="{ active: selectedCategory === cat }"
          @click="selectedCategory = cat"
        >
          {{ cat === 'all' ? 'All' : categoryLabel(cat) }}
        </button>
      </div>

      <main class="adult-feed">
        <div v-if="loading" class="adult-loading">
          <Loader2 class="adult-spinner" />
          <p>Opening your library...</p>
        </div>

        <div v-else-if="filteredVideos.length === 0" class="adult-empty">
          <div class="adult-empty-emoji">🎬</div>
          <h3>Nothing here yet</h3>
          <p v-if="scope === 'mine'">
            This list has no videos. Switch to the <strong>Everything</strong> tab to browse the whole household library.
          </p>
          <p v-else>No videos match the current filter.</p>
          <router-link to="/curator" class="adult-empty-cta">Open curator dashboard</router-link>
        </div>

        <div v-else class="adult-grid" aria-label="Videos">
          <article v-for="video in filteredVideos" :key="video.id" class="adult-card">
            <button class="adult-thumb" @click="playVideo(video)" :aria-label="'Play ' + video.title">
              <img :src="video.thumbnail" :alt="video.title" class="adult-thumb-img" loading="lazy" />
              <span class="adult-play" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5l11 7-11 7z"/></svg>
              </span>
              <span v-if="video.duration" class="adult-duration">{{ video.duration }}</span>
            </button>
            <div class="adult-card-body">
              <h3 class="adult-card-title">{{ video.title }}</h3>
              <p class="adult-card-meta">
                <span>{{ video.author || 'Curated' }}</span>
                <span v-if="video.category_tags?.length">·</span>
                <span v-if="video.category_tags?.length">{{ categoryLabel(video.category_tags[0]) }}</span>
              </p>
            </div>
          </article>
        </div>
      </main>
    </div>

    <KidVideoPlayer
      v-if="activeVideo"
      :video="activeVideo"
      :dark="false"
      :lock-seconds="kidLockSeconds"
      :lock-optional="true"
      :show-volume="true"
      v-model:lock-enabled="lockOn"
      @close="activeVideo = null"
      @next="playNext"
      @prev="playPrev"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import { useRouter } from 'vue-router';
import { Loader2 } from 'lucide-vue-next';
import { useAuthStore } from '../stores/authStore';
import { api } from '../services/api';
import KidVideoPlayer from '../components/KidVideoPlayer.vue';

const router = useRouter();
const authStore = useAuthStore();

const ALL_KEY = '__all__';

const loading = ref(true);
const allPools = ref([]);
const poolVideos = ref({}); // poolId (or ALL_KEY) -> videos[]
const scope = ref('mine'); // 'mine' | 'all'
const selectedPoolId = ref('all');
const selectedCategory = ref('all');
const searchQuery = ref('');
const showSearch = ref(false);
const sidebarOpen = ref(false);
const activeVideo = ref(null);
const kidLockSeconds = ref(3);
const lockOn = ref(false);

const activeProfile = computed(() => authStore.activeProfile);

// Pools explicitly assigned to this adult. Owners with no explicit assignment
// fall back to the household library rather than an empty screen.
const assignedPools = computed(() => {
  const assigned = activeProfile.value?.pools || [];
  if (!assigned.length) return allPools.value;
  const byId = new Map(allPools.value.map((p) => [p.id, p]));
  return assigned.map((p) => ({ ...(byId.get(p.id) || {}), ...p }));
});

const visiblePools = computed(() => (scope.value === 'mine' ? assignedPools.value : allPools.value));

const poolIds = computed(() => {
  if (selectedPoolId.value !== 'all') return [selectedPoolId.value];
  const ids = visiblePools.value.map((p) => p.id);
  return ids.length ? ids : [ALL_KEY];
});

const rawVideos = computed(() => {
  const seen = new Set();
  const out = [];
  for (const id of poolIds.value) {
    for (const v of poolVideos.value[id] || []) {
      if (!seen.has(v.id)) {
        seen.add(v.id);
        out.push(v);
      }
    }
  }
  return out;
});

const scopeTotal = computed(() => {
  if (selectedPoolId.value !== 'all') {
    return (poolVideos.value[selectedPoolId.value] || []).length;
  }
  return rawVideos.value.length;
});

const activePoolLabel = computed(() => {
  if (selectedPoolId.value !== 'all') {
    return visiblePools.value.find((p) => p.id === selectedPoolId.value)?.name || 'Playlist';
  }
  return scope.value === 'mine' ? 'All my videos' : 'All videos';
});

const categories = computed(() => {
  const set = new Set();
  for (const v of rawVideos.value) {
    for (const tag of v.category_tags || []) {
      const t = String(tag).toLowerCase().trim();
      if (t) set.add(t);
    }
  }
  return ['all', ...Array.from(set).sort((a, b) => a.localeCompare(b))];
});

const filteredVideos = computed(() => {
  let list = rawVideos.value;
  if (selectedCategory.value !== 'all') {
    list = list.filter((v) => (v.category_tags || []).map((t) => String(t).toLowerCase()).includes(selectedCategory.value));
  }
  if (searchQuery.value.trim()) {
    const q = searchQuery.value.toLowerCase();
    list = list.filter(
      (v) => (v.title || '').toLowerCase().includes(q) || (v.author || '').toLowerCase().includes(q)
    );
  }
  return list;
});

function categoryLabel(tag) {
  return String(tag)
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

async function ensureVideos(id) {
  if (poolVideos.value[id]) return poolVideos.value[id];
  const videos = id === ALL_KEY ? await api.getVideos() : await api.getPoolVideos(id);
  const list = Array.isArray(videos) ? videos : [];
  poolVideos.value = { ...poolVideos.value, [id]: list };
  return list;
}

async function loadScope() {
  const ids = visiblePools.value.map((p) => p.id);
  const targets = ids.length ? ids : [ALL_KEY];
  await Promise.all(targets.map((id) => ensureVideos(id).catch(() => [])));
}

async function switchScope(next) {
  if (scope.value === next) return;
  scope.value = next;
  selectedPoolId.value = 'all';
  selectedCategory.value = 'all';
  loading.value = true;
  try {
    await loadScope();
  } finally {
    loading.value = false;
  }
}

async function selectPool(id) {
  selectedPoolId.value = id;
  selectedCategory.value = 'all';
  sidebarOpen.value = false;
  if (id === 'all') {
    loading.value = true;
    try { await loadScope(); } finally { loading.value = false; }
    return;
  }
  loading.value = true;
  try {
    await ensureVideos(id);
  } catch (_) {
    // Leave the pool empty; the empty state explains it.
  } finally {
    loading.value = false;
  }
}

function playVideo(video) {
  activeVideo.value = video;
}

const playlist = computed(() => (filteredVideos.value.length > 1 ? filteredVideos.value : rawVideos.value));

function playNext() {
  const list = playlist.value;
  if (!activeVideo.value || list.length <= 1) return;
  const idx = list.findIndex((v) => v.id === activeVideo.value.id);
  activeVideo.value = list[(idx + 1) % list.length];
}

function playPrev() {
  const list = playlist.value;
  if (!activeVideo.value || list.length <= 1) return;
  const idx = list.findIndex((v) => v.id === activeVideo.value.id);
  activeVideo.value = list[(idx - 1 + list.length) % list.length];
}

function goToCurator() {
  router.push('/curator');
}

function switchProfile() {
  authStore.lockCurator();
  router.push('/profiles');
}

const lockKey = computed(() => `tunza_adult_lock_${activeProfile.value?.id || 'anon'}`);

function loadLockPref() {
  try {
    const raw = localStorage.getItem(lockKey.value);
    return raw === null ? false : raw === '1';
  } catch (_) {
    return false;
  }
}

watch(lockOn, (value) => {
  try { localStorage.setItem(lockKey.value, value ? '1' : '0'); } catch (_) {}
});

async function fetchKidLockSeconds() {
  try {
    const res = await api.getKidLockSeconds();
    const s = Number(res?.seconds);
    if (Number.isFinite(s) && s >= 0) kidLockSeconds.value = s;
  } catch (_) { /* keep default */ }
}

onMounted(async () => {
  if (!authStore.activeProfile) {
    router.push('/profiles');
    return;
  }
  if (authStore.activeProfile.type !== 'adult') {
    router.push('/kid');
    return;
  }

  lockOn.value = loadLockPref();

  try { await authStore.fetchProfiles(); } catch (_) {}

  try {
    allPools.value = await api.getPools();
  } catch (_) {
    allPools.value = [];
  }

  try {
    await Promise.all([loadScope(), fetchKidLockSeconds()]);
  } finally {
    loading.value = false;
  }
});
</script>

<style scoped>
.adult-shell {
  min-height: 100vh;
  background: var(--paper, #f4fbf7);
  color: var(--ink, #12233a);
  display: flex;
  overscroll-behavior-y: contain;
}

/* ── Sidebar ─────────────────────────────────────────────── */
.adult-sidebar {
  position: fixed;
  inset: 0 auto 0 0;
  width: 264px;
  max-width: 84vw;
  z-index: 60;
  background: var(--card, #fff);
  border-right: 1px solid var(--line, #e7e2d6);
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 18px 14px;
  transform: translateX(-102%);
  transition: transform .22s ease;
  overflow-y: auto;
}
.adult-sidebar.open { transform: translateX(0); box-shadow: 0 0 40px rgba(0,0,0,.18); }
.adult-scrim {
  position: fixed; inset: 0; z-index: 55; background: rgba(3, 20, 15, .42);
  backdrop-filter: blur(2px);
}

.adult-sidebar-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.adult-brand { display: flex; align-items: center; gap: 10px; min-width: 0; }
.adult-brand-mark {
  width: 38px; height: 38px; border-radius: 12px; display: grid; place-items: center;
  font-size: 19px; background: var(--teal, #1d8f76); color: #fff; flex: 0 0 38px;
}
.adult-brand-name { margin: 0; font-size: 16px; font-weight: 800; letter-spacing: -.02em; line-height: 1.1; }
.adult-brand-name span { color: var(--teal, #1d8f76); margin-left: 2px; }
.adult-brand-sub { margin: 2px 0 0; font-size: 11px; color: var(--ink-soft, #5b6f84); }
.adult-sidebar-close { display: inline-grid; }

.adult-scope-tabs {
  display: grid; grid-template-columns: 1fr 1fr; gap: 4px; padding: 4px;
  border-radius: 12px; background: var(--bg-app, rgba(0,0,0,.05));
}
.adult-scope-tab {
  border: 0; border-radius: 9px; padding: 8px 6px; font: inherit; font-size: 11.5px;
  font-weight: 700; color: var(--ink-soft, #5b6f84); background: transparent; cursor: pointer;
  transition: background .15s ease, color .15s ease;
}
.adult-scope-tab.active {
  background: var(--card, #fff); color: var(--ink, #12233a);
  box-shadow: 0 1px 4px rgba(0,0,0,.08);
}

.adult-pool-list { display: flex; flex-direction: column; gap: 2px; flex: 1; min-height: 60px; }
.adult-pool {
  border: 0; background: transparent; color: var(--ink, #12233a);
  display: flex; align-items: center; gap: 9px; width: 100%;
  padding: 9px 10px; border-radius: 10px; cursor: pointer; text-align: left; font: inherit;
  transition: background .15s ease;
}
.adult-pool:hover { background: var(--bg-app, rgba(0,0,0,.05)); }
.adult-pool.active {
  background: var(--accent-soft, rgba(29,143,118,.14));
  color: var(--teal, #1d8f76); font-weight: 700;
}
.adult-pool-icon { width: 20px; text-align: center; font-size: 12px; flex: 0 0 20px; }
.adult-pool-name { flex: 1; min-width: 0; font-size: 12.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.adult-pool-count { font-size: 10.5px; font-weight: 700; opacity: .7; }
.adult-pool-note { font-size: 11px; color: var(--ink-soft, #5b6f84); padding: 10px; margin: 0; line-height: 1.5; }

.adult-sidebar-foot { border-top: 1px solid var(--line, #e7e2d6); padding-top: 12px; display: flex; flex-direction: column; gap: 6px; }
.adult-lock-row { display: flex; align-items: center; justify-content: space-between; padding: 2px 2px 8px; }
.adult-lock-title { margin: 0; font-size: 12px; font-weight: 700; }
.adult-lock-sub { margin: 1px 0 0; font-size: 10.5px; color: var(--ink-soft, #5b6f84); }
.adult-switch {
  width: 42px; height: 24px; border-radius: 999px; border: 0; padding: 0;
  background: rgba(0,0,0,.16); position: relative; cursor: pointer; transition: background .18s ease; flex: 0 0 42px;
}
.adult-switch.on { background: var(--teal, #1d8f76); }
.adult-switch-knob {
  position: absolute; top: 3px; left: 3px; width: 18px; height: 18px; border-radius: 50%;
  background: #fff; box-shadow: 0 1px 4px rgba(0,0,0,.25); transition: transform .18s ease;
}
.adult-switch.on .adult-switch-knob { transform: translateX(18px); }
.adult-side-link {
  border: 0; background: transparent; color: var(--ink, #12233a); text-decoration: none;
  display: flex; align-items: center; gap: 9px; padding: 9px 10px; border-radius: 10px;
  font: inherit; font-size: 12px; font-weight: 600; cursor: pointer; text-align: left;
}
.adult-side-link:hover { background: var(--bg-app, rgba(0,0,0,.05)); }

/* ── Main column ─────────────────────────────────────────── */
.adult-main { flex: 1; min-width: 0; padding-bottom: 32px; }

.adult-top {
  position: sticky; top: 0; z-index: 40;
  background: var(--paper, #f4fbf7);
  display: flex; align-items: center; gap: 10px;
  padding: 10px 16px;
}
.adult-menu { display: inline-grid; }
.adult-title-block { flex: 1; min-width: 0; }
.adult-title-block h1 {
  margin: 0; font-size: 20px; font-weight: 800; letter-spacing: -.03em; line-height: 1.1;
}
.adult-title-block h1 span { color: var(--teal, #1d8f76); }
.adult-title-block p {
  margin: 2px 0 0; font-size: 11px; color: var(--ink-soft, #5b6f84);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.adult-top-actions { display: flex; align-items: center; gap: 4px; }
.adult-icon-btn {
  width: 40px; height: 40px; border: 0; background: transparent; color: var(--ink, #12233a);
  border-radius: 50%; display: grid; place-items: center; cursor: pointer;
}
.adult-icon-btn:hover { background: rgba(0,0,0,.05); }
.adult-avatar {
  width: 32px; height: 32px; border-radius: 50%; border: 0; cursor: pointer;
  background: #7a5a44; color: #fff; font-size: 13px; font-weight: 700;
  display: grid; place-items: center;
}

.adult-search { position: sticky; top: 56px; z-index: 39; background: var(--paper, #f4fbf7); padding: 0 16px 10px; display: flex; gap: 8px; align-items: center; }
.adult-search-input {
  width: 100%; padding: 10px 14px; border-radius: 10px; border: 1px solid var(--line, #e7e2d6);
  background: var(--card, #fff); color: var(--ink, #12233a); font: inherit; font-size: 14px; outline: none;
}
.adult-search-input:focus { border-color: var(--teal, #1d8f76); }
.adult-search-clear { border: 0; background: transparent; color: var(--ink-soft, #5b6f84); font-size: 15px; padding: 8px; cursor: pointer; }

.adult-cats {
  position: sticky; top: 56px; z-index: 30; background: var(--paper, #f4fbf7);
  display: flex; gap: 10px; overflow-x: auto; padding: 6px 16px 14px; scrollbar-width: none;
}
.adult-cats::-webkit-scrollbar { display: none; }
.adult-cat {
  padding: 9px 15px; border-radius: 999px; font-size: 12.5px; font-weight: 700;
  background: var(--bg-app, rgba(0,0,0,.05)); border: 0; color: var(--ink, #12233a);
  cursor: pointer; white-space: nowrap; transition: background .15s ease, color .15s ease, transform .15s ease;
}
.adult-cat:active { transform: scale(.96); }
.adult-cat.active { background: var(--teal, #1d8f76); color: #fff; }

.adult-feed { max-width: 1280px; margin: 0 auto; }
.adult-loading { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 80px 20px; color: var(--ink-soft, #5b6f84); font-size: 13px; gap: 10px; }
.adult-spinner { width: 30px; height: 30px; animation: adult-spin 1s linear infinite; color: var(--teal, #1d8f76); }
@keyframes adult-spin { to { transform: rotate(360deg); } }

.adult-grid { display: grid; grid-template-columns: 1fr; gap: 8px; padding-bottom: 24px; }
.adult-card { background: transparent; border: 0; display: flex; flex-direction: column; }
.adult-thumb {
  position: relative; aspect-ratio: 16/9; background: #dfe7e2; overflow: hidden;
  border-radius: 0; border: 0; padding: 0; margin: 0; cursor: pointer; display: block; width: 100%;
}
.adult-thumb-img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform .35s ease; }
.adult-thumb:active .adult-thumb-img { transform: scale(1.01); }
.adult-play {
  position: absolute; right: 12px; bottom: 12px; width: 42px; height: 42px; border-radius: 50%;
  background: rgba(0,0,0,.45); color: #fff; display: grid; place-items: center; backdrop-filter: blur(4px);
}
.adult-duration {
  position: absolute; bottom: 12px; left: 12px; background: rgba(0,0,0,.78); color: #fff;
  font-size: 11px; font-weight: 700; padding: 3px 6px; border-radius: 6px;
}
.adult-card-body { padding: 10px 16px; }
.adult-card-title {
  margin: 0; font-size: 15px; font-weight: 600; line-height: 1.35;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}
.adult-card-meta { margin: 4px 0 0; font-size: 12px; color: var(--ink-soft, #5b6f84); display: flex; gap: 5px; }

.adult-empty { text-align: center; padding: 64px 24px; background: var(--card, #fff); border: 1px solid var(--line, #e7e2d6); border-radius: 24px; max-width: 520px; margin: 32px auto; }
.adult-empty-emoji { font-size: 44px; margin-bottom: 10px; }
.adult-empty h3 { margin: 0 0 6px; font-size: 18px; }
.adult-empty p { margin: 0 0 18px; font-size: 12.5px; color: var(--ink-soft, #5b6f84); line-height: 1.6; }
.adult-empty-cta {
  display: inline-block; padding: 11px 20px; border-radius: 12px; background: var(--teal, #1d8f76);
  color: #fff; font-size: 12.5px; font-weight: 700; text-decoration: none;
}

@media (min-width: 900px) {
  .adult-sidebar { position: sticky; top: 0; height: 100vh; transform: none; box-shadow: none; }
  .adult-sidebar-close, .adult-menu { display: none; }
  .adult-scrim { display: none; }
  .adult-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px 16px; padding: 0 16px 24px; }
  .adult-thumb { border-radius: 12px; }
  .adult-card-body { padding: 10px 0; }
}
@media (min-width: 1280px) {
  .adult-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
</style>
