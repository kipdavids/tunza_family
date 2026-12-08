<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
    <div
      class="rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col max-h-[90vh] border transition-colors duration-300"
      :style="{
        backgroundColor: 'var(--card, #ffffff)',
        borderColor: 'var(--line, #e2e8f0)',
        color: 'var(--ink, #12233a)'
      }"
    >
      <!-- Header -->
      <div
        class="px-6 py-4 border-b flex items-center justify-between"
        :style="{ borderColor: 'var(--line, #e2e8f0)' }"
      >
        <div class="flex items-center space-x-2.5">
          <div
            class="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm border shadow-sm"
            :style="{
              backgroundColor: 'var(--accent-soft, rgba(29,143,118,0.12))',
              borderColor: 'var(--teal, #1d8f76)',
              color: 'var(--teal, #1d8f76)'
            }"
          >
            ✏️
          </div>
          <div>
            <h3 class="text-base font-bold" :style="{ color: 'var(--ink, #12233a)' }">
              Edit Video Details
            </h3>
            <p class="text-xs" :style="{ color: 'var(--ink-soft, #64748b)' }">
              Update video metadata, profiles, categories and pools
            </p>
          </div>
        </div>
        <button
          @click="$emit('close')"
          class="p-2 rounded-xl transition hover:opacity-75"
          :style="{ color: 'var(--ink-soft, #64748b)', backgroundColor: 'var(--paper, #f8fafc)' }"
        >
          <X class="w-5 h-5" />
        </button>
      </div>

      <!-- Form Body -->
      <div class="p-6 overflow-y-auto space-y-5">
        <!-- 1. PROFILES DROPDOWN (FIRST & SEARCHABLE) -->
        <div>
          <label class="block text-xs font-bold mb-1.5 uppercase tracking-wider" :style="{ color: 'var(--ink-soft, #64748b)' }">
            Target Profile (Searchable)
          </label>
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
                <span class="text-base">{{ selectedProfileObj?.avatar || '🌟' }}</span>
                <span class="font-bold truncate">{{ selectedProfileObj?.name || 'All Household Profiles' }}</span>
                <span v-if="selectedProfileObj?.age_band" class="text-[10px] px-1.5 py-0.5 rounded-full border bg-teal-500/10 text-teal-600 border-teal-500/30">
                  {{ selectedProfileObj.age_band }} yrs
                </span>
              </div>
              <ChevronDown class="w-4 h-4 transition-transform" :class="{ 'rotate-180': profileDropdownOpen }" :style="{ color: 'var(--ink-soft, #64748b)' }" />
            </div>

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
                <span>🌟</span>
                <span>All Household Profiles</span>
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
                <span class="text-[10px] text-[#8fb0a3] capitalize">{{ prof.type === 'adult' ? 'Curator' : `${prof.age_band || 'Kid'} yrs` }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Thumbnail preview & Platform Tag -->
        <div
          class="flex items-start space-x-3 p-3 rounded-2xl border"
          :style="{
            backgroundColor: 'var(--paper, #f8fafc)',
            borderColor: 'var(--line, #e2e8f0)'
          }"
        >
          <img
            :src="video.thumbnail"
            :alt="video.title"
            class="w-24 aspect-video object-cover rounded-xl bg-black shrink-0 border border-black/10"
          />
          <div class="min-w-0 flex-1">
            <span class="text-[10px] font-mono uppercase tracking-wider block mb-1 font-semibold" :style="{ color: 'var(--ink-soft, #64748b)' }">
              {{ video.platform?.toUpperCase() }} • {{ video.duration || '00:00' }}
            </span>
            <p class="text-xs font-bold line-clamp-2" :style="{ color: 'var(--ink, #12233a)' }">
              {{ form.title }}
            </p>
          </div>
        </div>

        <!-- Title Input -->
        <div>
          <label class="block text-xs font-bold mb-1.5" :style="{ color: 'var(--ink-soft, #64748b)' }">Video Title</label>
          <input
            v-model="form.title"
            type="text"
            required
            class="w-full rounded-xl px-3.5 py-2.5 text-xs outline-none border transition"
            :style="{
              backgroundColor: 'var(--paper, #f8fafc)',
              borderColor: 'var(--line, #cbd5e1)',
              color: 'var(--ink, #12233a)'
            }"
            placeholder="Title of video"
          />
        </div>

        <!-- Author / Creator Account -->
        <div>
          <label class="block text-xs font-bold mb-1.5" :style="{ color: 'var(--ink-soft, #64748b)' }">Creator / Account Name</label>
          <input
            v-model="form.author"
            type="text"
            class="w-full rounded-xl px-3.5 py-2.5 text-xs outline-none border transition"
            :style="{
              backgroundColor: 'var(--paper, #f8fafc)',
              borderColor: 'var(--line, #cbd5e1)',
              color: 'var(--ink, #12233a)'
            }"
            placeholder="e.g. Super Simple Songs, SciShow Kids"
          />
        </div>

        <!-- 2. CATEGORIES & POOLS DROPDOWNS (SIDE-BY-SIDE 2-COLUMN) -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <!-- Categories Searchable Dropdown (Optional) -->
          <div>
            <div class="flex items-center justify-between mb-1.5">
              <label class="block text-xs font-bold uppercase tracking-wider" :style="{ color: 'var(--ink-soft, #64748b)' }">
                Categories <span class="font-normal text-[10px] lowercase">(optional)</span>
              </label>
              <span v-if="form.category_tags.length > 0" class="text-[10px] text-teal-600 font-bold">
                {{ form.category_tags.length }}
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
                  {{ form.category_tags.length ? `${form.category_tags.length} Categories picked` : 'Select categories...' }}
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
                  :class="{ 'font-bold text-teal-600 bg-teal-500/10': form.category_tags.includes(cat.id) }"
                >
                  <div class="flex items-center space-x-2 truncate">
                    <span>{{ cat.icon }}</span>
                    <span class="truncate">{{ cat.name }}</span>
                  </div>
                  <span v-if="form.category_tags.includes(cat.id)" class="text-xs">✓</span>
                </div>
              </div>
            </div>

            <!-- Category Pills -->
            <div v-if="form.category_tags.length > 0" class="flex flex-wrap gap-1 mt-2">
              <span
                v-for="tagId in form.category_tags"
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

          <!-- Pools Searchable Dropdown (Optional) -->
          <div>
            <div class="flex items-center justify-between mb-1.5">
              <label class="block text-xs font-bold uppercase tracking-wider" :style="{ color: 'var(--ink-soft, #64748b)' }">
                Assigned Pools <span class="font-normal text-[10px] lowercase">(optional)</span>
              </label>
              <span v-if="form.pools.length > 0" class="text-[10px] text-teal-600 font-bold">
                {{ form.pools.length }}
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
                  {{ form.pools.length ? `${form.pools.length} Pools selected` : 'Select target pools...' }}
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
                  :class="{ 'font-bold text-teal-600 bg-teal-500/10': form.pools.includes(p.id) }"
                >
                  <div class="truncate">
                    <span class="block truncate">{{ p.name }}</span>
                    <span v-if="p.is_shared" class="text-[9px] text-emerald-600">Shared Household</span>
                  </div>
                  <span v-if="form.pools.includes(p.id)" class="text-xs">✓</span>
                </div>
              </div>
            </div>

            <!-- Pool Pills -->
            <div v-if="form.pools.length > 0" class="flex flex-wrap gap-1 mt-2">
              <span
                v-for="pId in form.pools"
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

        <!-- Error Alert -->
        <div v-if="error" class="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-500 text-xs font-medium">
          {{ error }}
        </div>
      </div>

      <!-- Footer Actions -->
      <div
        class="px-6 py-4 border-t flex items-center justify-end space-x-3"
        :style="{
          backgroundColor: 'var(--paper, #f8fafc)',
          borderColor: 'var(--line, #e2e8f0)'
        }"
      >
        <button
          @click="$emit('close')"
          class="px-4 py-2 text-xs font-bold rounded-xl border transition hover:opacity-80"
          :style="{
            backgroundColor: 'var(--card, #ffffff)',
            borderColor: 'var(--line, #cbd5e1)',
            color: 'var(--ink-soft, #64748b)'
          }"
        >
          Cancel
        </button>
        <button
          @click="saveChanges"
          :disabled="submitting || !form.title.trim()"
          class="px-5 py-2 text-xs font-bold text-white rounded-xl shadow-lg transition flex items-center space-x-1.5 disabled:opacity-50 active:scale-95"
          :style="{
            backgroundColor: 'var(--accent-primary, #1d8f76)',
            boxShadow: '0 8px 20px var(--accent-glow, rgba(29,143,118,0.3))'
          }"
        >
          <Loader2 v-if="submitting" class="w-3.5 h-3.5 animate-spin" />
          <span>Save Changes</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { X, Loader2, ChevronDown } from 'lucide-vue-next';
