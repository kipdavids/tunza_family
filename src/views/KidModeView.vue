<template>
  <div class="kid-mode-wrapper select-none">
    <!-- Top Header Bar (YouTube-mobile style: clean, minimal) -->
    <!-- Top Header Bar (clean, minimal) -->
    <header class="kid-top-bar">
      <div class="kid-profile-section">
        <div class="kid-avatar" aria-hidden="true">{{ activeProfile?.avatar || '🧒' }}</div>
        <h2 class="kid-profile-name">Tunza<span class="brand-accent">Kids</span></h2>
      </div>

      <div class="top-actions">
        <button class="icon-btn" @click="showSearch = !showSearch" :aria-label="showSearch ? 'Close search' : 'Search'" :aria-pressed="showSearch">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="11" cy="11" r="7" stroke="currentColor" stroke-width="2"/><path d="M20 20l-3.5-3.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
        </button>
        <button class="avatar-btn" @click="openParentLock" aria-label="Parent options">
          <span class="avatar-dot">{{ (activeProfile?.name || 'K').slice(0,1) }}</span>
        </button>
      </div>
    </header>

    <div v-if="showSearch" class="search-sheet">
      <input
        v-model="searchQuery"
        type="search"
        :placeholder="'Search ' + (activeProfile?.name || '') + ' videos...'"
        class="search-input"
        autofocus
      />
      <button v-if="searchQuery" @click="searchQuery = ''" class="search-clear" aria-label="Clear search">âœ•</button>
    </div>

    <!-- Main Content Stream Area -->
    <main class="kid-stream-container">

      <!-- Category chips (YouTube-style horizontal scroll) -->
      <div class="kid-category-bar" aria-label="Categories">
        <button
          v-for="cat in availableCategories"
          :key="cat.id"
          type="button"
          :class="['kid-cat-chip', { active: selectedCategory === cat.id }]"
          @click="selectedCategory = cat.id"
        >
          {{ cat.label.replace(/^[^\s]+\s/, '') }}
        </button>
      </div>

      <!-- Loading State -->
      <div v-if="loading" class="flex flex-col items-center justify-center py-20 text-[#8fb0a3]">
        <Loader2 class="w-8 h-8 animate-spin text-teal-500 mb-3" />
        <p class="text-sm font-medium">Opening safe video stream...</p>
      </div>

      <!-- Empty State with Parent Approval CTA -->
      <div v-else-if="filteredVideos.length === 0" class="kid-empty-box">
        <div class="text-5xl mb-4">{{ isToddler ? 'ðŸ§¸' : isKid ? 'ðŸŽˆ' : isTween ? 'ðŸš€' : 'âš¡' }}</div>
        <h3 class="text-xl font-bold mb-2">No videos yet in this pool</h3>
        <p class="text-xs opacity-70 max-w-sm mx-auto mb-6">
          Ask a parent to approve curated videos for {{ activeProfile?.name }}'s safe library.
        </p>
        <button
          @click="openParentLock"
          class="kid-approve-btn"
        >
          <Lock class="w-4 h-4" />
          <span>Ask Parent to Approve Content</span>
        </button>
      </div>

      <!-- Video feed (hero video + collapsible title) -->
      <div v-else class="kid-video-grid" aria-label="Videos">
        <article
          v-for="(video, idx) in filteredVideos"
          :key="video.id"
          class="kid-video-card"
        >
          <button class="kid-thumb-box" @click="playVideo(video)" :aria-label="'Play ' + video.title">
            <img :src="video.thumbnail" :alt="video.title" class="kid-thumb-img" loading="lazy" />
            <span class="play-pill" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5l11 7-11 7z"/></svg>
            </span>
            <span v-if="video.duration" class="kid-thumb-duration">{{ video.duration }}</span>
          </button>
          <div class="kid-video-details">
            <div class="card-meta">
              <h3 class="kid-video-title">{{ video.title }}</h3>
              <details class="title-details">
                <summary class="title-more">More</summary>
                <div class="kid-video-author">
                  <span>{{ video.author || 'Curated' }}</span>
                  <span class="meta-dot">Â·</span>
                  <span>{{ (video.category_tags && video.category_tags[0]) || 'Safe for kids' }}</span>
                </div>
              </details>
            </div>
          </div>
        </article>
      </div>
    </main>

    <!-- Video Player Modal -->
    <KidVideoPlayer
      v-if="activeVideo"
      :video="activeVideo"
      :dark="false"
      :lock-seconds="kidLockSeconds"
      @close="activeVideo = null"
      @next="playNext"
      @prev="playPrev"
    />

    <!-- Parental PIN Verification Modal -->
    <PinModal
      v-if="showPinModal"
      title="Parent Verification"
      :loading="pinLoading"
      :error-message="pinErrorMessage"
      @cancel="closePinModal"
      @submit="verifyParentExitPin"
      @success="onParentPinSuccess"
    />

    <!-- In-Context Parent Approval & Control Sheet -->
    <div
      v-if="showParentControlModal"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4"
    >
      <div class="kid-parent-modal">
        <button @click="showParentControlModal = false" class="absolute top-5 right-5 opacity-60 hover:opacity-100 text-xl p-1 rounded-lg transition">âœ•</button>

        <div class="flex items-center space-x-3 mb-4">
          <div class="w-11 h-11 rounded-2xl bg-teal-500/20 border border-teal-500/40 flex items-center justify-center text-2xl">ðŸ›¡ï¸</div>
          <div>
            <h3 class="text-lg font-bold leading-tight">Parent Approval &amp; Controls</h3>
            <p class="text-xs opacity-70">Profile: <strong>{{ activeProfile?.name }}</strong> Â· {{ activeProfile?.age_band }} yrs</p>
          </div>
        </div>

        <div class="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl flex items-center space-x-2.5 mb-5 text-xs text-emerald-500">
          <span class="text-base">âœ“</span>
          <span>Parent PIN verified. Approve content or switch profiles without leaving Safe Stream.</span>
        </div>

        <!-- Quick Approve Starter Pack -->
        <div class="kid-modal-pack-card">
          <div class="flex items-center justify-between mb-1.5">
            <span class="text-xs font-bold uppercase tracking-wider">âœ¨ Curated Age Pack</span>
            <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-teal-500/20 text-teal-600 border border-teal-500/30">Recommended</span>
          </div>
          <p class="text-xs opacity-70 mb-3">Load verified educational lessons calibrated for {{ activeProfile?.age_band }} yrs.</p>
          <button
            @click="handleQuickApproveStarterPack"
            :disabled="isApproving"
            class="w-full py-2.5 px-4 rounded-xl bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-white font-semibold text-xs transition shadow flex items-center justify-center space-x-2"
          >
            <Loader2 v-if="isApproving" class="w-3.5 h-3.5 animate-spin" />
            <span>{{ isApproving ? 'Loading...' : 'Load ' + (activeProfile?.age_band) + ' yrs Curated Videos' }}</span>
          </button>
        </div>

        <!-- Quick Approve Custom URL -->
        <div class="kid-modal-pack-card">
          <span class="text-xs font-bold uppercase tracking-wider block mb-2">ðŸ”— Approve a Video Link</span>
          <div class="flex gap-2">
            <input
              v-model="quickApproveUrl"
              type="url"
              placeholder="Paste YouTube or Vimeo link..."
              class="flex-1 kid-search-input"
            />
            <button
              @click="handleQuickApproveUrl"
              :disabled="!quickApproveUrl || isApproving"
              class="py-2 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold text-xs transition whitespace-nowrap"
            >Approve</button>
          </div>
          <p v-if="quickApproveMessage" class="text-[11px] text-emerald-500 mt-2 font-medium">{{ quickApproveMessage }}</p>
        </div>

        <!-- Action Buttons -->
        <div class="space-y-2.5 pt-2 border-t border-line">
          <div class="grid grid-cols-2 gap-2.5">
            <button @click="handleSwitchProfile" class="py-2.5 px-3 rounded-xl kid-btn-ghost text-xs font-semibold transition flex items-center justify-center space-x-1.5">
              <span>ðŸ”„ Switch Profile</span>
            </button>
            <button @click="handleEnterCuratorDashboard" class="py-2.5 px-3 rounded-xl kid-btn-accent text-xs font-semibold transition flex items-center justify-center space-x-1.5">
              <span>ðŸ›¡ï¸ Curator Center</span>
            </button>
          </div>
          <button @click="showParentControlModal = false" class="w-full py-2.5 px-3 rounded-xl bg-transparent opacity-60 hover:opacity-100 text-xs font-medium transition">
            â† Back to {{ activeProfile?.name }}'s Safe Stream
          </button>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { Lock, Loader2 } from 'lucide-vue-next';
