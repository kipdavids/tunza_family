<template>
  <div class="min-h-screen bg-slate-950 text-slate-100 flex flex-col pb-16">
    <!-- Top Navigation Header -->
    <header class="sticky top-0 z-30 bg-slate-900/90 border-b border-slate-800 backdrop-blur-md px-4 sm:px-8 py-3.5 flex items-center justify-between">
      <!-- Brand & Mode -->
      <div class="flex items-center space-x-3">
        <span class="text-2xl">🛡️</span>
        <div>
          <div class="flex items-center space-x-2">
            <h1 class="text-base sm:text-lg font-bold text-white tracking-tight">Tunza</h1>
            <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              Curator Mode
            </span>
          </div>
          <p class="text-xs text-slate-400 hidden sm:block">Family Video Control Center</p>
        </div>
      </div>

      <!-- Actions -->
      <div class="flex items-center space-x-2 sm:space-x-3">
        <!-- Browser Extension & Mobile Setup -->
        <button
          @click="showTokenModal = true"
          class="flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-xs font-semibold text-purple-300 border border-purple-500/30 transition shadow"
          title="Browser Extension & Mobile Share setup"
        >
          <span>🧩</span>
          <span class="hidden md:inline">Browser Extension</span>
        </button>

        <!-- Quick Add Button -->
        <button
          @click="showAddModal = true"
          class="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-lg shadow-indigo-600/30 transition active:scale-95"
        >
          <Plus class="w-4 h-4" />
          <span>Add Video</span>
        </button>

        <!-- Active Parent Profile Switcher -->
        <div class="flex items-center space-x-2 pl-2 border-l border-slate-800">
          <div class="w-8 h-8 rounded-xl bg-indigo-600/30 border border-indigo-500/40 flex items-center justify-center text-lg">
            {{ activeProfile?.avatar || '👨‍💻' }}
          </div>
          <button
            @click="logoutToProfiles"
            class="text-xs text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition"
            title="Switch Profile / Exit"
          >
            <LogOut class="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>

    <!-- Main Body Container -->
    <main class="max-w-7xl mx-auto px-4 sm:px-8 pt-6 w-full flex-1">
      <!-- Section Tabs: Library vs Pool Management -->
      <div class="flex items-center justify-between border-b border-slate-800 pb-3 mb-6">
        <div class="flex items-center space-x-2 sm:space-x-4">
          <button
            @click="activeViewTab = 'library'"
            :class="[
              'px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition',
              activeViewTab === 'library'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            ]"
          >
            🎬 Curated Library ({{ videos.length }})
          </button>
          <button
            @click="activeViewTab = 'pools'"
            :class="[
              'px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition',
              activeViewTab === 'pools'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            ]"
          >
            📂 Manage Pools ({{ pools.length }})
          </button>
          <button
            @click="activeViewTab = 'profiles'"
            :class="[
              'px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition',
              activeViewTab === 'profiles'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            ]"
          >
            👥 Household Profiles ({{ profiles.length }})
          </button>
        </div>

        <button
          @click="showKidPreview"
          class="text-xs text-indigo-400 hover:text-indigo-300 flex items-center space-x-1"
        >
          <span>Preview Kid Mode</span>
          <ArrowRight class="w-3.5 h-3.5" />
        </button>
      </div>

      <!-- VIEW 1: VIDEO LIBRARY -->
      <div v-if="activeViewTab === 'library'">
        <!-- Filter Controls -->
        <div class="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-4 mb-6 flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center shadow-inner">
          <!-- Pool Selector Pills -->
          <div class="flex items-center space-x-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
            <button
              @click="selectedPoolFilter = 'all'"
              :class="[
                'px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition border',
                selectedPoolFilter === 'all'
                  ? 'bg-slate-800 border-indigo-500 text-white'
                  : 'border-slate-800 text-slate-400 hover:border-slate-700'
              ]"
            >
              All Pools
            </button>
            <button
              v-for="pool in pools"
              :key="pool.id"
              @click="selectedPoolFilter = pool.id"
              :class="[
                'px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition border flex items-center space-x-1',
                selectedPoolFilter === pool.id
                  ? 'bg-indigo-950/60 border-indigo-500 text-indigo-200'
                  : 'border-slate-800 text-slate-400 hover:border-slate-700'
              ]"
            >
              <span>{{ pool.name }}</span>
              <span class="text-[10px] text-slate-500">({{ pool.video_count || 0 }})</span>
            </button>
          </div>

          <!-- Search Input -->
          <div class="w-full md:w-64 relative">
            <Search class="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              v-model="searchQuery"
              type="text"
              placeholder="Search title or creator..."
              class="w-full bg-slate-950 border border-slate-700/60 focus:border-indigo-500 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500"
            />
          </div>
        </div>

        <!-- Category Filter Tags -->
        <div class="flex items-center space-x-1.5 overflow-x-auto pb-3 mb-6 scrollbar-none">
          <button
            @click="selectedCategory = 'all'"
            :class="[
              'px-3 py-1 rounded-lg text-xs font-medium transition',
              selectedCategory === 'all' ? 'bg-slate-800 text-white' : 'text-slate-500 hover:text-slate-300'
            ]"
          >
            All Categories
          </button>
          <button
            v-for="cat in availableTags"
            :key="cat.id"
            @click="selectedCategory = cat.id"
            :class="[
              'px-3 py-1 rounded-lg text-xs font-medium transition flex items-center space-x-1',
              selectedCategory === cat.id ? 'bg-indigo-600/30 text-indigo-200 border border-indigo-500/50' : 'text-slate-500 hover:text-slate-300'
            ]"
          >
            <span>{{ cat.icon }}</span>
            <span>{{ cat.name }}</span>
          </button>
        </div>

        <!-- Video Cards Grid -->
        <div v-if="loading" class="flex justify-center py-20">
          <Loader2 class="w-8 h-8 text-indigo-400 animate-spin" />
        </div>

        <div v-else-if="filteredVideos.length === 0" class="text-center py-16 bg-slate-900/30 rounded-3xl border border-slate-800/60">
          <div class="text-4xl mb-3">🎬</div>
          <p class="text-sm text-slate-300 font-semibold mb-1">No videos found matching your filter</p>
          <p class="text-xs text-slate-500 mb-4">Click "Add Video" to add YouTube or Vimeo links</p>
          <button
            @click="showAddModal = true"
            class="px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-xl shadow"
          >
            Add First Video
          </button>
        </div>

        <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          <div
            v-for="video in filteredVideos"
            :key="video.id"
            class="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden hover:border-slate-700 transition flex flex-col group shadow-lg"
          >
            <!-- Thumbnail & Platform -->
            <div class="relative aspect-video bg-black overflow-hidden cursor-pointer" @click="playVideo(video)">
              <img
                :src="video.thumbnail"
                :alt="video.title"
                class="w-full h-full object-cover group-hover:scale-105 transition duration-300"
              />
              <span class="absolute top-2 left-2 px-2 py-0.5 bg-black/70 rounded text-[10px] font-mono text-slate-300">
                {{ video.platform?.toUpperCase() }}
              </span>
              <span v-if="video.duration" class="absolute bottom-2 right-2 px-2 py-0.5 bg-black/80 rounded text-[11px] font-mono text-white">
                {{ video.duration }}
              </span>
              <div class="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center transition">
                <div class="w-10 h-10 rounded-full bg-indigo-600 text-white flex items-center justify-center shadow">
                  <Play class="w-5 h-5 ml-0.5" />
                </div>
              </div>
            </div>

            <!-- Video Details -->
            <div class="p-4 flex-1 flex flex-col justify-between">
              <div>
                <h4 class="text-sm font-semibold text-white line-clamp-2 mb-1 group-hover:text-indigo-300 transition">
                  {{ video.title }}
                </h4>
                <p class="text-xs text-slate-400 mb-3 truncate">By {{ video.author || 'Curator' }}</p>

                <!-- Assigned Pools -->
                <div class="flex flex-wrap gap-1 mb-2">
                  <span
                    v-for="p in video.pools"
                    :key="p.id"
                    :class="[
                      'px-2 py-0.5 rounded text-[10px] font-medium',
                      p.is_shared ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-800/40' : 'bg-indigo-950/60 text-indigo-300 border border-indigo-800/40'
                    ]"
                  >
                    {{ p.name }}
                  </span>
                </div>

                <!-- Age bracket & categories -->
                <div class="flex items-center space-x-1.5 text-[11px] text-slate-500">
                  <span class="bg-slate-800 px-1.5 py-0.5 rounded text-slate-400">
                    {{ video.age_band_min }} - {{ video.age_band_max }} yrs
                  </span>
                  <span>•</span>
                  <span class="capitalize truncate">{{ (video.category_tags || []).join(', ') }}</span>
                </div>
              </div>

              <!-- Card Actions -->
              <div class="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between">
                <button
                  @click="playVideo(video)"
                  class="text-xs text-indigo-400 hover:text-indigo-300 font-medium flex items-center space-x-1"
                >
                  <Play class="w-3.5 h-3.5" />
                  <span>Preview</span>
                </button>

                <div class="flex items-center space-x-1">
                  <button
                    @click="deleteVideo(video)"
                    class="p-1.5 text-slate-500 hover:text-rose-400 rounded hover:bg-slate-800 transition"
                    title="Delete video"
                  >
                    <Trash2 class="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- VIEW 2: MANAGE POOLS -->
      <div v-else-if="activeViewTab === 'pools'" class="space-y-6">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-base font-bold text-white">Household Video Pools</h3>
            <p class="text-xs text-slate-400">Pools organize videos and assign playlists to children or adults</p>
          </div>
          <button
            @click="showNewPoolModal = true"
            class="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl shadow transition"
          >
            + Create New Pool
          </button>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          <div
            v-for="pool in pools"
            :key="pool.id"
            class="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between shadow"
          >
            <div>
              <div class="flex items-center justify-between mb-2">
                <span :class="[
                  'px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider',
                  pool.is_shared ? 'bg-emerald-500/20 text-emerald-300' : pool.is_personal ? 'bg-amber-500/20 text-amber-300' : 'bg-indigo-500/20 text-indigo-300'
                ]">
                  {{ pool.is_shared ? 'Shared Pool' : pool.is_personal ? 'Private Playlist' : 'Child Curated' }}
                </span>
                <span class="text-xs text-slate-400 font-mono">{{ pool.video_count || 0 }} videos</span>
              </div>
              <h4 class="text-base font-bold text-white mb-1">{{ pool.name }}</h4>
              <p class="text-xs text-slate-400 mb-4">{{ pool.description || 'No description provided.' }}</p>

              <!-- Assigned Profiles -->
              <div class="mb-4">
                <span class="text-[11px] font-medium text-slate-500 uppercase tracking-wider block mb-1.5">Assigned Viewers</span>
                <div class="flex flex-wrap gap-1.5">
                  <span
                    v-for="prof in pool.assigned_profiles"
                    :key="prof.id"
                    class="px-2 py-1 rounded-lg bg-slate-800 text-xs text-slate-300 flex items-center space-x-1"
                  >
                    <span>{{ prof.avatar }}</span>
                    <span>{{ prof.name }}</span>
                  </span>
                  <span v-if="!pool.assigned_profiles || pool.assigned_profiles.length === 0" class="text-xs text-slate-500">
                    All Household
                  </span>
                </div>
              </div>
            </div>

            <div class="pt-3 border-t border-slate-800/80 flex items-center justify-between">
              <button
                @click="filterByThisPool(pool.id)"
                class="text-xs text-indigo-400 hover:text-indigo-300 font-semibold"
              >
                View Videos →
              </button>
              <button
                v-if="!pool.is_shared"
                @click="deletePool(pool)"
                class="text-xs text-slate-500 hover:text-rose-400"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- VIEW 3: HOUSEHOLD PROFILES -->
      <div v-else-if="activeViewTab === 'profiles'" class="space-y-6">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-base font-bold text-white">Family Profiles</h3>
            <p class="text-xs text-slate-400">Manage who watches in the household and their age brackets</p>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          <div
            v-for="p in profiles"
            :key="p.id"
            class="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between shadow"
          >
            <div>
              <div class="flex items-center space-x-3 mb-3">
                <div class="w-12 h-12 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-2xl">
                  {{ p.avatar }}
                </div>
                <div>
                  <h4 class="text-base font-bold text-white">{{ p.name }}</h4>
                  <span :class="[
                    'text-[10px] font-semibold px-2 py-0.5 rounded-full capitalize',
                    p.type === 'adult' ? 'bg-purple-500/20 text-purple-300' : 'bg-cyan-500/20 text-cyan-300'
                  ]">
                    {{ p.type === 'adult' ? 'Adult Curator' : `Child (${p.age_band || 'any'} yrs)` }}
                  </span>
                </div>
              </div>

              <div class="space-y-2 text-xs text-slate-400">
                <p><strong>Accessible Pools:</strong></p>
                <div class="flex flex-wrap gap-1">
                  <span
                    v-for="pool in (p.pools || [])"
                    :key="pool.id"
                    class="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[11px]"
                  >
                    {{ pool.name }}
                  </span>
                </div>
              </div>
            </div>

            <div class="mt-4 pt-3 border-t border-slate-800 text-xs text-slate-500">
              {{ p.type === 'adult' ? 'Protected with 4-digit master PIN' : 'View-only kid watching surface' }}
            </div>
          </div>
        </div>
      </div>
    </main>

    <!-- Modals -->
    <QuickAddModal
      v-if="showAddModal"
      :pools="pools"
      @close="showAddModal = false"
      @added="loadAllData"
    />

    <ExtensionTokenModal
      v-if="showTokenModal"
      @close="showTokenModal = false"
    />

    <VideoPlayer
      v-if="activePlayingVideo"
      :video="activePlayingVideo"
      @close="activePlayingVideo = null"
      @next="playNext"
      @prev="playPrev"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { Plus, Search, Play, Trash2, LogOut, ArrowRight, Loader2 } from 'lucide-vue-next';