import { api } from '../services/api';
import { useAuthStore } from '../stores/authStore';

const authStore = useAuthStore();

const props = defineProps({
  video: {
    type: Object,
    required: true
  },
  pools: {
    type: Array,
    default: () => []
  },
  profiles: {
    type: Array,
    default: () => []
  }
});

const emit = defineEmits(['close', 'saved']);

// Profile State & Dropdown
const profileDropdownOpen = ref(false);
const profileSearchQuery = ref('');

const availableProfiles = computed(() => {
  return props.profiles && props.profiles.length > 0 ? props.profiles : authStore.profiles;
});

/* A child sees a video through the pools assigned to their profile. So the
   "target profile" is derived from the video's current pools — not from
   added_by_profile_id, which only records who added it. */
const poolIdsOf = (profile) => (profile?.pools || []).map((p) => p.id || p);

const profileIdFromPools = (poolIds) => {
  const wanted = new Set(poolIds);
  if (wanted.size === 0) return 'all';
  // Pick the profile whose pools overlap most with the video's pools. A
  // single shared pool (e.g. a personal "Private" pool) is enough to identify
  // its owner without requiring an exact match.
  let best = null;
  let bestScore = 0;
  for (const profile of availableProfiles.value) {
    const own = poolIdsOf(profile);
    if (!own.length) continue;
    const score = own.filter((id) => wanted.has(id)).length / own.length;
    if (score > bestScore) { bestScore = score; best = profile; }
  }
  return best?.id ?? 'all';
};