import { useAuthStore } from '../stores/authStore';
import { api } from '../services/api';
import KidVideoPlayer from '../components/KidVideoPlayer.vue';
import PinModal from '../components/PinModal.vue';

const router = useRouter();
const authStore = useAuthStore();

const loading = ref(true);
const poolVideos = ref([]);
const activeVideo = ref(null);
const selectedAccount = ref('all');
const selectedCategory = ref('all');
const searchQuery = ref('');
const showSearch = ref(false);

const showPinModal = ref(false);
const pinLoading = ref(false);
const pinErrorMessage = ref('');
const showParentControlModal = ref(false);
const verifiedParentPin = ref('');
const quickApproveUrl = ref('');
const quickApproveMessage = ref('');
const isApproving = ref(false);

const activeProfile = computed(() => authStore.activeProfile);

// Toddler screen lock (idle timeout is parent-controlled, stored per account)
const kidLockSeconds = ref(3);


const fetchKidLockSeconds = async () => {
  try {
    const res = await api.getKidLockSeconds();
    const s = Number(res?.seconds);
    if (Number.isFinite(s) && s >= 0) kidLockSeconds.value = s;
  } catch (e) { /* keep default 3s */ }
};
const ageBand = computed(() => activeProfile.value?.age_band || '5-8');

