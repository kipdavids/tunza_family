<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto animate-in fade-in duration-150">
    <div
      class="w-full max-w-xl rounded-3xl p-6 sm:p-8 shadow-2xl my-8 border transition-colors duration-300"
      :style="{
        backgroundColor: 'var(--card, #ffffff)',
        borderColor: 'var(--line, #e2e8f0)',
        color: 'var(--ink, #12233a)'
      }"
    >
      <!-- Header -->
      <div class="flex items-center justify-between mb-6">
        <div class="flex items-center space-x-3">
          <div
            class="w-10 h-10 rounded-2xl flex items-center justify-center text-xl border shadow-sm"
            :style="{
              backgroundColor: 'var(--accent-soft, rgba(29,143,118,0.12))',
              borderColor: 'var(--teal, #1d8f76)',
              color: 'var(--teal, #1d8f76)'
            }"
          >
            ✨
          </div>
          <div>
            <h3 class="text-lg font-bold" :style="{ color: 'var(--ink, #12233a)' }">
              Add Video to Tunza
            </h3>
            <p class="text-xs" :style="{ color: 'var(--ink-soft, #64748b)' }">
              Curate a YouTube, Vimeo, or TikTok video for the family
            </p>
          </div>
        </div>
        <button
          @click="$emit('close')"
          class="p-2 rounded-full transition hover:opacity-75"
          :style="{ color: 'var(--ink-soft, #64748b)', backgroundColor: 'var(--paper, #f8fafc)' }"
        >
          <X class="w-5 h-5" />
        </button>
      </div>

      <!-- 1. WHO IS THIS FOR? -->
      <div class="mb-5">
        <span class="block text-xs font-bold mb-1.5 uppercase tracking-wider" :style="{ color: 'var(--ink-soft, #64748b)' }">
          Who is this video for?
        </span>

        <!-- Kid / Parent separation -->
        <div
          class="grid grid-cols-2 gap-1 p-1 rounded-2xl border mb-2"
          role="tablist"
          aria-label="Video audience"
          :style="{ backgroundColor: 'var(--paper, #f8fafc)', borderColor: 'var(--line, #cbd5e1)' }"
        >
          <button
            type="button"
            role="tab"
            :aria-selected="audience === 'kid'"
            @click="switchAudience('kid')"
            class="py-2 rounded-xl text-xs font-bold transition"
            :class="audience === 'kid' ? 'shadow-sm' : 'opacity-60'"
            :style="audience === 'kid' ? { backgroundColor: 'var(--card, #ffffff)', color: 'var(--teal, #1d8f76)' } : { color: 'var(--ink-soft, #64748b)' }"
          >🧒 Kids</button>
          <button
            type="button"
            role="tab"
            :aria-selected="audience === 'adult'"
            @click="switchAudience('adult')"
            class="py-2 rounded-xl text-xs font-bold transition"
            :class="audience === 'adult' ? 'shadow-sm' : 'opacity-60'"
            :style="audience === 'adult' ? { backgroundColor: 'var(--card, #ffffff)', color: 'var(--teal, #1d8f76)' } : { color: 'var(--ink-soft, #64748b)' }"
          >🛡️ Parents</button>
        </div>

        <div class="relative">
          <div
            @click="profileDropdownOpen = !profileDropdownOpen"
            class="w-full rounded-2xl py-2.5 px-3.5 text-xs outline-none border transition flex items-center justify-between cursor-pointer shadow-xs"
            :style="{
              backgroundColor: 'var(--paper, #f8fafc)',
              borderColor: profileDropdownOpen ? 'var(--teal, #1d8f76)' : 'var(--line, #cbd5e1)',
              color: 'var(--ink, #12233a)'
            }"
          >
            <div class="flex items-center space-x-2 truncate">
              <span class="text-base">{{ selectedProfileObj?.avatar || (audience === 'kid' ? '🧒' : '🛡️') }}</span>
              <span class="font-bold truncate">{{ selectedProfileObj?.name || (audience === 'kid' ? 'All kids' : 'All parents') }}</span>
              <span v-if="selectedProfileObj?.age_band" class="text-[10px] px-1.5 py-0.5 rounded-full border bg-teal-500/10 text-teal-600 border-teal-500/30">
                {{ selectedProfileObj.age_band }} yrs
              </span>
            </div>
            <ChevronDown class="w-4 h-4 transition-transform" :class="{ 'rotate-180': profileDropdownOpen }" :style="{ color: 'var(--ink-soft, #64748b)' }" />
          </div>

          <!-- Profile Search Dropdown Menu -->
          <div
            v-if="profileDropdownOpen"
            class="absolute top-full left-0 right-0 mt-1.5 z-30 rounded-2xl border shadow-xl p-2 max-h-56 overflow-y-auto"
            :style="{
              backgroundColor: 'var(--card, #ffffff)',
              borderColor: 'var(--line, #cbd5e1)'
            }"
          >
            <div class="px-2 pb-2">
              <input
                v-model="profileSearchQuery"
                type="text"
                aria-label="Search profiles"
                placeholder="Search profiles..."
                class="w-full rounded-xl py-1.5 px-2.5 text-xs border outline-none"
                :style="{
                  backgroundColor: 'var(--paper, #f8fafc)',
                  borderColor: 'var(--line, #cbd5e1)',
                  color: 'var(--ink, #12233a)'
                }"
                @click.stop
              />
            </div>
            <div
              @click="selectProfile('all')"
              class="p-2 rounded-xl text-xs flex items-center space-x-2 cursor-pointer transition hover:bg-teal-500/10"
              :class="{ 'font-bold text-teal-600': selectedProfileId === 'all' }"
            >
              <span>{{ audience === 'kid' ? '🌟' : '👨‍👩‍👧' }}</span>
              <span>{{ audience === 'kid' ? 'All kids' : 'All parents' }}</span>
            </div>
            <div
              v-for="prof in filteredProfiles"
              :key="prof.id"
              @click="selectProfile(prof.id)"
              class="p-2 rounded-xl text-xs flex items-center justify-between cursor-pointer transition hover:bg-teal-500/10"
              :class="{ 'font-bold text-teal-600': selectedProfileId === prof.id }"
            >
              <div class="flex items-center space-x-2 truncate">
                <span>{{ prof.avatar }}</span>
                <span class="truncate">{{ prof.name }}</span>
              </div>
              <span class="text-[10px] text-[#8fb0a3] capitalize">{{ prof.type === 'adult' ? 'Parent' : `${prof.age_band || 'Kid'} yrs` }}</span>
            </div>
            <div v-if="filteredProfiles.length === 0" class="p-2 text-[11px]" :style="{ color: 'var(--ink-soft, #64748b)' }">
              No {{ audience === 'kid' ? 'kid' : 'parent' }} profiles yet.
            </div>
          </div>
        </div>

        <p class="text-[10px] mt-1.5" :style="{ color: 'var(--ink-soft, #64748b)' }">
          {{ audience === 'kid'
            ? 'Kid videos appear only in the selected child’s feed (or all kids’ feeds).'
            : 'Parent videos stay out of every kid feed and appear in the parent library.' }}
        </p>
      </div>

      <!-- 2. URL Input Field -->
      <div class="mb-5">
        <label for="quickadd-url" class="block text-xs font-bold mb-1.5 uppercase tracking-wider" :style="{ color: 'var(--ink-soft, #64748b)' }">
          Video URL
        </label>
        <div class="relative">
          <input
            id="quickadd-url"
            v-model="url"
            @input="onUrlInput"
            @paste="onUrlPaste"
            type="url"
            placeholder="Paste YouTube, Vimeo, or TikTok URL..."
            class="w-full rounded-2xl py-3 px-4 text-sm outline-none border transition shadow-inner"
            :style="{
              backgroundColor: 'var(--paper, #f8fafc)',
              borderColor: 'var(--line, #cbd5e1)',
              color: 'var(--ink, #12233a)'
            }"
          />
          <button
            v-if="url"
            @click="clearUrl"
            class="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold px-2 py-1 rounded-md transition hover:opacity-80"
            :style="{ color: 'var(--ink-soft, #64748b)', backgroundColor: 'var(--card, #ffffff)' }"
          >
            Clear
          </button>
        </div>
      </div>

      <!-- Loading Preview State -->
      <div
        v-if="loadingPreview"
        class="p-4 rounded-2xl border flex items-center space-x-3 mb-5"
        :style="{
          backgroundColor: 'var(--paper, #f8fafc)',
          borderColor: 'var(--line, #cbd5e1)',
          color: 'var(--ink, #12233a)'
        }"
      >
        <Loader2 class="w-5 h-5 animate-spin" :style="{ color: 'var(--teal, #1d8f76)' }" />
        <span class="text-xs font-medium">Fetching video preview from platform...</span>
      </div>

      <!-- Preview Card -->
      <div
        v-else-if="preview"
        class="mb-5 p-4 rounded-2xl border flex flex-col sm:flex-row gap-4 items-start shadow-inner"
        :style="{
          backgroundColor: 'var(--paper, #f8fafc)',
          borderColor: 'var(--line, #cbd5e1)'
        }"
      >
        <div class="w-full sm:w-36 aspect-video bg-black rounded-xl overflow-hidden shrink-0 relative border border-black/10">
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
          <label for="quickadd-title" class="block text-[11px] font-semibold mb-1" :style="{ color: 'var(--ink-soft, #64748b)' }">Title</label>
          <input
            id="quickadd-title"
            v-model="preview.title"
            type="text"
            class="w-full rounded-xl px-3 py-1.5 text-xs outline-none border transition"
            :style="{
              backgroundColor: 'var(--card, #ffffff)',
              borderColor: 'var(--line, #cbd5e1)',
              color: 'var(--ink, #12233a)'
            }"
          />
          <div class="flex items-center space-x-2 mt-2 text-[11px]" :style="{ color: 'var(--ink-soft, #64748b)' }">
            <span>By: <strong :style="{ color: 'var(--ink, #12233a)' }">{{ preview.author }}</strong></span>
            <span>•</span>
            <span v-if="preview.duration">Duration: {{ preview.duration }}</span>
          </div>
        </div>
      </div>

      <!-- 3. Video tags -->
      <div class="grid grid-cols-1 gap-4 mb-6">
        <!-- Categories Searchable Dropdown (Optional) -->
        <div>
          <div class="flex items-center justify-between mb-1.5">
            <span class="block text-xs font-bold uppercase tracking-wider" :style="{ color: 'var(--ink-soft, #64748b)' }">
              Categories <span class="font-normal text-[10px] lowercase">(optional)</span>
            </span>
            <span v-if="selectedTags.length > 0" class="text-[10px] text-teal-600 font-bold">
              {{ selectedTags.length }} selected
            </span>
          </div>

          <div class="relative">
            <div
              @click="categoryDropdownOpen = !categoryDropdownOpen"
              class="w-full rounded-2xl py-2.5 px-3.5 text-xs outline-none border transition flex items-center justify-between cursor-pointer shadow-xs"
              :style="{
                backgroundColor: 'var(--paper, #f8fafc)',
                borderColor: categoryDropdownOpen ? 'var(--teal, #1d8f76)' : 'var(--line, #cbd5e1)',
                color: 'var(--ink, #12233a)'
              }"
            >
              <span class="truncate font-medium">
                {{ selectedTags.length ? `${selectedTags.length} Categories picked` : 'Select categories...' }}
              </span>
              <ChevronDown class="w-4 h-4 transition-transform" :class="{ 'rotate-180': categoryDropdownOpen }" :style="{ color: 'var(--ink-soft, #64748b)' }" />
            </div>

            <div
              v-if="categoryDropdownOpen"
              class="absolute top-full left-0 right-0 mt-1.5 z-30 rounded-2xl border shadow-xl p-2 max-h-52 overflow-y-auto"
              :style="{
                backgroundColor: 'var(--card, #ffffff)',
                borderColor: 'var(--line, #cbd5e1)'
              }"
            >
              <div class="px-2 pb-2">
                <input
                  v-model="categorySearchQuery"
                  type="text"
                  aria-label="Search categories"
                  placeholder="Search categories..."
                  class="w-full rounded-xl py-1.5 px-2.5 text-xs border outline-none"
                  :style="{
                    backgroundColor: 'var(--paper, #f8fafc)',
                    borderColor: 'var(--line, #cbd5e1)',
                    color: 'var(--ink, #12233a)'
                  }"
                  @click.stop
                />
              </div>

              <div
                v-for="cat in filteredCategories"
                :key="cat.id"
                @click="toggleTag(cat.id)"
                class="p-2 rounded-xl text-xs flex items-center justify-between cursor-pointer transition hover:bg-teal-500/10"
                :class="{ 'font-bold text-teal-600 bg-teal-500/10': selectedTags.includes(cat.id) }"
              >
                <div class="flex items-center space-x-2 truncate">
                  <span>{{ cat.icon }}</span>
                  <span class="truncate">{{ cat.name }}</span>
                </div>
                <span v-if="selectedTags.includes(cat.id)" class="text-xs">✓</span>
              </div>
            </div>
          </div>

          <!-- Selected Category Pills -->
          <div v-if="selectedTags.length > 0" class="flex flex-wrap gap-1 mt-2">
            <span
              v-for="tagId in selectedTags"
              :key="tagId"
              class="inline-flex items-center space-x-1 px-2 py-0.5 rounded-lg text-[10px] font-semibold border"
              :style="{
                backgroundColor: 'var(--accent-soft, rgba(29,143,118,0.12))',
                borderColor: 'var(--teal, #1d8f76)',
                color: 'var(--teal, #1d8f76)'
              }"
            >
              <span>{{ getCategoryLabel(tagId) }}</span>
              <button type="button" @click="toggleTag(tagId)" class="hover:text-rose-500 ml-0.5">✕</button>
            </span>
          </div>
        </div>

        <!-- Legacy pool assignments are retained in data but no longer part of the workflow. -->
        <div v-if="false">
          <div class="flex items-center justify-between mb-1.5">
            <span class="block text-xs font-bold uppercase tracking-wider" :style="{ color: 'var(--ink-soft, #64748b)' }">
              Assigned Pools <span class="font-normal text-[10px] lowercase">(optional)</span>
            </span>
            <span v-if="selectedPoolIds.length > 0" class="text-[10px] text-teal-600 font-bold">
              {{ selectedPoolIds.length }} selected
            </span>
          </div>

          <div class="relative">
            <div
              @click="poolDropdownOpen = !poolDropdownOpen"
              class="w-full rounded-2xl py-2.5 px-3.5 text-xs outline-none border transition flex items-center justify-between cursor-pointer shadow-xs"
              :style="{
                backgroundColor: 'var(--paper, #f8fafc)',
                borderColor: poolDropdownOpen ? 'var(--teal, #1d8f76)' : 'var(--line, #cbd5e1)',
                color: 'var(--ink, #12233a)'
              }"
            >
              <span class="truncate font-medium">
                {{ selectedPoolIds.length ? `${selectedPoolIds.length} Pools selected` : 'Select target pools...' }}
              </span>
              <ChevronDown class="w-4 h-4 transition-transform" :class="{ 'rotate-180': poolDropdownOpen }" :style="{ color: 'var(--ink-soft, #64748b)' }" />
            </div>

            <div
              v-if="poolDropdownOpen"
              class="absolute top-full left-0 right-0 mt-1.5 z-30 rounded-2xl border shadow-xl p-2 max-h-52 overflow-y-auto"
              :style="{
                backgroundColor: 'var(--card, #ffffff)',
                borderColor: 'var(--line, #cbd5e1)'
              }"
            >
              <div class="px-2 pb-2">
                <input
                  v-model="poolSearchQuery"
                  type="text"
                  aria-label="Search pools"
                  placeholder="Search pools..."
                  class="w-full rounded-xl py-1.5 px-2.5 text-xs border outline-none"
                  :style="{
                    backgroundColor: 'var(--paper, #f8fafc)',
                    borderColor: 'var(--line, #cbd5e1)',
                    color: 'var(--ink, #12233a)'
                  }"
                  @click.stop
                />
              </div>

              <div
                v-for="p in filteredPools"
                :key="p.id"
                @click="togglePool(p.id)"
                class="p-2 rounded-xl text-xs flex items-center justify-between cursor-pointer transition hover:bg-teal-500/10"
                :class="{ 'font-bold text-teal-600 bg-teal-500/10': selectedPoolIds.includes(p.id) }"
              >
                <div class="truncate">
                  <span class="block truncate">{{ p.name }}</span>
                  <span v-if="p.is_shared" class="text-[9px] text-emerald-600">Shared Household</span>
                </div>
                <span v-if="selectedPoolIds.includes(p.id)" class="text-xs">✓</span>
              </div>
            </div>
          </div>

          <!-- Selected Pool Pills -->
          <div v-if="selectedPoolIds.length > 0" class="flex flex-wrap gap-1 mt-2">
            <span
              v-for="pId in selectedPoolIds"
              :key="pId"
              class="inline-flex items-center space-x-1 px-2 py-0.5 rounded-lg text-[10px] font-semibold border"
              :style="{
                backgroundColor: 'var(--accent-soft, rgba(29,143,118,0.12))',
                borderColor: 'var(--teal, #1d8f76)',
                color: 'var(--teal, #1d8f76)'
              }"
            >
              <span>{{ getPoolLabel(pId) }}</span>
              <button type="button" @click="togglePool(pId)" class="hover:text-rose-500 ml-0.5">✕</button>
            </span>
          </div>
        </div>
      </div>

      <!-- Error / Status Note -->
      <div v-if="error" class="mb-4 text-xs font-medium text-rose-600 bg-rose-500/10 p-3 rounded-xl border border-rose-500/30">
        {{ error }}
      </div>

      <!-- Actions -->
      <div class="flex flex-col sm:flex-row gap-2.5">
        <button
          @click="$emit('close')"
          type="button"
          class="sm:flex-none px-4 py-2.5 rounded-xl text-xs font-bold border transition hover:opacity-80"
          :style="{
            backgroundColor: 'var(--paper, #f8fafc)',
            borderColor: 'var(--line, #cbd5e1)',
            color: 'var(--ink-soft, #64748b)'
          }"
        >
          Cancel
        </button>
        <button
          @click="submitVideo(false)"
          :disabled="!url || saving"
          class="flex-1 py-2.5 px-4 rounded-xl text-xs font-bold border transition flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed active:scale-95"
          :style="{
            backgroundColor: 'var(--paper, #f8fafc)',
            borderColor: 'var(--accent-primary, #1d8f76)',
            color: 'var(--teal, #1d8f76)'
          }"
        >
          <span>Save &amp; add another</span>
        </button>
        <button
          @click="submitVideo(true)"
          :disabled="!url || saving"
          class="flex-1 py-2.5 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-2 text-white shadow-lg disabled:opacity-50 disabled:cursor-not-allowed active:scale-95"
          :style="{
            backgroundColor: 'var(--accent-primary, #1d8f76)',
            boxShadow: '0 8px 20px var(--accent-glow, rgba(29,143,118,0.3))'
          }"
        >
          <Loader2 v-if="saving" class="w-4 h-4 animate-spin" />
          <span v-else>Save to Tunza</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue';
