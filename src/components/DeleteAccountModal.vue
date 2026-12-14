<template>
  <div v-if="isOpen" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm" @click.self="close">
    <div
      class="rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border transition-colors duration-300 space-y-5"
      :style="{
        backgroundColor: 'var(--card, #ffffff)',
        borderColor: 'var(--line, #e2e8f0)',
        color: 'var(--ink, #12233a)'
      }"
    >
      <!-- Top Warning Icon & Title -->
      <div class="flex items-center space-x-3">
        <div class="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-2xl text-rose-500">
          ⚠️
        </div>
        <div>
          <h3 class="text-base sm:text-lg font-bold" :style="{ color: 'var(--ink, #12233a)' }">Permanently Delete Account</h3>
          <p class="text-xs text-rose-500 font-semibold">Kenya Data Protection Act Compliance</p>
        </div>
      </div>

      <div class="bg-rose-500/10 border border-rose-500/30 rounded-2xl p-4 text-xs space-y-2 text-rose-600">
        <p class="font-bold">This action cannot be undone.</p>
        <ul class="list-disc list-inside space-y-1" :style="{ color: 'var(--ink-soft, #64748b)' }">
          <li>All family and child profiles will be purged.</li>
          <li>All curated pools, video bookmarks, and age tags will be erased.</li>
          <li>All active browser extension tokens will be revoked immediately.</li>
        </ul>
      </div>

      <!-- Confirmation Inputs -->
      <div class="space-y-3">
        <div>
          <label for="delete-confirmation" class="block text-xs font-bold mb-1" :style="{ color: 'var(--ink-soft, #64748b)' }">
            Type <span class="font-mono text-rose-600 font-bold">DELETE</span> to confirm:
          </label>
          <input
            id="delete-confirmation"
            v-model="confirmationText"
            type="text"
            placeholder="DELETE"
            class="w-full px-3.5 py-2.5 rounded-xl border text-xs font-mono outline-none transition uppercase"
            :style="{
              backgroundColor: 'var(--paper, #f8fafc)',
              borderColor: 'var(--line, #cbd5e1)',
              color: 'var(--ink, #12233a)'
            }"
          />
        </div>

        <div>
          <label for="delete-parent-pin" class="block text-xs font-bold mb-1" :style="{ color: 'var(--ink-soft, #64748b)' }">
            Enter 4-digit Parent PIN:
          </label>
          <input
            id="delete-parent-pin"
            v-model="parentPin"
            type="password"
            maxlength="4"
            placeholder="••••"
            class="w-full px-3.5 py-2.5 rounded-xl border text-center tracking-widest text-sm outline-none transition font-mono"
            :style="{
              backgroundColor: 'var(--paper, #f8fafc)',
              borderColor: 'var(--line, #cbd5e1)',
              color: 'var(--ink, #12233a)'
            }"
          />
        </div>
      </div>

      <!-- Action Buttons -->
      <div class="flex items-center justify-end space-x-3 pt-3 border-t" :style="{ borderColor: 'var(--line, #e2e8f0)' }">
        <button
          @click="close"
          class="px-4 py-2 rounded-xl text-xs font-bold border transition hover:opacity-80"
          :style="{
            backgroundColor: 'var(--paper, #f8fafc)',
            borderColor: 'var(--line, #cbd5e1)',
            color: 'var(--ink-soft, #64748b)'
          }"
        >
          Cancel
        </button>
        <button
          @click="handlePurge"
          :disabled="confirmationText !== 'DELETE' || submitting"
          class="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 disabled:opacity-40 disabled:cursor-not-allowed text-white transition shadow active:scale-95 flex items-center space-x-1"
        >
          <span v-if="submitting">Purging Data...</span>
          <span v-else>Purge Everything</span>
        </button>
      </div>

    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { api } from '../services/api';
import { useAuthStore } from '../stores/authStore';

const props = defineProps({
  isOpen: Boolean
});

const emit = defineEmits(['close']);
const router = useRouter();
const authStore = useAuthStore();

const confirmationText = ref('');
const parentPin = ref('');
const submitting = ref(false);

function close() {
  emit('close');
  confirmationText.value = '';
  parentPin.value = '';
}

async function handlePurge() {
  if (confirmationText.value !== 'DELETE') return;

  submitting.value = true;
  try {
    await api.deleteAccount(parentPin.value, confirmationText.value);
    authStore.logout();
    router.push('/');
    alert('Account and all associated family data have been completely purged from Tunza servers.');
  } catch (err) {
    alert('Purge failed: ' + err.message);
  } finally {
    submitting.value = false;
  }
}
</script>