import { useAuthStore } from '../stores/authStore';
import { api } from '../services/api';
import QuickAddModal from '../components/QuickAddModal.vue';
import ExtensionTokenModal from '../components/ExtensionTokenModal.vue';
import VideoPlayer from '../components/VideoPlayer.vue';

const router = useRouter();
const authStore = useAuthStore();

const activeProfile = computed(() => authStore.activeProfile);

const activeViewTab = ref('library'); // 'library' | 'pools' | 'profiles'
const selectedPoolFilter = ref('all');
const selectedCategory = ref('all');
const searchQuery = ref('');

const videos = ref([]);
const pools = ref([]);
const profiles = ref([]);
const loading = ref(true);

const showAddModal = ref(false);
const showTokenModal = ref(false);
const activePlayingVideo = ref(null);

const availableTags = [
  { id: 'bedtime', name: 'Bedtime', icon: '🌙' },
  { id: 'stem', name: 'STEM', icon: '🔬' },
  { id: 'manners', name: 'Manners', icon: '🤝' },
  { id: 'music', name: 'Music', icon: '🎵' },
  { id: 'cartoons', name: 'Stories', icon: '🎨' },
  { id: 'nature', name: 'Animals', icon: '🦁' },
  { id: 'coding', name: 'Tech', icon: '💻' },
  { id: 'documentary', name: 'Docs', icon: '🌍' },
];