import { X, Loader2, ChevronDown } from 'lucide-vue-next';
import { api } from '../services/api';
import { useAuthStore } from '../stores/authStore';
import { providerRegistry } from '../services/providers/ProviderRegistry';
import { showToast } from '../services/mwg';

const authStore = useAuthStore();

const props = defineProps({
  pools: {
    type: Array,
    default: () => []
  },
  profiles: {
    type: Array,
    default: () => []
  },
  initialUrl: {
    type: String,
    default: ''
  }
});

const emit = defineEmits(['close', 'added']);

const url = ref(props.initialUrl || '');
const preview = ref(null);
const loadingPreview = ref(false);
const saving = ref(false);
const error = ref('');

if (props.initialUrl) {
  setTimeout(() => fetchUrlPreview(), 300);
}

// Profile Dropdown State
const profileDropdownOpen = ref(false);
const profileSearchQuery = ref('');
const selectedProfileId = ref('all');
// Kids and parents are separate audiences: the same modal serves both, but
// never mixes them in one list.
const audience = ref('kid');

const switchAudience = (next) => {
  if (audience.value === next) return;
  audience.value = next;
  selectedProfileId.value = 'all';
  profileSearchQuery.value = '';
  profileDropdownOpen.value = false;
};

const availableProfiles = computed(() => {
  const profiles = props.profiles && props.profiles.length > 0 ? props.profiles : authStore.profiles;
  const wantedType = audience.value === 'kid' ? 'child' : 'adult';
  return profiles.filter(profile => profile.type === wantedType && profile.status !== 'dormant_locked');
});