const isToddler = computed(() => ['0-2', '0-4'].includes(ageBand.value));
const isKid = computed(() => ['3-5', '5-8'].includes(ageBand.value));
const isTween = computed(() => ['6-9', '9-12'].includes(ageBand.value));
const isTeen = computed(() => ['13-17', '13+'].includes(ageBand.value));

const ageBandBadge = computed(() => {
  if (isToddler.value) return '0â€“4 yrs Â· Toddler';
  if (isKid.value) return '5â€“8 yrs Â· CBC Junior';
  if (isTween.value) return '9â€“12 yrs Â· Tween Maker';
  if (isTeen.value) return '13+ yrs Â· Student Academy';
  return ageBand.value + ' yrs Â· Safe Stream';
});

const ageBandSubtitle = computed(() => {
  if (isToddler.value) return 'Sensory rhymes, calming lullabies & gentle animal safari';
  if (isKid.value) return 'CBC math adventures, SciShow lessons & phonics stories';
  if (isTween.value) return 'Robotics builds, space exploration, and beginner coding';
  if (isTeen.value) return 'Physics documentaries, calculus review & world history';
  return 'Curated safe content from approved creators';
});

// Profile-specific Categories Mapping (Identical to Simulator)
const profileCategoriesMap = {
  toddler: [
    { id: 'all', label: 'ðŸŒŸ All Videos' },
    { id: 'Sensory', label: 'ðŸŽµ Sensory & Music' },
    { id: 'Numbers', label: 'ðŸ”¢ Counting & ABCs' },
    { id: 'Animals', label: 'ðŸ¦ Animals & Wildlife' },
    { id: 'Stories', label: 'ðŸ§¸ Bedtime Lullabies' }
  ],
  cbc_junior: [
    { id: 'all', label: 'ðŸŒŸ All Lessons' },
    { id: 'Math', label: 'ðŸ“ CBC Math & Logic' },
    { id: 'Science', label: 'ðŸ”¬ SciShow & Earth' },
    { id: 'Phonics', label: 'ðŸ“– Reading & Phonics' },
    { id: 'Crafts', label: 'ðŸŽ¨ Art & Drawing' }
  ],
  tween_stem: [
    { id: 'all', label: 'ðŸŒŸ All Projects' },
    { id: 'Engineering', label: 'ðŸ”§ Maker Builds' },
    { id: 'Robotics', label: 'ðŸ¤– Coding & Games' },
    { id: 'Space', label: 'ðŸš€ Space & Cosmos' },
    { id: 'Nature', label: 'ðŸŒ¿ Wild Earth Docs' }
  ],
  student_teen: [
    { id: 'all', label: 'ðŸŒŸ All Study Pools' },
    { id: 'Physics', label: 'âš¡ Physics & Calculus' },
    { id: 'History', label: 'ðŸ›ï¸ World & African History' },
    { id: 'Coding', label: 'ðŸ’» Computer Science & AI' },
    { id: 'Biology', label: 'ðŸ§¬ Biology & Genetics' }
  ]
};