const currentPoolIds = Array.isArray(props.video?.pools)
  ? props.video.pools.map((p) => p.id || p)
  : [];

const selectedProfileId = ref(
  profileIdFromPools(currentPoolIds) !== 'all'
    ? profileIdFromPools(currentPoolIds)
    : (props.video?.added_by_profile_id || 'all'),
);

const selectedProfileObj = computed(() => {
  if (selectedProfileId.value === 'all') return null;
  return availableProfiles.value.find(p => p.id === selectedProfileId.value);
});

const filteredProfiles = computed(() => {
  const q = profileSearchQuery.value.trim().toLowerCase();
  if (!q) return availableProfiles.value;
  return availableProfiles.value.filter(p => p.name.toLowerCase().includes(q));
});

/* Choosing a target profile re-points the video: its pools become that
   profile's pools, which is exactly what determines where it appears. */
const selectProfile = (pId) => {
  selectedProfileId.value = pId;
  const profile = pId === 'all' ? null : availableProfiles.value.find((p) => p.id === pId);
  const nextPools = profile ? poolIdsOf(profile) : props.pools.filter((p) => p.is_shared).map((p) => p.id);
  // Only re-point when we actually know where this profile's videos live.
  // A profile with no pools yet keeps the current pools instead of emptying the video.
  if (nextPools.length > 0) form.value.pools = nextPools;
  profileDropdownOpen.value = false;
};

// Form State
const form = ref({
  title: props.video.title || '',
  author: props.video.author || '',
  category_tags: Array.isArray(props.video.category_tags) ? [...props.video.category_tags] : [],
  pools: [...currentPoolIds]
});

// Categories State & Dropdown
const categoryDropdownOpen = ref(false);
const categorySearchQuery = ref('');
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
  if (form.value.category_tags.includes(tagId)) {
    form.value.category_tags = form.value.category_tags.filter(t => t !== tagId);
  } else {
    form.value.category_tags.push(tagId);
  }
};

const getCategoryLabel = (tagId) => {
  const item = allCategories.value.find(c => c.id === tagId);
  return item ? `${item.icon} ${item.name}` : tagId;
};

// Pools State & Dropdown
const poolDropdownOpen = ref(false);
const poolSearchQuery = ref('');

const filteredPools = computed(() => {
  const q = poolSearchQuery.value.trim().toLowerCase();
  if (!q) return props.pools.slice(0, 8);
  return props.pools.filter(p => p.name.toLowerCase().includes(q)).slice(0, 8);
});

const togglePool = (pId) => {
  if (form.value.pools.includes(pId)) {
    form.value.pools = form.value.pools.filter(id => id !== pId);
  } else {
    form.value.pools.push(pId);
  }
  // Keep the profile dropdown honest when pools are edited directly.
  const inferred = profileIdFromPools(form.value.pools);
  if (inferred !== 'all' || !form.value.pools.length) selectedProfileId.value = inferred;
  else selectedProfileId.value = 'all';
};

const getPoolLabel = (pId) => {
  const p = props.pools.find(item => item.id === pId);
  return p ? p.name : pId;
};

const submitting = ref(false);
const error = ref(null);

onMounted(async () => {
  try {
    const cats = await api.getCategories();
    if (cats && cats.length) dynamicCategories.value = cats;
  } catch (e) {}
});

async function saveChanges() {
  if (!form.value.title.trim()) {
    error.value = 'Please provide a video title.';
    return;
  }

  submitting.value = true;
  error.value = null;

  try {
    await api.updateVideo(props.video.id, {
      title: form.value.title.trim(),
      author: form.value.author.trim(),
      category_tags: form.value.category_tags,
      // This is what actually moves the video between children's libraries.
      target_pool_ids: form.value.pools,
      // Metadata only — kept in sync so reopening the modal shows the same profile.
      added_by_profile_id: selectedProfileId.value !== 'all' ? selectedProfileId.value : null,
    });
    emit('saved');
    emit('close');
  } catch (err) {
    error.value = err.message || 'Failed to update video.';
  } finally {
    submitting.value = false;
  }
}
</script>