const selectedProfileObj = computed(() => {
  if (selectedProfileId.value === 'all') return null;
  return availableProfiles.value.find(p => p.id === selectedProfileId.value);
});

const filteredProfiles = computed(() => {
  const q = profileSearchQuery.value.trim().toLowerCase();
  if (!q) return availableProfiles.value;
  return availableProfiles.value.filter(p => p.name.toLowerCase().includes(q));
});

const selectProfile = (pId) => {
  selectedProfileId.value = pId;
  profileDropdownOpen.value = false;
};

// Categories State & Dropdown
const categoryDropdownOpen = ref(false);
const categorySearchQuery = ref('');
const selectedTags = ref([]);
const dynamicCategories = ref([]);

const defaultTags = [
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

const allCategories = computed(() => {
  const list = [...defaultTags];
  for (const dc of dynamicCategories.value) {
    if (!list.some(t => t.id === dc.slug || t.id === dc.id)) {
      list.push({ id: dc.slug || dc.id, name: dc.name, icon: dc.icon || '🏷️' });
    }
  }
  return list;
});

const filteredCategories = computed(() => {
  const q = categorySearchQuery.value.trim().toLowerCase();
  if (!q) return allCategories.value.slice(0, 8);
  return allCategories.value.filter(c => c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q)).slice(0, 8);
});