const availableCategories = computed(() => {
  const profileKey = isToddler.value ? 'toddler' : isKid.value ? 'cbc_junior' : isTween.value ? 'tween_stem' : 'student_teen';
  return profileCategoriesMap[profileKey] || [
    { id: 'all', label: 'ðŸŒŸ All Lessons' }
  ];
});

const availableAccounts = computed(() => {
  const map = new Map();
  for (const v of poolVideos.value) {
    const author = v.author?.trim() || 'Curated Creator';
    map.set(author, (map.get(author) || 0) + 1);
  }
  return Array.from(map.entries()).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
});

onMounted(async () => {
  if (!authStore.activeProfile) {
    router.push('/profiles');
    return;
  }
  await Promise.all([loadKidVideos(), fetchKidLockSeconds()]);
});

const loadKidVideos = async () => {
  loading.value = true;
  try {
    const assignedPools = activeProfile.value?.pools || [];
    let allVids = [];

    for (const pool of assignedPools) {
      try {
        const vids = await api.getPoolVideos(pool.id);
        allVids.push(...vids);
      } catch (e) { /* skip failed pool */ }
    }

    // Fallback: calibrated age-band pool
    if (allVids.length === 0) {
      let fallbackPool = 'pool_kids';
      if (isToddler.value) fallbackPool = 'pool_toddler';
      else if (isTween.value) fallbackPool = 'pool_tweens';
      else if (isTeen.value) fallbackPool = 'pool_teens';
      try { allVids = await api.getPoolVideos(fallbackPool); } catch (e) { /* skip */ }
    }
    // Last resort: pool_general
    if (allVids.length === 0) {
      try { allVids = await api.getPoolVideos('pool_general'); } catch (e) { /* skip */ }
    }

    // Deduplicate by id
    const uniqueMap = new Map();
    for (const v of allVids) {
      if (!uniqueMap.has(v.id)) uniqueMap.set(v.id, v);
    }
    poolVideos.value = Array.from(uniqueMap.values());
  } catch (err) {
    console.error('Error loading kid videos:', err);
  } finally {
    loading.value = false;
  }
};

const filteredVideos = computed(() => {
  let list = poolVideos.value;
  if (selectedAccount.value !== 'all') {
    list = list.filter(v => v.author?.trim() === selectedAccount.value);
  }
  if (selectedCategory.value !== 'all') {
    list = list.filter(v => (v.category_tags || []).includes(selectedCategory.value));
  }
  if (searchQuery.value.trim()) {
    const q = searchQuery.value.toLowerCase();
    list = list.filter(v =>
      (v.title || '').toLowerCase().includes(q) ||
      (v.author || '').toLowerCase().includes(q)
    );
  }
  return list;
});

