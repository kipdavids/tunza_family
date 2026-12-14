<template>
  <div v-if="isOpen" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm" @click.self="close">
    <div
      class="rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl border transition-colors duration-300 space-y-5"
      :style="{
        backgroundColor: 'var(--card, #ffffff)',
        borderColor: 'var(--line, #e2e8f0)',
        color: 'var(--ink, #12233a)'
      }"
    >
      <!-- Top Icon & Header -->
      <div class="flex items-center space-x-3">
        <div
          class="w-12 h-12 rounded-2xl border flex items-center justify-center text-2xl shadow-sm"
          :style="{
            backgroundColor: 'var(--accent-soft, rgba(201,138,44,0.12))',
            borderColor: 'var(--amber, #c98a2c)',
            color: 'var(--amber, #c98a2c)'
          }"
        >
          ⏸️
        </div>
        <div>
          <h3 class="text-base sm:text-lg font-bold" :style="{ color: 'var(--ink, #12233a)' }">
            Manage Household Subscription
          </h3>
          <p class="text-xs" :style="{ color: 'var(--ink-soft, #64748b)' }">
            Pause for school term or cancel auto-renew
          </p>
        </div>
      </div>

      <!-- Assurance Banner -->
      <div
        class="rounded-2xl p-4 text-xs space-y-1.5 border"
        :style="{
          backgroundColor: 'var(--accent-soft, rgba(29,143,118,0.12))',
          borderColor: 'var(--teal, #1d8f76)',
          color: 'var(--ink, #12233a)'
        }"
      >
        <div class="flex items-center space-x-2 font-bold" :style="{ color: 'var(--teal, #1d8f76)' }">
          <span>🛡️</span>
          <span>Zero Data Loss Guarantee</span>
        </div>
        <p>
          Your curated pools, custom tags, and child watch history will <strong>never be deleted</strong>. If you cancel, your full premium access continues until <strong>{{ formattedEndDate }}</strong>.
        </p>
      </div>

      <!-- Alternative 1: School Holiday Pause -->
      <div
        class="p-4 rounded-2xl border space-y-2"
        :style="{
          backgroundColor: 'var(--paper, #f8fafc)',
          borderColor: 'var(--line, #e2e8f0)'
        }"
      >
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold" :style="{ color: 'var(--ink, #12233a)' }">Need a seasonal pause instead?</span>
          <span class="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-700 font-bold">Recommended</span>
        </div>
        <p class="text-[11px]" :style="{ color: 'var(--ink-soft, #64748b)' }">
          Many parents pause during school terms when screen time is zero, then resume during holidays without re-entering family profiles.
        </p>
        <button
          @click="handlePause"
          :disabled="submitting"
          class="w-full mt-1 py-2 px-3 rounded-xl border text-xs font-bold transition flex items-center justify-center space-x-1.5 hover:opacity-80 active:scale-95"
          :style="{
            backgroundColor: 'var(--card, #ffffff)',
            borderColor: 'var(--line, #cbd5e1)',
            color: 'var(--ink, #12233a)'
          }"
        >
          <span>⏸️</span>
          <span>Pause Subscription for 2 Months</span>
        </button>
      </div>

      <!-- Cancellation Survey -->
      <div class="space-y-3 pt-1">
        <label for="cancel-reason" class="block text-xs font-bold" :style="{ color: 'var(--ink-soft, #64748b)' }">
          If you still wish to cancel, what is your primary reason?
        </label>
        <select
          id="cancel-reason"
          v-model="selectedReason"
          class="w-full px-3.5 py-2.5 rounded-xl border text-xs outline-none transition"
          :style="{
            backgroundColor: 'var(--paper, #f8fafc)',
            borderColor: 'var(--line, #cbd5e1)',
            color: 'var(--ink, #12233a)'
          }"
        >
          <option value="School term started (screen time paused)">School term started (screen time paused)</option>
          <option value="Budget / too expensive">Budget / pricing considerations</option>
          <option value="Kids outgrew curated content">Kids outgrew curated content</option>
          <option value="Missing features / platform support">Missing features / platforms</option>
          <option value="Switching to a different setup">Switching to a different setup</option>
          <option value="Other">Other</option>
        </select>

        <textarea
          id="cancel-feedback"
          v-model="feedbackText"
          aria-label="Feedback"
          placeholder="Any suggestions or feedback for the Tunza team? (Optional)"
          rows="2"
          class="w-full px-3.5 py-2 rounded-xl border text-xs outline-none transition resize-none"
          :style="{
            backgroundColor: 'var(--paper, #f8fafc)',
            borderColor: 'var(--line, #cbd5e1)',
            color: 'var(--ink, #12233a)'
          }"
        ></textarea>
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
          Keep Subscription
        </button>
        <button
          @click="handleCancel"
          :disabled="submitting"
          class="px-4 py-2 rounded-xl text-xs font-bold text-white transition shadow flex items-center space-x-1 active:scale-95 bg-rose-600 hover:bg-rose-700"
        >
          <span v-if="submitting">Processing...</span>
          <span v-else>Confirm Cancellation</span>
        </button>
      </div>

    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';
import { useAuthStore } from '../stores/authStore';

const props = defineProps({
  isOpen: Boolean
});

const emit = defineEmits(['close', 'cancelled', 'paused']);

const authStore = useAuthStore();
const submitting = ref(false);
const selectedReason = ref('School term started (screen time paused)');
const feedbackText = ref('');

const formattedEndDate = computed(() => {
  if (!authStore.trialEndsAt) return 'end of current cycle';
  return new Date(authStore.trialEndsAt).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
});

function close() {
  emit('close');
}

async function handlePause() {
  submitting.value = true;
  try {
    const resumeDate = new Date();
    resumeDate.setMonth(resumeDate.getMonth() + 2);
    await authStore.pauseSubscription(2, resumeDate.toISOString());
    emit('paused');
    close();
    alert('Subscription successfully paused for 2 months. You will not be billed until school holidays!');
  } catch (err) {
    alert('Error pausing subscription: ' + err.message);
  } finally {
    submitting.value = false;
  }
}

async function handleCancel() {
  submitting.value = true;
  try {
    await authStore.cancelSubscription(selectedReason.value, feedbackText.value);
    emit('cancelled');
    close();
    alert('Subscription auto-renew cancelled. Your full access remains available through your cycle end date.');
  } catch (err) {
    alert('Error cancelling subscription: ' + err.message);
  } finally {
    submitting.value = false;
  }
}
</script>