const toggleTag = (tagId) => {
  if (selectedTags.value.includes(tagId)) {
    selectedTags.value = selectedTags.value.filter(t => t !== tagId);
  } else {
    selectedTags.value.push(tagId);
  }
};

const getCategoryLabel = (tagId) => {
  const item = allCategories.value.find(c => c.id === tagId);
  return item ? `${item.icon} ${item.name}` : tagId;
};

// Pools State & Dropdown
const poolDropdownOpen = ref(false);
const poolSearchQuery = ref('');
const selectedPoolIds = ref([]);

const filteredPools = computed(() => {
  const q = poolSearchQuery.value.trim().toLowerCase();
  if (!q) return props.pools.slice(0, 8);
  return props.pools.filter(p => p.name.toLowerCase().includes(q)).slice(0, 8);
});

const togglePool = (pId) => {
  if (selectedPoolIds.value.includes(pId)) {
    selectedPoolIds.value = selectedPoolIds.value.filter(id => id !== pId);
  } else {
    selectedPoolIds.value.push(pId);
  }
};

const getPoolLabel = (pId) => {
  const p = props.pools.find(item => item.id === pId);
  return p ? p.name : pId;
};

// Automatically select default pool if available
watch(() => props.pools, (newPools) => {
  if (selectedPoolIds.value.length === 0 && newPools && newPools.length > 0) {
    const sharedPool = newPools.find(p => p.is_shared) || newPools[0];
    if (sharedPool) {
      selectedPoolIds.value = [sharedPool.id];
    }
  }
}, { immediate: true });