const activeAccountPlaylist = computed(() => {
  if (!activeVideo.value) return filteredVideos.value;
  const targetAuthor = activeVideo.value.author?.trim();
  if (targetAuthor) {
    const matches = poolVideos.value.filter(v => v.author?.trim() === targetAuthor);
    if (matches.length > 1) return matches;
  }
  return filteredVideos.value.length > 1 ? filteredVideos.value : poolVideos.value;
});

const playVideo = (video) => { activeVideo.value = video; };

const playNext = () => {
  const list = activeAccountPlaylist.value.length > 1 ? activeAccountPlaylist.value : poolVideos.value;
  if (!activeVideo.value || list.length <= 1) return;
  const idx = list.findIndex(v => v.id === activeVideo.value.id);
  activeVideo.value = list[(idx + 1) % list.length];
};

const playPrev = () => {
  const list = activeAccountPlaylist.value.length > 1 ? activeAccountPlaylist.value : poolVideos.value;
  if (!activeVideo.value || list.length <= 1) return;
  const idx = list.findIndex(v => v.id === activeVideo.value.id);
  activeVideo.value = list[(idx - 1 + list.length) % list.length];
};

const playSelect = (video) => { activeVideo.value = video; };

// â”€â”€ Parental PIN Flow â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

const openParentLock = () => {
  pinErrorMessage.value = '';
  showPinModal.value = true;
};

const closePinModal = () => {
  showPinModal.value = false;
  pinErrorMessage.value = '';
  pinLoading.value = false;
};

/**
 * Called by PinModal @submit event.
 * Uses verifyParentPinOnly so we do NOT switch the active profile.
 */
const verifyParentExitPin = async (input) => {
  const pin = typeof input === 'object' && input !== null ? input.pin : input;
  pinLoading.value = true;
  pinErrorMessage.value = '';

  try {
    const verified = await authStore.verifyParentPinOnly(pin);
    if (verified) {
      verifiedParentPin.value = pin;
      showPinModal.value = false;
      onParentPinSuccess();
    } else {
      pinErrorMessage.value = 'Incorrect Parent PIN. Please try again.';
      if (typeof input === 'object' && input?.onError) {
        input.onError(pinErrorMessage.value);
      }
    }
  } catch (err) {
    pinErrorMessage.value = err.message || 'PIN verification failed';
    if (typeof input === 'object' && input?.onError) {
      input.onError(pinErrorMessage.value);
    }
  } finally {
    pinLoading.value = false;
  }
};

/**
 * Called by PinModal @success event â€” show Parental Control Sheet.
 * NEVER routes to /curator from here â€” that's a deliberate design choice.
 */
const onParentPinSuccess = () => {
  showPinModal.value = false;
  pinErrorMessage.value = '';
  quickApproveMessage.value = '';
  showParentControlModal.value = true;
};

// â”€â”€ Parental Control Sheet Actions â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

const handleQuickApproveStarterPack = async () => {
  if (!activeProfile.value) return;
  isApproving.value = true;
  quickApproveMessage.value = '';
  try {
    await authStore.quickApproveForKid(activeProfile.value.id, {
      pin: verifiedParentPin.value
    });
    await loadKidVideos();
    quickApproveMessage.value = 'âœ“ Age-curated videos loaded for ' + activeProfile.value.name + '!';
    setTimeout(() => { showParentControlModal.value = false; }, 1400);
  } catch (err) {
    quickApproveMessage.value = 'Failed: ' + (err.message || 'Unknown error');
  } finally {
    isApproving.value = false;
  }
};

const handleQuickApproveUrl = async () => {
  if (!quickApproveUrl.value || !activeProfile.value) return;
  isApproving.value = true;
  quickApproveMessage.value = '';
  try {
    await authStore.quickApproveForKid(activeProfile.value.id, {
      pin: verifiedParentPin.value,
      video_url: quickApproveUrl.value
    });
    await loadKidVideos();
    quickApproveMessage.value = 'âœ“ Video approved and added to library!';
    quickApproveUrl.value = '';
    setTimeout(() => { showParentControlModal.value = false; }, 1400);
  } catch (err) {
    quickApproveMessage.value = 'Error: ' + (err.message || 'Unknown error');
  } finally {
    isApproving.value = false;
  }
};

