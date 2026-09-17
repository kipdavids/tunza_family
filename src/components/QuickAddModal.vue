<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 overflow-y-auto animate-in fade-in duration-150">
    <div class="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl my-8">
      <!-- Header -->
      <div class="flex items-center justify-between mb-6">
        <div class="flex items-center space-x-3">
          <div class="w-10 h-10 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 text-xl">
            ✨
          </div>
          <div>
            <h3 class="text-lg font-bold text-white">Add Video to Tunza</h3>
            <p class="text-xs text-slate-400">Curate a YouTube, Vimeo, or TikTok video for the family</p>
          </div>
        </div>
        <button
          @click="$emit('close')"
          class="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-full transition"
        >
          <X class="w-5 h-5" />
        </button>
      </div>

      <!-- URL Input Field -->
      <div class="mb-5">
        <label class="block text-xs font-semibold text-slate-300 mb-2 uppercase tracking-wider">Video URL</label>
        <div class="relative">
          <input
            v-model="url"
            @input="onUrlInput"
            @paste="onUrlPaste"
            type="url"
            placeholder="Paste YouTube, Vimeo, or TikTok URL..."
            class="w-full bg-slate-950 border border-slate-700/70 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-2xl py-3 px-4 text-sm text-white placeholder-slate-500 transition shadow-inner"
          />
          <button
            v-if="url"
            @click="clearUrl"
            class="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-white"
          >
            Clear
          </button>
        </div>
      </div>

      <!-- Loading Preview State -->
      <div v-if="loadingPreview" class="p-4 bg-slate-950/60 rounded-2xl border border-slate-800/80 flex items-center space-x-3 mb-5">
        <Loader2 class="w-5 h-5 text-indigo-400 animate-spin" />
        <span class="text-xs text-slate-300">Fetching video preview from platform...</span>
      </div>

      <!-- Preview Card -->
      <div v-else-if="preview" class="mb-5 p-4 bg-slate-950/80 rounded-2xl border border-slate-800 flex flex-col sm:flex-row gap-4 items-start shadow-inner">
        <div class="w-full sm:w-36 aspect-video bg-slate-900 rounded-xl overflow-hidden shrink-0 relative border border-slate-800">
          <img
            v-if="preview.thumbnail"
            :src="preview.thumbnail"
            :alt="preview.title"
            class="w-full h-full object-cover"
          />
          <div v-else class="w-full h-full flex items-center justify-center text-2xl">🎬</div>
          <span class="absolute bottom-1 right-1 px-1.5 py-0.5 bg-black/80 rounded text-[10px] text-white font-mono">
            {{ preview.platform?.toUpperCase() }}
          </span>
        </div>

        <div class="flex-1 min-w-0">
          <label class="block text-[11px] font-medium text-slate-400 mb-1">Title</label>
          <input
            v-model="preview.title"
            type="text"
            class="w-full bg-slate-900 border border-slate-700/60 rounded-xl px-3 py-1.5 text-xs text-white focus:border-indigo-500"
          />
          <div class="flex items-center space-x-2 mt-2 text-[11px] text-slate-400">
            <span>By: <strong class="text-slate-300">{{ preview.author }}</strong></span>
            <span>•</span>
            <span v-if="preview.duration">Duration: {{ preview.duration }}</span>
          </div>
        </div>
      </div>

      <!-- Category Tags Selection -->
      <div class="mb-5">
        <label class="block text-xs font-semibold text-slate-300 mb-2 uppercase tracking-wider">Categories</label>
        <div class="flex flex-wrap gap-1.5">
          <button
            v-for="tag in availableTags"
            :key="tag.id"
            @click="toggleTag(tag.id)"
            type="button"
            :class="[
              'px-3 py-1.5 rounded-xl text-xs font-medium border transition-all flex items-center space-x-1.5',
              selectedTags.includes(tag.id)
                ? 'bg-indigo-600/30 border-indigo-500 text-indigo-200'
                : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
            ]"
          >
            <span>{{ tag.icon }}</span>
            <span>{{ tag.name }}</span>
          </button>
        </div>
      </div>

      <!-- Target Pools Assignment -->
      <div class="mb-5">
        <label class="block text-xs font-semibold text-slate-300 mb-2 uppercase tracking-wider">Assign to Pools</label>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <label
            v-for="pool in pools"
            :key="pool.id"
            :class="[
              'flex items-center space-x-2.5 p-3 rounded-xl border text-xs cursor-pointer transition select-none',
              selectedPoolIds.includes(pool.id)
                ? 'bg-indigo-950/40 border-indigo-500/60 text-white'
                : 'bg-slate-950 border-slate-800/80 text-slate-400 hover:border-slate-700'
            ]"
          >
            <input
              type="checkbox"
              :value="pool.id"
              v-model="selectedPoolIds"
              class="rounded border-slate-700 text-indigo-600 focus:ring-0 w-4 h-4"
            />
            <div class="truncate">
              <span class="font-medium block truncate">{{ pool.name }}</span>
              <span v-if="pool.is_shared" class="text-[10px] text-emerald-400">Shared Household</span>
              <span v-else-if="pool.is_personal" class="text-[10px] text-amber-400">Private Playlist</span>
            </div>
          </label>
        </div>
      </div>

      <!-- Age Band Range -->
      <div class="mb-6">
        <label class="block text-xs font-semibold text-slate-300 mb-2 uppercase tracking-wider">Recommended Age Bracket</label>
        <div class="flex items-center space-x-2">
          <select
            v-model="ageBandMin"
            class="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
          >
            <option value="0-2">0 - 2 years (Infant / Baby)</option>
            <option value="3-5">3 - 5 years (Toddler)</option>
            <option value="6-9">6 - 9 years (Junior)</option>
            <option value="10-12">10 - 12 years (Tween)</option>
            <option value="13-17">13 - 17 years (Teen)</option>
          </select>
          <span class="text-xs text-slate-500">to</span>
          <select
            v-model="ageBandMax"
            class="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
          >
            <option value="0-2">0 - 2 years</option>
            <option value="3-5">3 - 5 years</option>
            <option value="6-9">6 - 9 years</option>
            <option value="10-12">10 - 12 years</option>
            <option value="13-17">13 - 17+ years (All / Family)</option>
          </select>
        </div>
      </div>

      <!-- Error / Status Note -->
      <div v-if="error" class="mb-4 text-xs text-rose-400 bg-rose-950/40 p-3 rounded-xl border border-rose-900/50">
        {{ error }}
      </div>

      <!-- Actions -->
      <div class="flex space-x-3">
        <button
          @click="$emit('close')"
          type="button"
          class="flex-1 py-3 px-4 rounded-xl text-sm font-medium text-slate-400 hover:text-white bg-slate-800/40 hover:bg-slate-800 border border-slate-700/50 transition"
        >
          Cancel
        </button>
        <button
          @click="submitVideo"
          :disabled="!url || saving || selectedPoolIds.length === 0"
          :class="[
            'flex-1 py-3 px-4 rounded-xl text-sm font-semibold transition flex items-center justify-center space-x-2',
            url && !saving && selectedPoolIds.length > 0
              ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/30'
              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
          ]"
        >
          <Loader2 v-if="saving" class="w-4 h-4 animate-spin" />
          <span v-else>Save to Tunza</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';