onMounted(async () => {
  try {
    const cats = await api.getCategories();
    if (cats && cats.length) dynamicCategories.value = cats;
  } catch (e) {}
});

let debounceTimer = null;

const onUrlInput = () => {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    void fetchUrlPreview();
  }, 400);
};

const onUrlPaste = () => {
  setTimeout(() => {
    void fetchUrlPreview();
  }, 100);
};

const clearUrl = () => {
  url.value = '';
  preview.value = null;
  error.value = '';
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
    const resolved = await providerRegistry.resolve(trimmed);
    preview.value = resolved;
  } catch (err) {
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

const submitVideo = async (closeAfter = true) => {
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
      target_profile_id: selectedProfileId.value !== 'all' ? selectedProfileId.value : null,
      target_audience: audience.value === 'kid' ? 'kid' : 'adult'
    });

    emit('added');
    showToast({
      title: 'Video added',
      body: selectedProfileId.value === 'all'
        ? (audience.value === 'kid' ? 'Available to all age-eligible kids.' : 'Saved to the parent library.')
        : `Assigned to ${selectedProfileObj.value?.name || 'the selected profile'}.`,
      tone: 'success'
    });

    if (closeAfter) {
      emit('close');
      return;
    }

    // Save & add another: keep target/profile/pool context, clear the video.
    url.value = '';
    preview.value = null;
    selectedTags.value = [];
    categorySearchQuery.value = '';
    error.value = '';
  } catch (err) {
    error.value = err.message || 'Failed to save video';
    showToast({ title: 'Could not save video', body: error.value, tone: 'error' });
  } finally {
    saving.value = false;
  }
};
</script>
