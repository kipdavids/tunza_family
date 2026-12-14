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
            📁
          </div>
          <div>
            <h3 class="text-base font-bold" :style="{ color: 'var(--ink, #12233a)' }">
              {{ isEditing ? 'Edit Video Pool' : 'Create New Video Pool' }}
            </h3>
            <p class="text-xs" :style="{ color: 'var(--ink-soft, #64748b)' }">
              {{ isEditing ? 'Update pool settings & viewer permissions' : 'Organize videos for family members' }}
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
        <!-- Pool Name -->
        <div>
          <label for="pool-name" class="block text-xs font-bold mb-1.5" :style="{ color: 'var(--ink-soft, #64748b)' }">Pool Name</label>
          <input
            id="pool-name"
            v-model="form.name"
            type="text"
            required
            class="w-full rounded-xl px-3.5 py-2.5 text-xs outline-none border transition"
            :style="{
              backgroundColor: 'var(--paper, #f8fafc)',
              borderColor: 'var(--line, #cbd5e1)',
              color: 'var(--ink, #12233a)'
            }"
            placeholder="e.g. Bedtime Lullabies, Fun Science"
          />
        </div>

        <!-- Description -->
        <div>
          <label for="pool-description" class="block text-xs font-bold mb-1.5" :style="{ color: 'var(--ink-soft, #64748b)' }">Description (Optional)</label>
          <textarea
            id="pool-description"
            v-model="form.description"
            rows="2"
            class="w-full rounded-xl px-3.5 py-2 text-xs outline-none border transition"
            :style="{
              backgroundColor: 'var(--paper, #f8fafc)',
              borderColor: 'var(--line, #cbd5e1)',
              color: 'var(--ink, #12233a)'
            }"
            placeholder="What kind of content belongs in this pool?"
          ></textarea>
        </div>

        <!-- Shared Pool Checkbox (only when creating or non-default) -->
        <div
          v-if="!isSharedPool"
          class="p-3 rounded-2xl border flex items-start space-x-3"
          :style="{
            backgroundColor: 'var(--paper, #f8fafc)',
            borderColor: 'var(--line, #e2e8f0)'
          }"
        >
          <input
            id="isShared"
            type="checkbox"
            v-model="form.is_shared"
            class="mt-0.5 w-4 h-4 rounded cursor-pointer"
            :style="{ accentColor: 'var(--teal, #1d8f76)' }"
          />
          <label for="isShared" class="text-xs cursor-pointer select-none">
            <span class="font-bold block" :style="{ color: 'var(--ink, #12233a)' }">Shared Household Pool</span>
            <span class="text-[11px]" :style="{ color: 'var(--ink-soft, #64748b)' }">Available to all profiles across the family household</span>
          </label>
        </div>

        <!-- Assigned Family Profiles -->
        <div>
          <span class="block text-xs font-bold mb-1.5" :style="{ color: 'var(--ink-soft, #64748b)' }">Assigned Viewers</span>
          <p class="text-[11px] mb-2" :style="{ color: 'var(--ink-soft, #64748b)' }">Profiles selected here will see this pool in their library</p>
          <div
            class="space-y-2 p-3 rounded-2xl border max-h-48 overflow-y-auto"
            :style="{
              backgroundColor: 'var(--paper, #f8fafc)',
              borderColor: 'var(--line, #e2e8f0)'
            }"
          >
            <label
              v-for="prof in profiles"
              :key="prof.id"
              :class="[
                'flex items-center space-x-3 p-2 rounded-xl border cursor-pointer transition select-none',
                form.assigned_profile_ids.includes(prof.id) ? 'font-bold shadow-xs' : 'hover:opacity-85'
              ]"
              :style="{
                backgroundColor: form.assigned_profile_ids.includes(prof.id) ? 'var(--accent-soft, rgba(29,143,118,0.12))' : 'var(--card, #ffffff)',
                borderColor: form.assigned_profile_ids.includes(prof.id) ? 'var(--teal, #1d8f76)' : 'var(--line, #e2e8f0)',
                color: 'var(--ink, #12233a)'
              }"
            >
              <input
                type="checkbox"
                :value="prof.id"
                v-model="form.assigned_profile_ids"
                class="w-4 h-4 rounded cursor-pointer"
                :style="{ accentColor: 'var(--teal, #1d8f76)' }"
              />
              <span class="text-xl">{{ prof.avatar || '👤' }}</span>
              <div class="min-w-0 flex-1">
                <span class="text-xs block">{{ prof.name }}</span>
                <span class="text-[10px] capitalize block opacity-75">{{ prof.type }} • {{ prof.age_band || 'Adult' }}</span>
              </div>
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
          @click="savePool"
          class="px-5 py-2 text-white text-xs font-bold rounded-xl shadow-lg transition flex items-center space-x-1.5 active:scale-95 disabled:opacity-50"
          :style="{
            backgroundColor: 'var(--accent-primary, #1d8f76)',
            boxShadow: '0 4px 14px var(--accent-glow, rgba(29,143,118,0.3))'
          }"
        >
          <Loader2 v-if="saving" class="w-3.5 h-3.5 animate-spin" />
          <span>{{ saving ? 'Saving...' : isEditing ? 'Update Pool' : 'Create Pool' }}</span>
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
  pool: {
    type: Object,
    default: null
  },
  profiles: {
    type: Array,
    default: () => []
  }
});

const emit = defineEmits(['close', 'saved']);

const isEditing = computed(() => Boolean(props.pool?.id));
const isSharedPool = computed(() => props.pool?.id === 'pool_shared');
const saving = ref(false);
const error = ref('');

const form = reactive({
  name: props.pool?.name || '',
  description: props.pool?.description || '',
  is_shared: Boolean(props.pool?.is_shared),
  assigned_profile_ids: (props.pool?.assigned_profiles || []).map(p => p.id)
});

const savePool = async () => {
  if (!form.name.trim()) {
    error.value = 'Pool name is required.';
    return;
  }

  saving.value = true;
  error.value = '';

  try {
    if (isEditing.value) {
      await api.updatePool(props.pool.id, {
        name: form.name.trim(),
        description: form.description.trim(),
        assigned_profile_ids: form.assigned_profile_ids
      });
    } else {
      await api.createPool({
        name: form.name.trim(),
        description: form.description.trim(),
        is_shared: form.is_shared,
        assigned_profile_ids: form.assigned_profile_ids
      });
    }
    emit('saved');
    emit('close');
  } catch (err) {
    error.value = err.message || 'Failed to save pool';
  } finally {
    saving.value = false;
  }
};
</script>
