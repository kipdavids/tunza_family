<template>
  <div class="min-h-screen bg-[#061a14] text-white flex flex-col items-center justify-center p-4">
    <div class="w-full max-w-lg bg-[#0a241c] border border-[#123528] rounded-3xl p-6 sm:p-8 shadow-2xl">
      <!-- Top Title -->
      <div class="flex items-center space-x-3 mb-6">
        <div class="w-12 h-12 rounded-2xl bg-[#1d8f76]/20 border border-[#25a386]/30 flex items-center justify-center text-2xl">
          📲
        </div>
        <div>
          <h2 class="text-lg font-bold text-white">Save Shared Video to Tunza</h2>
          <p class="text-xs text-[#8fb0a3]">Categorize and route to your family's curated pools</p>
        </div>
      </div>

      <!-- No URL found -->
      <div v-if="!rawUrl && !loadingPreview" class="mb-5 p-4 bg-rose-950/40 border border-rose-900 rounded-2xl text-xs text-rose-300">
        No video link was found in this share. Open the share sheet from a video and choose Tunza again.
      </div>

      <!-- Loading State -->
      <div v-if="loadingPreview" class="p-5 bg-[#061a14]/60 rounded-2xl border border-[#123528] flex items-center space-x-3 mb-5">
        <Loader2 class="w-5 h-5 text-[#4dd0b1] animate-spin" />
        <span class="text-xs text-[#bfd4cc]">Extracting shared video info...</span>
      </div>

      <!-- Preview Card + editable harvested title -->
      <div v-if="!loadingPreview && (preview || rawUrl)" class="mb-5 p-4 bg-[#061a14] rounded-2xl border border-[#123528] space-y-3">
        <div class="flex gap-4 items-center">
          <div class="w-28 aspect-video bg-black rounded-xl overflow-hidden shrink-0">
            <img v-if="preview?.thumbnail" :src="preview.thumbnail" class="w-full h-full object-cover" alt="" />
            <div v-else class="w-full h-full flex items-center justify-center text-xl">🎬</div>
          </div>
          <div class="flex-1 min-w-0">
            <p class="text-[11px] text-[#8fb0a3] truncate">{{ preview?.author || 'Platform Video' }}</p>
            <span class="inline-block mt-1 px-1.5 py-0.5 rounded bg-[#123528] text-[10px] font-mono text-[#86d9c7]">
              {{ (preview?.platform || 'link').toUpperCase() }}
            </span>
            <p class="text-[10px] text-[#5f8778] font-mono truncate mt-1" :title="rawUrl">{{ rawUrl }}</p>
          </div>
        </div>

        <div>
          <label for="share-title" class="block text-xs font-semibold text-[#bfd4cc] mb-1.5 uppercase tracking-wider">Title</label>
          <input
            id="share-title"
            v-model="title"
            type="text"
            maxlength="140"
            placeholder="Video title (editable)"
            class="w-full px-3 py-2.5 rounded-xl bg-[#061a14] border border-[#123528] text-sm text-white placeholder-[#5f8778] focus:outline-none focus:border-[#25a386]"
          />
        </div>
      </div>

      <!-- Target Pools -->
      <div class="mb-5">
        <label class="block text-xs font-semibold text-[#bfd4cc] mb-2 uppercase tracking-wider">Target Pools</label>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <label
            v-for="pool in pools"
            :key="pool.id"
            :class="[
              'flex items-center space-x-2.5 p-3 rounded-xl border text-xs cursor-pointer transition select-none',
              selectedPoolIds.includes(pool.id)
                ? 'bg-[#062019]/40 border-[#25a386]/60 text-white'
                : 'bg-[#061a14] border-[#123528]/80 text-[#8fb0a3]'
            ]"
          >
            <input
              type="checkbox"
              :value="pool.id"
              v-model="selectedPoolIds"
              class="rounded border-[#1b4a38] text-[#1d8f76] focus:ring-0 w-4 h-4"
            />
            <span class="font-medium truncate">{{ pool.name }}</span>
          </label>
        </div>
      </div>

      <!-- Categories / Tags -->
      <div class="mb-6">
        <label class="block text-xs font-semibold text-[#bfd4cc] mb-2 uppercase tracking-wider">
          Categories &amp; Tags
          <span v-if="selectedTags.length" class="ml-1.5 px-1.5 py-0.5 rounded-full bg-[#1d8f76]/30 text-[#bfe7dc] normal-case">{{ selectedTags.length }} selected</span>
        </label>

        <!-- Selected tags (tap to remove) -->
        <div v-if="selectedTags.length" class="flex flex-wrap gap-1.5 mb-2">
          <button
            v-for="tag in selectedTags"
            :key="'sel-' + tag"
            type="button"
            @click="toggleTag(tag)"
            :aria-label="'Remove tag ' + tag"
            class="px-3 py-1 rounded-xl text-xs font-semibold border capitalize bg-[#1d8f76]/30 border-[#25a386] text-[#bfe7dc] flex items-center gap-1.5"
          >
            {{ tag }}
            <span aria-hidden="true" class="opacity-70">×</span>
          </button>
        </div>

        <!-- Suggested tags: real account categories first, then evergreen suggestions -->
        <div class="flex flex-wrap gap-1.5">
          <button
            v-for="tag in tagSuggestions"
            :key="'sug-' + tag"
            type="button"
            @click="toggleTag(tag)"
            :aria-pressed="selectedTags.includes(tag)"
            :class="[
              'px-3 py-1 rounded-xl text-xs font-medium border capitalize transition',
              selectedTags.includes(tag)
                ? 'bg-[#062019]/40 border-[#25a386] text-white'
                : 'bg-[#061a14] border-[#123528] text-[#8fb0a3]'
            ]"
          >
            {{ tag }}
          </button>
        </div>

        <!-- Custom tag input -->
        <div class="flex gap-2 mt-2.5">
          <input
            v-model="customTag"
            type="text"
            maxlength="24"
            placeholder="Add your own tag…"
            aria-label="Add your own tag"
            @keydown.enter.prevent="addCustomTag"
            class="flex-1 px-3 py-2 rounded-xl bg-[#061a14] border border-[#123528] text-xs text-white placeholder-[#5f8778] focus:outline-none focus:border-[#25a386]"
          />
          <button
            type="button"
            @click="addCustomTag"
            :disabled="!customTag.trim()"
            class="px-3.5 py-2 rounded-xl text-xs font-bold bg-[#123528] text-[#bfd4cc] hover:text-white transition disabled:opacity-40"
          >
            Add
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
          class="flex-1 py-3 px-4 rounded-xl text-xs font-semibold bg-[#123528] text-[#bfd4cc] hover:text-white transition"
        >
          Cancel
        </button>
        <button
          @click="saveVideo"
          :disabled="saving || !rawUrl || selectedPoolIds.length === 0"
          class="flex-1 py-3 px-4 rounded-xl text-xs font-bold bg-[#1d8f76] hover:bg-[#25a386] text-white shadow-lg shadow-[#1d8f76]/30 transition disabled:bg-[#123528] disabled:text-[#5f8778] flex items-center justify-center space-x-1"
        >
          <Loader2 v-if="saving" class="w-4 h-4 animate-spin" />
          <span v-else>Save Video</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Loader2 } from 'lucide-vue-next';
