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
              {{ isEditing ? 'Update profile settings & assigned pools' : 'Create a child or adult profile' }}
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
          <label class="block text-xs font-bold" :style="{ color: 'var(--ink-soft, #64748b)' }">Choose Avatar</label>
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
              <label class="block text-xs font-bold mb-1" :style="{ color: 'var(--ink-soft, #64748b)' }">Profile Name</label>
              <input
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

        <!-- Profile Type: Child or Adult -->
        <div>
          <label class="block text-xs font-bold mb-1.5" :style="{ color: 'var(--ink-soft, #64748b)' }">Profile Type</label>
          <div class="grid grid-cols-2 gap-3">
            <button
              type="button"
              @click="form.type = 'child'"
              :class="[
                'p-3 rounded-2xl border text-left transition',
                form.type === 'child' ? 'shadow-xs' : 'hover:opacity-85'
              ]"
              :style="{
                backgroundColor: form.type === 'child' ? 'var(--accent-soft, rgba(29,143,118,0.12))' : 'var(--paper, #f8fafc)',
                borderColor: form.type === 'child' ? 'var(--teal, #1d8f76)' : 'var(--line, #e2e8f0)',
                color: 'var(--ink, #12233a)'
              }"
            >
              <span class="text-sm font-bold block mb-0.5">👶 Child</span>
              <span class="text-[10px] block" :style="{ color: 'var(--ink-soft, #64748b)' }">Restricted safe stream without external exits</span>
            </button>

            <button
              type="button"
              @click="form.type = 'adult'"
              :class="[
                'p-3 rounded-2xl border text-left transition',
                form.type === 'adult' ? 'shadow-xs' : 'hover:opacity-85'
              ]"
              :style="{
                backgroundColor: form.type === 'adult' ? 'var(--accent-soft, rgba(29,143,118,0.12))' : 'var(--paper, #f8fafc)',
                borderColor: form.type === 'adult' ? 'var(--teal, #1d8f76)' : 'var(--line, #e2e8f0)',
                color: 'var(--ink, #12233a)'
              }"
            >
              <span class="text-sm font-bold block mb-0.5">👨‍💼 Adult / Parent</span>
              <span class="text-[10px] block" :style="{ color: 'var(--ink-soft, #64748b)' }">Can curate videos and manage household</span>
            </button>
          </div>
        </div>

        <!-- Age Band (Only for Child profiles) -->
        <div v-if="form.type === 'child'">
          <label class="block text-xs font-bold mb-1.5" :style="{ color: 'var(--ink-soft, #64748b)' }">Age Bracket</label>
          <select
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

        <!-- 4-digit PIN -->
        <div>
          <label class="block text-xs font-bold mb-1.5" :style="{ color: 'var(--ink-soft, #64748b)' }">
            {{ form.type === 'adult'
              ? (isEditing ? 'Change Master PIN (Leave blank to keep current)' : 'Master 4-Digit PIN')
              : 'Kids login PIN (optional)' }}
          </label>
          <input
            v-model="form.pin"
            type="password"
            maxlength="4"
            inputmode="numeric"
            class="w-full rounded-xl px-3.5 py-2.5 text-xs outline-none border transition font-mono tracking-widest"
            :style="{
              backgroundColor: 'var(--paper, #f8fafc)',
              borderColor: 'var(--line, #cbd5e1)',
              color: 'var(--ink, #12233a)'
            }"
            :placeholder="form.type === 'adult' ? 'e.g. 1234' : 'Optional 4-digit PIN'"
            :required="!isEditing && form.type === 'adult'"
          />
          <p v-if="form.type === 'child'" class="text-[11px] mt-1" :style="{ color: 'var(--ink-soft, #64748b)' }">If set, your child enters this once on their device. Change it here to require sign-in again.</p>
        </div>

        <!-- Notes -->
        <div>
          <label class="block text-xs font-bold mb-1.5" :style="{ color: 'var(--ink-soft, #64748b)' }">
            {{ form.type === 'child' ? 'Note for this child (optional)' : 'Profile note (optional)' }}
          </label>
          <textarea
            v-model="form.notes"
            rows="2"
            class="w-full rounded-xl px-3.5 py-2.5 text-xs outline-none border transition resize-y"
            :style="{ backgroundColor: 'var(--paper, #f8fafc)', borderColor: 'var(--line, #cbd5e1)', color: 'var(--ink, #12233a)' }"
            placeholder="E.g. Loves dinosaurs, bedtime only on weekdays, no scary videos…"
          ></textarea>
        </div>

        <!-- Assigned Video Pools -->
        <div>
          <label class="block text-xs font-bold mb-1.5" :style="{ color: 'var(--ink-soft, #64748b)' }">Assigned Pools</label>
          <p class="text-[11px] mb-2" :style="{ color: 'var(--ink-soft, #64748b)' }">Videos from these pools will appear on this profile's screen</p>
          <div
            class="space-y-2 p-3 rounded-2xl border max-h-48 overflow-y-auto"
            :style="{
              backgroundColor: 'var(--paper, #f8fafc)',
              borderColor: 'var(--line, #e2e8f0)'
            }"
          >
            <label
              v-for="pool in pools"
              :key="pool.id"
              :class="[
                'flex items-center space-x-3 p-2 rounded-xl border cursor-pointer transition select-none',
                form.assigned_pool_ids.includes(pool.id) ? 'font-bold shadow-xs' : 'hover:opacity-85'
              ]"
              :style="{
                backgroundColor: form.assigned_pool_ids.includes(pool.id) ? 'var(--accent-soft, rgba(29,143,118,0.12))' : 'var(--card, #ffffff)',
                borderColor: form.assigned_pool_ids.includes(pool.id) ? 'var(--teal, #1d8f76)' : 'var(--line, #e2e8f0)',
                color: 'var(--ink, #12233a)'
              }"
            >
              <input
                type="checkbox"
                :value="pool.id"
                v-model="form.assigned_pool_ids"
                class="w-4 h-4 rounded cursor-pointer"
                :style="{ accentColor: 'var(--teal, #1d8f76)' }"
              />
              <div class="min-w-0 flex-1">
                <span class="text-xs block">{{ pool.name }}</span>
                <span class="text-[10px] truncate block opacity-75">{{ pool.video_count || 0 }} videos</span>
              </div>
              <span
                class="px-2 py-0.5 rounded text-[10px] font-semibold border"
                :style="{
                  backgroundColor: pool.is_shared ? 'rgba(16, 185, 129, 0.12)' : 'var(--paper, #f8fafc)',
                  borderColor: 'var(--line, #e2e8f0)',
                  color: pool.is_shared ? '#059669' : 'var(--ink-soft, #64748b)'
                }"
              >
                {{ pool.is_shared ? 'Shared' : 'Private' }}
              </span>
            </label>
          </div>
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
import { ref, reactive, computed } from 'vue';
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
  pin: '',
  notes: props.profile?.notes || '',
  assigned_pool_ids: (props.profile?.pools || []).map(p => p.id)
});

const saveProfile = async () => {
  if (!form.name.trim()) {
    error.value = 'Profile name is required.';
    return;
  }

  saving.value = true;
  error.value = '';

  try {
    const payload = {
      id: props.profile?.id,
      name: form.name.trim(),
      avatar: form.avatar,
      type: form.type,
      age_band: form.type === 'child' ? form.age_band : null,
      notes: form.notes?.trim() || '',
      assigned_pool_ids: form.assigned_pool_ids
    };

    if (form.pin) {
      payload.pin = form.pin;
    }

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
