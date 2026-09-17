<template>
  <div class="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-4">
    <div class="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl">
      <!-- Top Title -->
      <div class="flex items-center space-x-3 mb-6">
        <div class="w-12 h-12 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-2xl">
          📲
        </div>
        <div>
          <h2 class="text-lg font-bold text-white">Save Shared Video to Tunza</h2>
          <p class="text-xs text-slate-400">Categorize and route to your family's curated pools</p>
        </div>
      </div>

      <!-- Loading State -->
      <div v-if="loadingPreview" class="p-5 bg-slate-950/60 rounded-2xl border border-slate-800 flex items-center space-x-3 mb-5">
        <Loader2 class="w-5 h-5 text-indigo-400 animate-spin" />
        <span class="text-xs text-slate-300">Extracting shared video info...</span>
      </div>

      <!-- Preview Card -->
      <div v-else-if="preview" class="mb-5 p-4 bg-slate-950 rounded-2xl border border-slate-800 flex gap-4 items-center">
        <div class="w-28 aspect-video bg-black rounded-xl overflow-hidden shrink-0">
          <img v-if="preview.thumbnail" :src="preview.thumbnail" class="w-full h-full object-cover" />
          <div v-else class="w-full h-full flex items-center justify-center text-xl">🎬</div>
        </div>
        <div class="flex-1 min-w-0">
          <h4 class="text-xs font-bold text-white truncate mb-1">{{ preview.title }}</h4>
          <p class="text-[11px] text-slate-400 truncate">{{ preview.author || 'Platform Video' }}</p>
          <span class="inline-block mt-1 px-1.5 py-0.5 rounded bg-slate-800 text-[10px] font-mono text-indigo-300">
            {{ preview.platform?.toUpperCase() }}
          </span>
        </div>
      </div>

      <!-- Target Pools -->
      <div class="mb-5">
        <label class="block text-xs font-semibold text-slate-300 mb-2 uppercase tracking-wider">Target Pools</label>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <label
            v-for="pool in pools"
            :key="pool.id"
            :class="[
              'flex items-center space-x-2.5 p-3 rounded-xl border text-xs cursor-pointer transition select-none',
              selectedPoolIds.includes(pool.id)
                ? 'bg-indigo-950/40 border-indigo-500/60 text-white'
                : 'bg-slate-950 border-slate-800/80 text-slate-400'
            ]"
          >
            <input
              type="checkbox"
              :value="pool.id"
              v-model="selectedPoolIds"
              class="rounded border-slate-700 text-indigo-600 focus:ring-0 w-4 h-4"
            />
            <span class="font-medium truncate">{{ pool.name }}</span>
          </label>
        </div>
      </div>

      <!-- Quick Category Pills -->
      <div class="mb-6">
        <label class="block text-xs font-semibold text-slate-300 mb-2 uppercase tracking-wider">Quick Category Tags</label>
        <div class="flex flex-wrap gap-1.5">
          <button
            v-for="tag in ['bedtime', 'stem', 'manners', 'music', 'cartoons', 'nature', 'coding', 'adults']"
            :key="tag"
            type="button"
            @click="toggleTag(tag)"
            :class="[
              'px-3 py-1 rounded-xl text-xs font-medium border capitalize transition',
              selectedTags.includes(tag)
                ? 'bg-indigo-600/30 border-indigo-500 text-indigo-200'
                : 'bg-slate-950 border-slate-800 text-slate-400'
            ]"
          >
            {{ tag }}
          </button>
        </div>
      </div>

      <!-- Success Feedback -->
      <div v-if="successMsg" class="mb-4 text-xs text-emerald-300 bg-emerald-950/60 border border-emerald-800 p-3 rounded-xl flex items-center space-x-2">
        <span>✅</span>
        <span>{{ successMsg }}</span>
      </div>

      <!-- Error Feedback -->
      <div v-if="errorMsg" class="mb-4 text-xs text-rose-400 bg-rose-950/40 border border-rose-900 p-3 rounded-xl">
        {{ errorMsg }}
      </div>

      <!-- Actions -->
      <div class="flex space-x-3">
        <button
          @click="goToHome"
          class="flex-1 py-3 px-4 rounded-xl text-xs font-semibold bg-slate-800 text-slate-300 hover:text-white transition"
        >
          Cancel
        </button>
        <button
          @click="saveVideo"
          :disabled="saving || !rawUrl || selectedPoolIds.length === 0"
          class="flex-1 py-3 px-4 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/30 transition disabled:bg-slate-800 disabled:text-slate-500 flex items-center justify-center space-x-1"
        >
          <Loader2 v-if="saving" class="w-4 h-4 animate-spin" />
          <span v-else>Save Video</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Loader2 } from 'lucide-vue-next';
import { api } from '../services/api';
import { providerRegistry } from '../services/providers/ProviderRegistry';

const route = useRoute();
const router = useRouter();

const rawUrl = ref('');
const preview = ref(null);
const loadingPreview = ref(false);
const saving = ref(false);
const pools = ref([]);
const selectedPoolIds = ref(['pool_shared']);
const selectedTags = ref(['stem']);
const successMsg = ref('');
const errorMsg = ref('');

onMounted(async () => {
  // Load pools
  try {
    pools.value = await api.getPools();
  } catch (e) {}

  // Parse query params from share intent
  // Android share_target sends: title, text, url
  const qUrl = route.query.url;
  const qText = route.query.text;
  const qTitle = route.query.title;

  let candidateUrl = qUrl || '';
  if (!candidateUrl && qText) {
    // Check if text contains a URL (e.g. YouTube app shares "Check this out: https://youtu.be/...")
    const match = qText.match(/(https?:\/\/[^\s]+)/i);
    if (match) {
      candidateUrl = match[1];
    }
  }

  if (candidateUrl) {
    rawUrl.value = candidateUrl;
    resolvePreview(candidateUrl, qTitle);
  }
});

const resolvePreview = async (url, fallbackTitle) => {
  loadingPreview.value = true;
  try {
    const res = await providerRegistry.resolve(url);
    if (!res.title && fallbackTitle) res.title = fallbackTitle;
    preview.value = res;
  } catch (err) {
    try {
      const srv = await api.getMetadata(url);
      preview.value = srv;
    } catch (sErr) {
      preview.value = {
        title: fallbackTitle || 'Shared Video',
        thumbnail: '',
        platform: 'generic',
        author: 'Shared via mobile'
      };
    }
  } finally {
    loadingPreview.value = false;
  }
};

const toggleTag = (tag) => {
  if (selectedTags.value.includes(tag)) {
    selectedTags.value = selectedTags.value.filter(t => t !== tag);
  } else {
    selectedTags.value.push(tag);
  }
};

const saveVideo = async () => {
  if (!rawUrl.value) return;
  saving.value = true;
  errorMsg.value = '';

  try {
    await api.addVideo({
      url: rawUrl.value,
      title: preview.value?.title || '',
      thumbnail: preview.value?.thumbnail || '',
      duration: preview.value?.duration || '00:00',
      author: preview.value?.author || '',
      category_tags: selectedTags.value,
      target_pool_ids: selectedPoolIds.value,
      age_band_min: '0-2',
      age_band_max: '13-17'
    });

    successMsg.value = 'Saved to Tunza! Redirecting...';
    setTimeout(() => {
      router.push('/curator');
    }, 1200);
  } catch (err) {
    errorMsg.value = err.message || 'Failed to save video';
  } finally {
    saving.value = false;
  }
};

const goToHome = () => {
  router.push('/');
};
</script>