/** Go back to profile picker â€” does NOT enter curator */
const handleSwitchProfile = () => {
  showParentControlModal.value = false;
  authStore.lockCurator();
  router.push('/profiles');
};

/**
 * The ONLY path that legitimately goes to /curator from KidMode.
 * Requires the PIN to have already been verified (verifiedParentPin set).
 * Calls verifyAdultPin to properly unlock the curator and switch the active profile.
 */
const handleEnterCuratorDashboard = async () => {
  showParentControlModal.value = false;
  const adultProfile = authStore.profiles.find(p => p.type === 'adult');
  if (adultProfile && verifiedParentPin.value) {
    await authStore.verifyAdultPin(adultProfile.id, verifiedParentPin.value);
  }
  router.push('/curator');
};
</script>

<style scoped>
.kid-mode-wrapper {
  min-height: 100vh;
  background: var(--paper);
  color: var(--ink);
  padding-bottom: 40px;
  overscroll-behavior-y: contain;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
}

.kid-top-bar {
  position: sticky;
  top: 0;
  z-index: 40;
  background: var(--paper);
  padding: 10px 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.kid-profile-section {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.kid-avatar {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  background: var(--teal);
  color: #fff;
  display: grid;
  place-items: center;
  font-size: 18px;
  flex: 0 0 34px;
}

.brand-block { min-width: 0; }
.kid-profile-name {
  font-size: 20px;
  font-weight: 800;
  color: var(--ink);
  letter-spacing: -0.03em;
  margin: 0;
  line-height: 1.1;
}
.brand-accent { color: var(--teal); margin-left: 2px; }
.kid-subtitle {
  font-size: 11px;
  color: var(--ink-soft);
  margin: 2px 0 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.top-actions { display: flex; align-items: center; gap: 4px; }
.icon-btn, .avatar-btn {
  width: 40px; height: 40px; border: 0; background: transparent; color: var(--ink);
  border-radius: 50%; display: grid; place-items: center; cursor: pointer;
}
.icon-btn:hover, .avatar-btn:hover { background: rgba(0,0,0,.05); }
.avatar-dot {
  width: 28px; height: 28px; border-radius: 50%; background: #7a5a44; color: #fff;
  display: grid; place-items: center; font-size: 13px; font-weight: 700;
}
.search-sheet {
  position: sticky; top: 56px; z-index: 39; background: var(--paper);
  padding: 0 16px 10px; display: flex; gap: 8px; align-items: center;
}
.search-input {
  width: 100%; padding: 10px 14px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--card); color: var(--ink); font: inherit; font-size: 14px; outline: none;
}
.search-input:focus { border-color: var(--teal); }
.search-clear { border: 0; background: transparent; color: var(--ink-soft); font-size: 16px; padding: 8px; cursor: pointer; }

.kid-stream-container {
  max-width: 1280px;
  margin: 0 auto;
  padding: 0 0 24px;
}

.kid-category-bar {
  position: sticky;
  top: 56px;
  z-index: 30;
  background: var(--paper);
  display: flex;
  gap: 10px;
  overflow-x: auto;
  padding: 6px 16px 14px;
  margin-bottom: 4px;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
  scroll-snap-type: x proximity;
}
.kid-category-bar::-webkit-scrollbar { display: none; }

.kid-cat-chip {
  padding: 10px 16px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 700;
  background: var(--bg-app, rgba(0,0,0,.05));
  border: 0;
  color: var(--ink);
  cursor: pointer;
  white-space: nowrap;
  scroll-snap-align: start;
  transition: transform .15s ease, background-color .15s ease;
}
.kid-cat-chip:active { transform: scale(.96); }
.kid-cat-chip.active {
  background: var(--teal);
  color: #fff;
  box-shadow: 0 6px 16px var(--accent-soft);
}

.kid-video-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 8px;
  padding-bottom: 24px;
  scroll-behavior: smooth;
}

.kid-video-card {
  content-visibility: auto;
  contain-intrinsic-size: auto 300px;
  background: transparent;
  border: 0;
  overflow: visible;
  display: flex;
  flex-direction: column;
  scroll-snap-align: start;
  scroll-margin-top: 112px;
  -webkit-tap-highlight-color: transparent;
}

.kid-thumb-box {
  position: relative;
  aspect-ratio: 16/9;
  background: #dfe7e2;
  overflow: hidden;
  border-radius: 0;
  border: 0;
  padding: 0;
  margin: 0;
  cursor: pointer;
  display: block;
  width: 100%;
}
.kid-thumb-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  transition: transform .35s ease;
}
.kid-thumb-box:active .kid-thumb-img { transform: scale(1.01); }
.play-pill {
  position: absolute;
  right: 12px; bottom: 12px;
  width: 42px; height: 42px; border-radius: 50%;
  background: rgba(0,0,0,.45); color: #fff;
  display: grid; place-items: center; backdrop-filter: blur(4px);
}
.kid-thumb-duration {
  position: absolute;
  bottom: 12px;
  left: 12px;
  background: rgba(0, 0, 0, 0.78);
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  padding: 3px 6px;
  border-radius: 6px;
}

