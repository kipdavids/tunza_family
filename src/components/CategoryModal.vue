<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
    <div
      class="rounded-3xl w-full max-w-md overflow-hidden shadow-2xl flex flex-col max-h-[90vh] border transition-colors"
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
            class="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-lg border shadow-sm"
            :style="{
              backgroundColor: 'var(--accent-soft, rgba(29,143,118,0.12))',
              borderColor: 'var(--teal, #1d8f76)',
              color: 'var(--teal, #1d8f76)'
            }"
          >
            {{ form.icon || '🏷️' }}
          </div>
          <div>
            <h3 class="text-base font-bold" :style="{ color: 'var(--ink, #12233a)' }">
              {{ isEditing ? 'Edit Category' : 'Create New Category' }}
            </h3>
            <p class="text-xs" :style="{ color: 'var(--ink-soft, #64748b)' }">
              {{ isEditing ? 'Update category metadata & target age' : 'Organize videos with custom curriculum tags' }}
            </p>
          </div>
        </div>
        <button
          @click="$emit('close')"
          class="p-2 rounded-xl transition hover:opacity-70"
          :style="{ color: 'var(--ink-soft, #64748b)' }"
        >
          <X class="w-5 h-5" />
        </button>
      </div>

      <!-- Form Body -->
      <div class="p-6 overflow-y-auto space-y-4">
        <!-- Icon / Emoji Selector -->
        <div>
          <label for="category-icon" class="block text-xs font-semibold mb-1.5" :style="{ color: 'var(--ink, #0f172a)' }">
            Category Icon
          </label>
          <div class="flex items-center space-x-2">
            <input
              id="category-icon"
              v-model="form.icon"
              type="text"
              maxlength="4"
              class="w-16 text-center text-xl rounded-xl px-2 py-2 border outline-none font-sans transition"
              :style="{
                backgroundColor: 'var(--paper, #f8fafc)',
                borderColor: 'var(--line, #cbd5e1)',
                color: 'var(--ink, #0f172a)'
              }"
            />
            <div class="flex-1 flex flex-wrap gap-1.5">
              <button
                v-for="emoji in popularEmojis"
                :key="emoji"
                type="button"
                @click="form.icon = emoji"
                :class="[
                  'w-8 h-8 rounded-lg text-sm flex items-center justify-center transition border',
                  form.icon === emoji ? 'border-[#25a386] scale-110 shadow-sm' : 'border-transparent hover:scale-105'
                ]"
                :style="{
                  backgroundColor: form.icon === emoji ? 'var(--accent-soft, rgba(124,92,245,0.2))' : 'var(--paper, #f8fafc)'
                }"
              >
                {{ emoji }}
              </button>
            </div>
          </div>
        </div>

        <!-- Name -->
        <div>
          <label for="category-name" class="block text-xs font-semibold mb-1.5" :style="{ color: 'var(--ink, #0f172a)' }">
            Category Name *
          </label>
          <input
            id="category-name"
            v-model="form.name"
            type="text"
            required
            class="w-full rounded-xl px-3.5 py-2.5 text-xs border outline-none transition"
            :style="{
              backgroundColor: 'var(--paper, #f8fafc)',
              borderColor: 'var(--line, #cbd5e1)',
              color: 'var(--ink, #0f172a)'
            }"
            placeholder="e.g. Swahili Tales, CBC Grade 4, Space Physics"
          />
        </div>



        <!-- Description -->
        <div>
          <label for="category-description" class="block text-xs font-bold mb-1.5" :style="{ color: 'var(--ink-soft, #64748b)' }">
            Description (Optional)
          </label>
          <textarea
            id="category-description"
            v-model="form.description"
            rows="2"
            class="w-full rounded-xl px-3.5 py-2 text-xs border outline-none transition"
            :style="{
              backgroundColor: 'var(--paper, #f8fafc)',
              borderColor: 'var(--line, #cbd5e1)',
              color: 'var(--ink, #0f172a)'
            }"
            placeholder="Curator notes about the learning goal or video standards..."
          ></textarea>
        </div>

        <!-- Error Alert -->
        <div v-if="error" class="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-500 text-xs font-medium">
          {{ error }}
        </div>
      </div>

      <!-- Footer Actions -->
      <div
        class="px-6 py-4 border-t flex items-center justify-between"
        :style="{
          backgroundColor: 'var(--paper, #f8fafc)',
          borderColor: 'var(--line, #e2e8f0)'
        }"
      >
        <div>
          <button
            v-if="isEditing"
            type="button"
            @click="handleDelete"
            :disabled="deleting"
            class="px-3.5 py-2 text-xs font-bold text-rose-600 hover:text-rose-700 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 rounded-xl transition flex items-center space-x-1.5"
          >
            <Trash2 class="w-3.5 h-3.5" />
            <span>{{ deleting ? 'Deleting...' : 'Delete' }}</span>
          </button>
        </div>

        <div class="flex items-center space-x-2">
          <button
            type="button"
            @click="$emit('close')"
            class="px-4 py-2 text-xs font-semibold rounded-xl transition hover:opacity-80"
            :style="{
              backgroundColor: 'var(--card, #ffffff)',
              color: 'var(--ink-soft, #64748b)',
              border: '1px solid var(--line, #e2e8f0)'
            }"
          >
            Cancel
          </button>
          <button
            type="button"
            @click="saveCategory"
            :disabled="submitting || !form.name.trim()"
            class="px-5 py-2 text-xs font-bold text-white rounded-xl shadow-lg transition active:scale-95 disabled:opacity-50"
            :style="{
              backgroundColor: 'var(--accent-primary, #7c5cf5)',
              boxShadow: '0 4px 14px var(--accent-glow, rgba(124,92,245,0.3))'
            }"
          >
            <span v-if="submitting">Saving...</span>
            <span v-else>{{ isEditing ? 'Update Category' : 'Create Category' }}</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';
import { X, Trash2 } from 'lucide-vue-next';
import { api } from '../services/api';

const props = defineProps({
  category: {
    type: Object,
    default: null
  }
});

const emit = defineEmits(['close', 'saved']);

const isEditing = computed(() => !!props.category?.id);

const popularEmojis = ['🔬', '🎨', '🦁', '💻', '🌍', '🌙', '🎵', '🤝', '🔤', '📐', '🌈', '🚀', '⚽', '🍳', '🧩', '🌱'];

const form = ref({
  name: props.category?.name || '',
  icon: props.category?.icon || '🏷️',
  description: props.category?.description || '',
  age_band: 'all'
});

const submitting = ref(false);
const deleting = ref(false);
const error = ref(null);

async function saveCategory() {
  if (!form.value.name.trim()) {
    error.value = 'Please provide a category name.';
    return;
  }

  submitting.value = true;
  error.value = null;

  try {
    if (isEditing.value) {
      await api.updateCategory(props.category.id, form.value);
    } else {
      await api.createCategory(form.value);
    }
    emit('saved');
    emit('close');
  } catch (err) {
    error.value = err.message || 'Failed to save category.';
  } finally {
    submitting.value = false;
  }
}

async function handleDelete() {
  if (!confirm(`Are you sure you want to delete category "${props.category.name}"?`)) return;

  deleting.value = true;
  error.value = null;

  try {
    await api.deleteCategory(props.category.id);
    emit('saved');
    emit('close');
  } catch (err) {
    error.value = err.message || 'Failed to delete category.';
  } finally {
    deleting.value = false;
  }
}
</script>
