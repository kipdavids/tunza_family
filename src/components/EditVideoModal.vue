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
              Update video details and tags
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
        <div>
          <span class="block text-xs font-bold mb-1.5 uppercase tracking-wider" :style="{ color: 'var(--ink-soft, #64748b)' }">
            Who is this video for?
          </span>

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
          <label for="edit-video-title" class="block text-xs font-bold mb-1.5" :style="{ color: 'var(--ink-soft, #64748b)' }">Video Title</label>
          <input
            id="edit-video-title"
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
          <label for="edit-video-author" class="block text-xs font-bold mb-1.5" :style="{ color: 'var(--ink-soft, #64748b)' }">Creator / Account Name</label>
          <input
            id="edit-video-author"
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

        <!-- 2. Video tags -->
        <p class="-mt-2 text-[11px]" :style="{ color: 'var(--ink-soft, #64748b)' }">Children see videos whose tags match their interests and age range.</p>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <!-- Categories Searchable Dropdown (Optional) -->
          <div>
            <div class="flex items-center justify-between mb-1.5">
              <span class="block text-xs font-bold uppercase tracking-wider" :style="{ color: 'var(--ink-soft, #64748b)' }">
                Categories <span class="font-normal text-[10px] lowercase">(optional)</span>
              </span>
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

const allProfiles = computed(() => (
  props.profiles && props.profiles.length > 0 ? props.profiles : authStore.profiles
));

const initialTarget = allProfiles.value.find(p => p.id === props.video?.target_profile_id);
const audience = ref(
  props.video?.target_audience === 'adult' || initialTarget?.type === 'adult' ? 'adult' : 'kid'
);

const switchAudience = (next) => {
  if (audience.value === next) return;
  audience.value = next;
  selectedProfileId.value = 'all';
  profileSearchQuery.value = '';
  profileDropdownOpen.value = false;
};

const availableProfiles = computed(() => {
  const wantedType = audience.value === 'kid' ? 'child' : 'adult';
  return allProfiles.value.filter(p => p.type === wantedType && p.status !== 'dormant_locked');
});

const selectedProfileId = ref(props.video?.target_profile_id || 'all');

const selectedProfileObj = computed(() => {
  if (selectedProfileId.value === 'all') return null;
  return availableProfiles.value.find(p => p.id === selectedProfileId.value)
    || allProfiles.value.find(p => p.id === selectedProfileId.value);
});

const filteredProfiles = computed(() => {
  const q = profileSearchQuery.value.trim().toLowerCase();
  if (!q) return availableProfiles.value;
  return availableProfiles.value.filter(p => p.name.toLowerCase().includes(q));
});

/* Assign the video directly to a child profile or make it available to all kids. */
const selectProfile = (pId) => {
  selectedProfileId.value = pId;
  profileDropdownOpen.value = false;
};

// Form State
const form = ref({
  title: props.video.title || '',
  author: props.video.author || '',
  category_tags: Array.isArray(props.video.category_tags) ? [...props.video.category_tags] : []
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
      target_profile_id: selectedProfileId.value !== 'all' ? selectedProfileId.value : null,
      target_audience: audience.value === 'kid' ? 'kid' : 'adult',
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
