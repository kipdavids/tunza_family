<template>
  <div
    :class="[
      'min-h-screen transition-colors duration-300 pb-12',
      isToddler
        ? 'bg-gradient-to-b from-indigo-950 via-purple-950 to-slate-950 text-white'
        : isTeen
        ? 'bg-slate-950 text-slate-100'
        : 'bg-slate-900 text-slate-100'
    ]"
  >
    <!-- Top Header Bar -->
    <header class="sticky top-0 z-30 backdrop-blur-md bg-black/40 border-b border-white/10 px-4 sm:px-8 py-3.5 flex items-center justify-between">
      <!-- Profile Badge -->
      <div class="flex items-center space-x-3">
        <div class="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-2xl shadow-md shadow-indigo-500/20">
          {{ activeProfile?.avatar || '👶' }}
        </div>
        <div>
          <div class="flex items-center space-x-2">
            <h2 class="text-base font-bold text-white tracking-tight">{{ activeProfile?.name }}'s Pool</h2>
            <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
              Safe Kid Mode
            </span>
          </div>
          <p class="text-xs text-slate-400">
            {{ isToddler ? 'Sensory & Gentle Tunes' : isTeen ? 'Teen Curated Stream' : 'Curated Stories & Science' }}
          </p>
        </div>
      </div>

      <!-- Parental Lock & Exit Button -->
      <div class="flex items-center space-x-2">
        <button
          @click="openParentLock"
          class="flex items-center space-x-1.5 px-3.5 py-2 rounded-full bg-slate-800/80 hover:bg-slate-700/80 text-xs font-semibold text-slate-300 hover:text-white border border-slate-700 transition shadow"
          title="Parental Lock: Enter PIN to switch profile or access Curator mode"
        >
          <Lock class="w-3.5 h-3.5 text-indigo-400" />
          <span>Exit / Parents</span>
        </button>
      </div>
    </header>

    <!-- Main Content Area -->
    <main class="max-w-7xl mx-auto px-4 sm:px-8 pt-6 sm:pt-8">
      <!-- Category Filter Pills (For Junior & Teen profiles; hidden for Toddler to keep it ultra simple) -->
      <div v-if="!isToddler" class="flex items-center space-x-2 overflow-x-auto pb-4 mb-6 scrollbar-none">
        <button
          @click="selectedCategory = 'all'"
          :class="[
            'px-4 py-2 rounded-2xl text-xs font-semibold whitespace-nowrap transition-all border',
            selectedCategory === 'all'
              ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-600/30'
              : 'bg-slate-800/60 border-slate-700/60 text-slate-400 hover:text-white hover:bg-slate-800'
          ]"
        >
          🌟 All Videos ({{ poolVideos.length }})
        </button>

        <button
          v-for="cat in availableCategories"
          :key="cat.id"
          @click="selectedCategory = cat.id"
          :class="[
            'px-4 py-2 rounded-2xl text-xs font-semibold whitespace-nowrap transition-all border flex items-center space-x-1.5',
            selectedCategory === cat.id
              ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-600/30'
              : 'bg-slate-800/60 border-slate-700/60 text-slate-400 hover:text-white hover:bg-slate-800'
          ]"
        >
          <span>{{ cat.icon }}</span>
          <span>{{ cat.name }}</span>
        </button>
      </div>

      <!-- Loading State -->
      <div v-if="loading" class="flex flex-col items-center justify-center py-20 text-slate-400">
        <Loader2 class="w-8 h-8 animate-spin text-indigo-400 mb-3" />
        <p class="text-sm font-medium">Opening safe video stream...</p>
      </div>

      <!-- Empty State -->
      <div v-else-if="filteredVideos.length === 0" class="text-center py-20 bg-slate-900/40 rounded-3xl border border-slate-800/60 p-8">
        <div class="text-5xl mb-4">🧸</div>
        <h3 class="text-lg font-bold text-white mb-1">No videos found</h3>
        <p class="text-xs text-slate-400 max-w-sm mx-auto mb-5">
          Ask a parent to add or assign videos to {{ activeProfile?.name }}'s pool.
        </p>
        <button
          @click="openParentLock"
          class="px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold shadow hover:bg-indigo-500 transition"
        >
          Parent Sign In
        </button>
      </div>

      <!-- 1. INFANT / TODDLER VARIANT (0-2 & 3-5): Huge visual cards, high contrast, extra playful -->
      <div
        v-else-if="isToddler"
        class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 sm:gap-8"
      >
        <div
          v-for="video in filteredVideos"
          :key="video.id"
          @click="playVideo(video)"
          class="group bg-slate-900/80 rounded-3xl overflow-hidden border-2 border-indigo-500/30 hover:border-indigo-400 transition-all duration-300 transform hover:-translate-y-2 hover:shadow-2xl hover:shadow-indigo-500/20 cursor-pointer flex flex-col"
        >
          <div class="relative aspect-video bg-black overflow-hidden">
            <img
              :src="video.thumbnail"
              :alt="video.title"
              class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <!-- Big play badge -->
            <div class="absolute inset-0 bg-black/20 group-hover:bg-black/40 flex items-center justify-center transition-all">
              <div class="w-16 h-16 rounded-full bg-indigo-600/90 group-hover:bg-indigo-500 text-white flex items-center justify-center text-3xl shadow-xl transform group-hover:scale-110 transition-transform">
                ▶
              </div>
            </div>
          </div>
          <div class="p-5 flex-1 flex flex-col justify-between">
            <h3 class="text-lg font-bold text-white group-hover:text-indigo-300 transition line-clamp-2 leading-snug">
              {{ video.title }}
            </h3>
            <div class="flex items-center justify-between mt-3 text-xs text-indigo-300 font-medium">
              <span>{{ video.author }}</span>
              <span class="px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-200">Watch Now</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 2. JUNIOR / TEEN VARIANT (6-9 & 13-17): Modern Card Grid -->
      <div
        v-else
        class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-6"
      >
        <div
          v-for="video in filteredVideos"
          :key="video.id"
          @click="playVideo(video)"
          class="group bg-slate-900/70 rounded-2xl overflow-hidden border border-slate-800 hover:border-slate-700 transition-all duration-200 hover:shadow-xl hover:shadow-indigo-950/40 cursor-pointer flex flex-col"
        >
          <div class="relative aspect-video bg-black overflow-hidden">
            <img
              :src="video.thumbnail"
              :alt="video.title"
              class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
            <!-- Duration badge -->
            <span v-if="video.duration" class="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/80 text-[11px] text-white font-mono font-medium">
              {{ video.duration }}
            </span>
            <!-- Platform icon -->
            <span class="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/70 text-[10px] text-slate-300 font-mono">
              {{ video.platform?.toUpperCase() }}
            </span>
            <!-- Hover overlay -->
            <div class="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
              <div class="w-12 h-12 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xl shadow-lg">
                ▶
              </div>
            </div>
          </div>

          <div class="p-4 flex-1 flex flex-col justify-between">
            <div>
              <h3 class="text-sm font-semibold text-white group-hover:text-indigo-400 transition line-clamp-2 mb-1.5">
                {{ video.title }}
              </h3>
              <p class="text-xs text-slate-400 truncate">{{ video.author }}</p>
            </div>

            <!-- Tags -->
            <div class="flex flex-wrap gap-1 mt-3">
              <span
                v-for="tag in (video.category_tags || []).slice(0, 3)"
                :key="tag"
                class="px-2 py-0.5 rounded-md bg-slate-800 text-[10px] font-medium text-slate-300 capitalize"
              >
                {{ tag }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </main>

    <!-- Embedded Distraction-Free Video Player -->
    <VideoPlayer
      v-if="activeVideo"
      :video="activeVideo"
      @close="activeVideo = null"
      @next="playNext"
      @prev="playPrev"
    />

    <!-- Parental PIN Modal to Exit Kid Mode -->
    <PinModal
      v-if="showPinModal"
      title="Parental Lock"
      @cancel="showPinModal = false"
      @submit="verifyParentExitPin"
      @success="onParentExitSuccess"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { Lock, Loader2 } from 'lucide-vue-next';
import { useAuthStore } from '../stores/authStore';
import { api } from '../services/api';
import VideoPlayer from '../components/VideoPlayer.vue';
import PinModal from '../components/PinModal.vue';

const router = useRouter();
const authStore = useAuthStore();

const loading = ref(true);
const poolVideos = ref([]);
const activeVideo = ref(null);
const selectedCategory = ref('all');
const showPinModal = ref(false);

const activeProfile = computed(() => authStore.activeProfile);
const isToddler = computed(() => ['0-2', '3-5'].includes(activeProfile.value?.age_band));
const isTeen = computed(() => activeProfile.value?.age_band === '13-17');

const availableCategories = [
  { id: 'bedtime', name: 'Bedtime', icon: '🌙' },
  { id: 'stem', name: 'Science & Tech', icon: '🔬' },
  { id: 'manners', name: 'Manners', icon: '🤝' },
  { id: 'music', name: 'Music', icon: '🎵' },
  { id: 'cartoons', name: 'Stories', icon: '🎨' },
  { id: 'nature', name: 'Animals', icon: '🦁' },
];

onMounted(async () => {
  if (!authStore.activeProfile) {
    router.push('/');
    return;
  }
  await loadKidVideos();
});

const loadKidVideos = async () => {
  loading.value = true;
  try {
    const assignedPools = activeProfile.value.pools || [];
    let allVids = [];

    if (assignedPools.length > 0) {
      // Fetch videos from all pools assigned to this child profile
      for (const pool of assignedPools) {
        const vids = await api.getPoolVideos(pool.id);
        allVids.push(...vids);
      }
    } else {
      // Fallback to shared pool
      allVids = await api.getPoolVideos('pool_shared');
    }

    // Deduplicate by ID
    const uniqueMap = new Map();
    for (const v of allVids) {
      if (!uniqueMap.has(v.id)) {
        uniqueMap.set(v.id, v);
      }
    }

    poolVideos.value = Array.from(uniqueMap.values());
  } catch (err) {
    console.error('Error loading kid videos:', err);
  } finally {
    loading.value = false;
  }
};

const filteredVideos = computed(() => {
  if (selectedCategory.value === 'all') return poolVideos.value;
  return poolVideos.value.filter(v => (v.category_tags || []).includes(selectedCategory.value));
});

const playVideo = (video) => {
  activeVideo.value = video;
};

const playNext = () => {
  if (!activeVideo.value || filteredVideos.value.length <= 1) return;
  const idx = filteredVideos.value.findIndex(v => v.id === activeVideo.value.id);
  const nextIdx = (idx + 1) % filteredVideos.value.length;
  activeVideo.value = filteredVideos.value[nextIdx];
};

const playPrev = () => {
  if (!activeVideo.value || filteredVideos.value.length <= 1) return;
  const idx = filteredVideos.value.findIndex(v => v.id === activeVideo.value.id);
  const prevIdx = (idx - 1 + filteredVideos.value.length) % filteredVideos.value.length;
  activeVideo.value = filteredVideos.value[prevIdx];
};

const openParentLock = () => {
  showPinModal.value = true;
};

const verifyParentExitPin = async ({ pin, onSuccess, onError }) => {
  try {
    // Find an adult profile to verify against (default David or Spouse)
    const adultProfile = authStore.profiles.find(p => p.type === 'adult');
    const verified = await authStore.verifyAdultPin(adultProfile?.id || 'prof_david', pin);
    if (verified) {
      onSuccess();
    } else {
      onError('Incorrect PIN. Parental access denied.');
    }
  } catch (err) {
    onError(err.message || 'Verification failed');
  }
};

const onParentExitSuccess = () => {
  showPinModal.value = false;
  router.push('/curator');
};
</script>
