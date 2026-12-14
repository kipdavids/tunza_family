<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
    <div
      class="rounded-3xl w-full max-w-md overflow-hidden shadow-2xl flex flex-col max-h-[90vh] border transition-colors duration-300"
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
            👥
          </div>
          <div>
            <h3 class="text-base font-bold" :style="{ color: 'var(--ink, #12233a)' }">
              {{ isEditing ? 'Edit Profile' : 'Add Family Profile' }}
            </h3>
            <p class="text-xs" :style="{ color: 'var(--ink-soft, #64748b)' }">
              {{ isEditing ? 'Update this profile' : 'Create a kid or parent profile' }}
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
      <div class="p-6 overflow-y-auto space-y-4">
        <!-- Avatar & Name in row -->
        <div class="space-y-2">
          <span class="block text-xs font-bold" :style="{ color: 'var(--ink-soft, #64748b)' }">Choose Avatar</span>
          <div class="flex items-center space-x-3 mb-2">
            <div
              class="w-14 h-14 rounded-2xl border-2 flex items-center justify-center text-3xl shadow-sm shrink-0"
              :style="{
                backgroundColor: 'var(--accent-soft, rgba(29,143,118,0.12))',
                borderColor: 'var(--teal, #1d8f76)'
              }"
            >
              {{ form.avatar }}
            </div>
            <div class="flex-1">
              <label for="profile-name" class="block text-xs font-bold mb-1" :style="{ color: 'var(--ink-soft, #64748b)' }">Profile Name</label>
              <input
                id="profile-name"
                v-model="form.name"
                type="text"
                required
                class="w-full rounded-xl px-3 py-2 text-xs outline-none border transition"
                :style="{
                  backgroundColor: 'var(--paper, #f8fafc)',
                  borderColor: 'var(--line, #cbd5e1)',
                  color: 'var(--ink, #12233a)'
                }"
                placeholder="e.g. Amani, Baraka, David"
              />
            </div>
          </div>

          <!-- Avatar Emoji Selector Grid -->
          <div
            class="flex flex-wrap gap-2 p-2.5 rounded-2xl border"
            :style="{
              backgroundColor: 'var(--paper, #f8fafc)',
              borderColor: 'var(--line, #e2e8f0)'
            }"
          >
            <button
              v-for="emoji in availableEmojis"
              :key="emoji"
              type="button"
              @click="form.avatar = emoji"
              :class="[
                'w-9 h-9 rounded-xl flex items-center justify-center text-xl transition transform hover:scale-110',
                form.avatar === emoji ? 'shadow-sm ring-2' : 'hover:opacity-80'
              ]"
              :style="{
                backgroundColor: form.avatar === emoji ? 'var(--accent-soft, rgba(29,143,118,0.18))' : 'var(--card, #ffffff)',
                borderColor: form.avatar === emoji ? 'var(--teal, #1d8f76)' : 'transparent'
              }"
            >
              {{ emoji }}
            </button>
          </div>
        </div>

        <!-- Profile type: kid vs parent -->
        <div>
          <span class="block text-xs font-bold mb-1.5" :style="{ color: 'var(--ink-soft, #64748b)' }">Profile type</span>
          <div class="grid grid-cols-2 gap-2" role="tablist" aria-label="Profile type">
            <button
              type="button"
              role="tab"
              :aria-selected="form.type === 'child'"
              @click="switchType('child')"
              class="py-2.5 rounded-xl text-xs font-bold border transition"
              :style="form.type === 'child'
                ? { backgroundColor: 'var(--accent-soft, rgba(29,143,118,0.12))', borderColor: 'var(--teal, #1d8f76)', color: 'var(--teal, #1d8f76)' }
                : { borderColor: 'var(--line, #cbd5e1)', color: 'var(--ink-soft, #64748b)' }"
            >🧒 Kid</button>
            <button
              type="button"
              role="tab"
              :aria-selected="form.type === 'adult'"
              @click="switchType('adult')"
              class="py-2.5 rounded-xl text-xs font-bold border transition"
              :style="form.type === 'adult'
                ? { backgroundColor: 'var(--accent-soft, rgba(29,143,118,0.12))', borderColor: 'var(--teal, #1d8f76)', color: 'var(--teal, #1d8f76)' }
                : { borderColor: 'var(--line, #cbd5e1)', color: 'var(--ink-soft, #64748b)' }"
            >🛡️ Parent</button>
          </div>
        </div>

        <!-- Parent PIN (adults only) -->
        <div v-if="form.type === 'adult'">
          <label for="parent-pin" class="block text-xs font-bold mb-1.5" :style="{ color: 'var(--ink-soft, #64748b)' }">
            {{ isEditing ? 'New PIN (optional)' : 'Parent PIN' }}
          </label>
          <input
            id="parent-pin"
            v-model="form.pin"
            type="password"
            inputmode="numeric"
            pattern="\d{4,8}"
            minlength="4"
            maxlength="8"
            :required="!isEditing"
            placeholder="4–8 digits"
            autocomplete="new-password"
            class="w-full rounded-xl px-3.5 py-2.5 text-xs outline-none border tracking-widest"
            :style="{ backgroundColor: 'var(--paper, #f8fafc)', borderColor: 'var(--line, #cbd5e1)', color: 'var(--ink, #12233a)' }"
          />
          <p class="text-[11px] mt-1" :style="{ color: 'var(--ink-soft, #64748b)' }">This PIN unlocks parent controls on kid devices.</p>
        </div>

        <!-- Age Band (Only for Child profiles) -->
        <div v-if="form.type === 'child'">
          <label for="age-bracket" class="block text-xs font-bold mb-1.5" :style="{ color: 'var(--ink-soft, #64748b)' }">Age Bracket</label>
          <select
            id="age-bracket"
            v-model="form.age_band"
            class="w-full rounded-xl px-3.5 py-2.5 text-xs outline-none border transition"
            :style="{
              backgroundColor: 'var(--paper, #f8fafc)',
              borderColor: 'var(--line, #cbd5e1)',
              color: 'var(--ink, #12233a)'
            }"
          >
            <option value="0-2">0-2 years (Infant / Baby Sensory)</option>
            <option value="3-5">3-5 years (Toddler / Preschool)</option>
            <option value="6-9">6-9 years (Junior Elementary)</option>
            <option value="10-12">10-12 years (Pre-teen)</option>
            <option value="13-17">13-17 years (Teen)</option>
          </select>
        </div>

        <div v-if="form.type === 'child'" class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label class="block text-xs font-bold" :style="{ color: 'var(--ink-soft, #64748b)' }">
            Child username
            <input v-model="form.username" type="text" autocomplete="off" :required="!isEditing" placeholder="e.g. amani" class="mt-1 w-full rounded-xl px-3.5 py-2.5 text-xs outline-none border" :style="{ backgroundColor: 'var(--paper, #f8fafc)', borderColor: 'var(--line, #cbd5e1)', color: 'var(--ink, #12233a)' }" />
          </label>
          <label class="block text-xs font-bold" :style="{ color: 'var(--ink-soft, #64748b)' }">
            {{ isEditing ? 'New password (optional)' : 'Child password' }}
            <input v-model="form.password" type="password" autocomplete="new-password" :required="!isEditing" placeholder="Set a sign-in password" class="mt-1 w-full rounded-xl px-3.5 py-2.5 text-xs outline-none border" :style="{ backgroundColor: 'var(--paper, #f8fafc)', borderColor: 'var(--line, #cbd5e1)', color: 'var(--ink, #12233a)' }" />
          </label>
        </div>

        <div>
          <label for="profile-tags" class="block text-xs font-bold mb-1.5" :style="{ color: 'var(--ink-soft, #64748b)' }">Interests and tags</label>
          <input id="profile-tags" v-model="form.tags" type="text" class="w-full rounded-xl px-3.5 py-2.5 text-xs outline-none border" :style="{ backgroundColor: 'var(--paper, #f8fafc)', borderColor: 'var(--line, #cbd5e1)', color: 'var(--ink, #12233a)' }" placeholder="science, animals, bedtime" />
          <div v-if="availableTags.length" class="flex flex-wrap gap-1.5 mt-2">
            <button v-for="tag in availableTags" :key="tag.slug || tag.id" type="button" @click="toggleProfileTag(tag.slug || tag.name)" class="px-2 py-1 rounded-full border text-[10px] font-semibold transition" :style="{ borderColor: selectedProfileTags.includes(normalizeTag(tag.slug || tag.name)) ? 'var(--teal, #1d8f76)' : 'var(--line, #cbd5e1)', backgroundColor: selectedProfileTags.includes(normalizeTag(tag.slug || tag.name)) ? 'var(--accent-soft, rgba(29,143,118,0.12))' : 'var(--card, #fff)', color: selectedProfileTags.includes(normalizeTag(tag.slug || tag.name)) ? 'var(--teal, #1d8f76)' : 'var(--ink-soft, #64748b)' }">{{ tag.icon || '🏷️' }} {{ tag.name }}</button>
          </div>
          <p class="text-[11px] mt-1" :style="{ color: 'var(--ink-soft, #64748b)' }">
            {{ form.type === 'child'
              ? 'Tagged videos and videos assigned directly to this child appear in their feed. Leave blank to use all age-appropriate family videos.'
              : 'Tags help organize this parent’s own library and watch mode.' }}
          </p>
        </div>

        <!-- Notes -->
        <div>
          <label for="profile-notes" class="block text-xs font-bold mb-1.5" :style="{ color: 'var(--ink-soft, #64748b)' }">
            {{ form.type === 'child' ? 'Note for this child (optional)' : 'Profile note (optional)' }}
          </label>
          <textarea
            id="profile-notes"
            v-model="form.notes"
            rows="2"
            class="w-full rounded-xl px-3.5 py-2.5 text-xs outline-none border transition resize-y"
            :style="{ backgroundColor: 'var(--paper, #f8fafc)', borderColor: 'var(--line, #cbd5e1)', color: 'var(--ink, #12233a)' }"
            placeholder="E.g. Loves dinosaurs, bedtime only on weekdays, no scary videos…"
          ></textarea>
        </div>


        <div v-if="error" class="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-600 text-xs font-medium">
          {{ error }}
        </div>
      </div>

      <!-- Footer Actions -->
      <div
        class="px-6 py-4 border-t flex items-center justify-end space-x-2"
        :style="{
          backgroundColor: 'var(--paper, #f8fafc)',
          borderColor: 'var(--line, #e2e8f0)'
        }"
      >
        <button
          type="button"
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
          type="button"
          :disabled="saving"
          @click="saveProfile"
          class="px-5 py-2 text-white text-xs font-bold rounded-xl shadow-lg transition flex items-center space-x-1.5 active:scale-95 disabled:opacity-50"
          :style="{
            backgroundColor: 'var(--accent-primary, #1d8f76)',
            boxShadow: '0 4px 14px var(--accent-glow, rgba(29,143,118,0.3))'
          }"
        >
          <Loader2 v-if="saving" class="w-3.5 h-3.5 animate-spin" />
          <span>{{ saving ? 'Saving...' : isEditing ? 'Update Profile' : 'Add Profile' }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue';
import { X, Loader2 } from 'lucide-vue-next';
import { api } from '../services/api';

const props = defineProps({
  profile: {
    type: Object,
    default: null
  },
  pools: {
    type: Array,
    default: () => []
  }
});

const emit = defineEmits(['close', 'saved']);

const isEditing = computed(() => Boolean(props.profile?.id));
const availableTags = ref([]);
const saving = ref(false);
const error = ref('');

const availableEmojis = [
  '👶', '👧', '👦', '🧒', '🧑‍🎓', '👩‍🏫', '👨‍💻', '🦸', '🦁', '🐼', '🦄', '🚀', '🎨', '🎵', '⚽', '🎮'
];

const form = reactive({
  name: props.profile?.name || '',
  avatar: props.profile?.avatar || '👶',
  type: props.profile?.type || 'child',
  age_band: props.profile?.age_band || '3-5',
  username: props.profile?.username || '',
  password: '',
  pin: '',
  notes: props.profile?.notes || '',
  tags: (props.profile?.preferences?.tags || []).join(', ')
});

function switchType(next) {
  if (form.type === next) return;
  form.type = next;
  if (next === 'adult' && !['🛡️', '👨‍💻', '👩‍🏫', '👩', '👨'].includes(form.avatar)) form.avatar = '🛡️';
  if (next === 'child' && form.avatar === '🛡️') form.avatar = '🧒';
}

const normalizeTag = (tag) => String(tag || '').trim().toLowerCase().replace(/\s+/g, '-');
const selectedProfileTags = computed(() => form.tags.split(',').map(normalizeTag).filter(Boolean));
function toggleProfileTag(tag) {
  const selected = selectedProfileTags.value;
  const value = normalizeTag(tag);
  const next = selected.includes(value) ? selected.filter(item => item !== value) : [...selected, value];
  form.tags = next.join(', ');
}

onMounted(async () => {
  try { availableTags.value = await api.getCategories(); } catch (_) { availableTags.value = []; }
});

const saveProfile = async () => {
  if (!form.name.trim()) {
    error.value = 'Profile name is required.';
    return;
  }

  saving.value = true;
  error.value = '';

  try {
    const isChild = form.type === 'child';
    const payload = {
      id: props.profile?.id,
      name: form.name.trim(),
      avatar: form.avatar,
      type: form.type,
      age_band: isChild ? form.age_band : null,
      username: isChild ? form.username.trim().toLowerCase() : null,
      password: isChild ? (form.password || undefined) : undefined,
      pin: !isChild ? (form.pin || undefined) : undefined,
      notes: form.notes?.trim() || '',
      preferences: { ...(props.profile?.preferences || {}), tags: form.tags.split(',').map(tag => tag.trim().toLowerCase()).filter(Boolean) }
    };

    await api.saveProfile(payload);
    emit('saved');
    emit('close');
  } catch (err) {
    error.value = err.message || 'Failed to save profile';
  } finally {
    saving.value = false;
  }
};
</script>