onMounted(async () => {
  if (!authStore.isCuratorUnlocked) {
    router.push('/');
    return;
  }
  await loadAllData();
});

const loadAllData = async () => {
  loading.value = true;
  try {
    const [vidsData, poolsData, profsData] = await Promise.all([
      api.getVideos(),
      api.getPools(),
      api.getProfiles()
    ]);
    videos.value = vidsData;
    pools.value = poolsData;
    profiles.value = profsData;
  } catch (err) {
    console.error('Error loading curator data:', err);
  } finally {
    loading.value = false;
  }
};

const filteredVideos = computed(() => {
  let list = videos.value;

  if (selectedPoolFilter.value !== 'all') {
    list = list.filter(v => (v.pools || []).some(p => p.id === selectedPoolFilter.value));
  }

  if (selectedCategory.value !== 'all') {
    list = list.filter(v => (v.category_tags || []).includes(selectedCategory.value));
  }

  if (searchQuery.value && searchQuery.value.trim()) {
    const q = searchQuery.value.toLowerCase();
    list = list.filter(v =>
      (v.title || '').toLowerCase().includes(q) ||
      (v.author || '').toLowerCase().includes(q)
    );
  }

  return list;
});

const playVideo = (video) => {
  activePlayingVideo.value = video;
};

const playNext = () => {
  if (!activePlayingVideo.value || filteredVideos.value.length <= 1) return;
  const idx = filteredVideos.value.findIndex(v => v.id === activePlayingVideo.value.id);
  const nextIdx = (idx + 1) % filteredVideos.value.length;
  activePlayingVideo.value = filteredVideos.value[nextIdx];
};