import { X, Loader2 } from 'lucide-vue-next';
import { api } from '../services/api';
import { providerRegistry } from '../services/providers/ProviderRegistry';

const props = defineProps({
  pools: {
    type: Array,
    default: () => []
  }
});

const emit = defineEmits(['close', 'added']);

const url = ref('');
const preview = ref(null);
const loadingPreview = ref(false);
const saving = ref(false);
const error = ref('');

const selectedTags = ref(['bedtime', 'stem']);
const selectedPoolIds = ref(['pool_shared']);
const ageBandMin = ref('0-2');
const ageBandMax = ref('13-17');

const availableTags = [
  { id: 'bedtime', name: 'Bedtime & Lullabies', icon: '🌙' },
  { id: 'stem', name: 'STEM & Science', icon: '🔬' },
  { id: 'manners', name: 'Manners & Values', icon: '🤝' },
  { id: 'music', name: 'Music & Dance', icon: '🎵' },
  { id: 'cartoons', name: 'Animated Stories', icon: '🎨' },
  { id: 'nature', name: 'Animals & Nature', icon: '🦁' },
  { id: 'coding', name: 'Coding & Tech', icon: '💻' },
  { id: 'documentary', name: 'Documentary', icon: '🌍' },
  { id: 'adults', name: 'Adult Curated', icon: '☕' }
];

let debounceTimer = null;

const onUrlInput = () => {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    fetchUrlPreview();
  }, 400);
};

const onUrlPaste = () => {
  setTimeout(() => {
    fetchUrlPreview();
  }, 100);
};

const clearUrl = () => {
  url.value = '';
  preview.value = null;
  error.value = '';
};

const toggleTag = (tagId) => {
  if (selectedTags.value.includes(tagId)) {
    selectedTags.value = selectedTags.value.filter(t => t !== tagId);
  } else {
    selectedTags.value.push(tagId);
  }
};

const fetchUrlPreview = async () => {
  const trimmed = url.value.trim();
  if (!trimmed) {
    preview.value = null;
    return;
  }

  loadingPreview.value = true;
  error.value = '';

  try {
    // Attempt fast client-side oEmbed resolution through ProviderRegistry
    const resolved = await providerRegistry.resolve(trimmed);
    preview.value = resolved;
  } catch (err) {
    console.warn('Client-side resolve error, trying backend:', err);
    try {
      const serverMetadata = await api.getMetadata(trimmed);
      preview.value = serverMetadata;
    } catch (sErr) {
      error.value = 'Could not load video preview. You can still save it directly.';
    }
  } finally {
    loadingPreview.value = false;
  }
};

const submitVideo = async () => {
  if (!url.value) return;
  saving.value = true;
  error.value = '';

  try {
    await api.addVideo({
      url: url.value.trim(),
      title: preview.value?.title || '',
      thumbnail: preview.value?.thumbnail || '',
      duration: preview.value?.duration || '00:00',
      author: preview.value?.author || '',
      category_tags: selectedTags.value,
      target_pool_ids: selectedPoolIds.value,
      age_band_min: ageBandMin.value,
      age_band_max: ageBandMax.value
    });

    emit('added');
    emit('close');
  } catch (err) {
    error.value = err.message || 'Failed to save video';
  } finally {
    saving.value = false;
  }
};
</script>