import { api } from '../services/api';
import { providerRegistry } from '../services/providers/ProviderRegistry';

const route = useRoute();
const router = useRouter();

const rawUrl = ref('');
const title = ref('');
const preview = ref(null);
const loadingPreview = ref(false);
const saving = ref(false);
const pools = ref([]);
const categories = ref([]);
const selectedPoolIds = ref(['pool_general']);
const selectedTags = ref([]);
const customTag = ref('');
const successMsg = ref('');
const errorMsg = ref('');

// Real account categories first, evergreen family suggestions as fallback
const DEFAULT_SUGGESTIONS = ['bedtime', 'stem', 'manners', 'music', 'cartoons', 'nature', 'coding', 'adults'];
const tagSuggestions = computed(() => {
  const fromCats = categories.value.map((c) => (c.slug || c.name || '').toLowerCase().trim()).filter(Boolean);
  return Array.from(new Set([...fromCats, ...DEFAULT_SUGGESTIONS]));
});

onMounted(async () => {
  // Load pools + account categories (best effort — defaults stay usable on failure)
  try {
    pools.value = await api.getPools();
    const ids = pools.value.map((p) => p.id);
    // Default to the Family Library (pool_general), else the first real pool
    selectedPoolIds.value = ids.includes('pool_general')
      ? ['pool_general']
      : (ids.length ? [ids[0]] : ['pool_general']);
  } catch (e) {}
  try {
    categories.value = await api.getCategories();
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
  // Some apps put the link in `text` only, others in `title`
  if (!candidateUrl && qTitle && /^https?:\/\//i.test(qTitle)) {
    candidateUrl = qTitle;
  }

  if (candidateUrl) {
    rawUrl.value = candidateUrl;
    void resolvePreview(candidateUrl, typeof qTitle === 'string' && !/^https?:\/\//i.test(qTitle) ? qTitle : '');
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
    title.value = preview.value?.title || fallbackTitle || '';
    loadingPreview.value = false;
  }
};

const toggleTag = (tag) => {
  const t = String(tag).toLowerCase().trim();
  if (!t) return;
  if (selectedTags.value.includes(t)) {
    selectedTags.value = selectedTags.value.filter((x) => x !== t);
  } else {
    selectedTags.value.push(t);
  }
};

const addCustomTag = () => {
  const t = customTag.value.toLowerCase().trim().replace(/\s+/g, '-');
  if (!t) return;
  if (!selectedTags.value.includes(t)) selectedTags.value.push(t);
  customTag.value = '';
};

const saveVideo = async () => {
  if (!rawUrl.value) return;
  saving.value = true;
  errorMsg.value = '';

  try {
    await api.addVideo({
      url: rawUrl.value,
      title: title.value.trim() || preview.value?.title || '',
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