const playPrev = () => {
  if (!activePlayingVideo.value || filteredVideos.value.length <= 1) return;
  const idx = filteredVideos.value.findIndex(v => v.id === activePlayingVideo.value.id);
  const prevIdx = (idx - 1 + filteredVideos.value.length) % filteredVideos.value.length;
  activePlayingVideo.value = filteredVideos.value[prevIdx];
};

const deleteVideo = async (video) => {
  if (!confirm(`Are you sure you want to remove "${video.title}" from Tunza?`)) return;
  try {
    await api.deleteVideo(video.id);
    await loadAllData();
  } catch (err) {
    alert('Failed to delete video: ' + err.message);
  }
};

const filterByThisPool = (poolId) => {
  selectedPoolFilter.value = poolId;
  activeViewTab.value = 'library';
};

const deletePool = async (pool) => {
  if (!confirm(`Are you sure you want to delete pool "${pool.name}"?`)) return;
  try {
    await api.deletePool(pool.id);
    await loadAllData();
  } catch (err) {
    alert('Failed to delete pool: ' + err.message);
  }
};

const showKidPreview = () => {
  // Find a child profile
  const child = profiles.value.find(p => p.type === 'child') || profiles.value[0];
  authStore.selectProfile(child);
  router.push('/kid');
};

const logoutToProfiles = () => {
  authStore.lockCurator();
  router.push('/');
};
</script>