.kid-video-details {
  padding: 10px 16px 10px;
  display: flex;
  gap: 12px;
  align-items: flex-start;
}
.card-meta { min-width: 0; flex: 1; }
.kid-video-title {
  font-size: 15px;
  font-weight: 600;
  line-height: 1.35;
  color: var(--ink);
  margin: 0;
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.title-details { margin-top: 2px; }
.title-more {
  font-size: 12px;
  color: var(--ink-soft);
  cursor: pointer;
  user-select: none;
  list-style: none;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.title-more::-webkit-details-marker { display: none; }
.title-more::after { content: '▾'; font-size: 11px; opacity: .8; }
.title-details[open] .title-more::after { content: '▴'; }
.title-details[open] .kid-video-author { display: flex; }

.kid-video-author {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: var(--ink-soft);
  margin-top: 6px;
}
.meta-dot { opacity: .7; }

@media (prefers-reduced-motion: no-preference) {
  .kid-video-card { animation: cardIn .35s ease both; }
  .kid-video-card:nth-child(2) { animation-delay: .03s; }
  .kid-video-card:nth-child(3) { animation-delay: .06s; }
  .kid-video-card:nth-child(4) { animation-delay: .09s; }
}
@keyframes cardIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

.kid-empty-box {
  text-align: center;
  padding: 60px 24px;
  background: var(--card);
  border: 1px solid var(--line);
  border-radius: 24px;
  max-width: 520px;
  margin: 40px auto;
}

.kid-approve-btn {
  padding: 12px 24px;
  border-radius: 14px;
  background: var(--teal);
  color: #fff;
  font-weight: 800;
  font-size: 13px;
  border: 0;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  box-shadow: 0 6px 20px var(--accent-soft);
}

.kid-parent-modal {
  width: 100%;
  max-width: 500px;
  background: var(--card);
  border: 1px solid var(--line);
  border-radius: 24px;
  padding: 28px;
  color: var(--ink);
  position: relative;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
}

.kid-modal-pack-card {
  background: var(--paper);
  border: 1px solid var(--line);
  border-radius: 16px;
  padding: 16px;
  margin-bottom: 16px;
}

.kid-btn-ghost {
  background: var(--paper);
  border: 1px solid var(--line);
  color: var(--ink);
}
.kid-btn-accent {
  background: var(--accent-soft);
  border: 1px solid var(--line);
  color: var(--teal);
}

@media (min-width: 700px) {
  .kid-stream-container { padding: 0 16px 24px; }
  .kid-video-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px 16px; padding: 0 16px; }
  .kid-thumb-box { border-radius: 12px; }
  .kid-video-details { padding: 10px 0 0; }
}
@media (min-width: 1100px) {
  .kid-video-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
</style>
