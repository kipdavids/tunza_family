<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-150">
    <div
      :class="[
        'w-full max-w-sm rounded-3xl p-6 sm:p-7 shadow-2xl text-center transform transition-all duration-200 border',
        hasError ? 'animate-shake' : ''
      ]"
      :style="{
        backgroundColor: 'var(--card, #ffffff)',
        borderColor: 'var(--line, #e2e8f0)',
        color: 'var(--ink, #12233a)'
      }"
    >
      <!-- Profile Header -->
      <div
        class="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-3 shadow-lg border"
        :style="{
          background: 'linear-gradient(135deg, var(--teal, #1d8f76) 0%, var(--accent-primary, #7c5cf5) 100%)',
          borderColor: 'var(--teal, #1d8f76)'
        }"
      >
        {{ profile?.avatar || '🔒' }}
      </div>
      <h3 class="text-xl font-bold mb-1" :style="{ color: 'var(--ink, #12233a)' }">
        {{ title || (profile ? `Enter PIN for ${profile.name}` : 'Parental Lock') }}
      </h3>
      <p class="text-xs mb-6" :style="{ color: 'var(--ink-soft, #64748b)' }">
        Adult PIN required to access curator mode or switch profiles
      </p>

      <!-- PIN Digits Display -->
      <div class="flex justify-center space-x-3 mb-6">
        <div
          v-for="i in Math.max(4, pin.length)"
          :key="i"
          :class="[
            'w-4 h-4 rounded-full border-2 transition-all duration-150',
            pin.length >= i ? 'scale-110 shadow-md' : 'opacity-40'
          ]"
          :style="{
            backgroundColor: pin.length >= i ? 'var(--accent-primary, #1d8f76)' : 'var(--paper, #f8fafc)',
            borderColor: pin.length >= i ? 'var(--teal, #1d8f76)' : 'var(--line, #cbd5e1)'
          }"
        ></div>
      </div>

      <!-- Error Message / missing-PIN warning -->
      <div
        v-if="pinMissing"
        role="alert"
        class="text-left mb-4 py-3 px-3.5 rounded-xl border bg-amber-500/10 text-amber-700 border-amber-500/40 space-y-1"
      >
        <div class="flex items-center space-x-1.5 text-sm font-bold">
          <span>⚠️</span><span>No Parent PIN is set</span>
        </div>
        <p class="text-[11px] leading-relaxed">
          This parent profile has no PIN yet, so it cannot be unlocked here.
          Sign in with your account, open <strong>Curator → Profiles</strong>, edit your parent profile and add a
          4–8 digit PIN.
        </p>
      </div>
      <div
        v-else-if="errorMessage"
        class="text-xs font-semibold mb-4 py-2 px-3 rounded-xl border bg-rose-500/10 text-rose-600 border-rose-500/30"
      >
        {{ errorMessage }}
      </div>

      <!-- Numeric Keypad -->
      <div class="grid grid-cols-3 gap-2.5 mb-6 max-w-[260px] mx-auto">
        <button
          v-for="n in [1,2,3,4,5,6,7,8,9]"
          :key="n"
          @click="addDigit(n)"
          class="h-13 rounded-2xl active:scale-95 text-xl font-bold border transition-all flex items-center justify-center shadow-xs hover:opacity-85"
          :style="{
            backgroundColor: 'var(--paper, #f8fafc)',
            borderColor: 'var(--line, #cbd5e1)',
            color: 'var(--ink, #12233a)'
          }"
        >
          {{ n }}
        </button>
        <button
          @click="clearPin"
          class="h-13 rounded-2xl text-[11px] font-bold border transition-all flex items-center justify-center hover:opacity-80"
          :style="{
            backgroundColor: 'var(--paper, #f8fafc)',
            borderColor: 'var(--line, #cbd5e1)',
            color: 'var(--ink-soft, #64748b)'
          }"
        >
          CLEAR
        </button>
        <button
          @click="addDigit(0)"
          class="h-13 rounded-2xl active:scale-95 text-xl font-bold border transition-all flex items-center justify-center shadow-xs hover:opacity-85"
          :style="{
            backgroundColor: 'var(--paper, #f8fafc)',
            borderColor: 'var(--line, #cbd5e1)',
            color: 'var(--ink, #12233a)'
          }"
        >
          0
        </button>
        <button
          @click="removeDigit"
          class="h-13 rounded-2xl text-base font-bold border transition-all flex items-center justify-center hover:opacity-80"
          :style="{
            backgroundColor: 'var(--paper, #f8fafc)',
            borderColor: 'var(--line, #cbd5e1)',
            color: 'var(--ink-soft, #64748b)'
          }"
        >
          ⌫
        </button>
      </div>

      <!-- Action buttons -->
      <div class="flex space-x-3">
        <button
          @click="$emit('cancel')"
          class="flex-1 py-2.5 px-4 rounded-xl text-xs font-bold border transition hover:opacity-80"
          :style="{
            backgroundColor: 'var(--paper, #f8fafc)',
            borderColor: 'var(--line, #cbd5e1)',
            color: 'var(--ink-soft, #64748b)'
          }"
        >
          Cancel
        </button>
        <button
          @click="submitPin"
          :disabled="pin.length < 4 || loading"
          class="flex-1 py-2.5 px-4 rounded-xl text-xs font-bold text-white transition flex items-center justify-center space-x-1 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed active:scale-95"
          :style="{
            backgroundColor: 'var(--accent-primary, #1d8f76)',
            boxShadow: '0 8px 20px var(--accent-glow, rgba(29,143,118,0.3))'
          }"
        >
          <span v-if="loading">Verifying...</span>
          <span v-else>Unlock</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import { showToast } from '../services/mwg';

const props = defineProps({
  profile: {
    type: Object,
    default: null
  },
  title: {
    type: String,
    default: ''
  },
  loading: {
    type: Boolean,
    default: false
  },
  errorMessage: {
    type: String,
    default: ''
  }
});

const emit = defineEmits(['submit', 'cancel', 'success']);

const pin = ref('');
const hasError = ref(false);
let autoSubmitTimer = null;
const pinMissing = computed(() => /pin is not set|no parent pin/i.test(props.errorMessage || ''));

watch(() => props.errorMessage, (newVal) => {
  if (!newVal) return;
  if (pinMissing.value) {
    // Make it impossible to miss: a popup plus the inline warning.
    showToast({
      title: 'No Parent PIN set',
      body: 'Add a 4–8 digit PIN to your parent profile in Curator → Profiles.',
      tone: 'error'
    });
    return;
  }
  hasError.value = true;
  setTimeout(() => {
    hasError.value = false;
    pin.value = '';
  }, 600);
});

const addDigit = (digit) => {
  if (props.loading) return;
  if (pin.value.length < 8) {
    pin.value += digit.toString();
    // Most PINs are 4 digits: submit shortly after the 4th unless a 5th
    // arrives, so 4-8 digit PINs both work without an extra tap.
    if (pin.value.length === 4) {
      clearAutoSubmit();
      autoSubmitTimer = setTimeout(() => { if (pin.value.length === 4) submitPin(); }, 700);
    } else {
      clearAutoSubmit();
    }
  }
};

const clearAutoSubmit = () => {
  if (autoSubmitTimer) { clearTimeout(autoSubmitTimer); autoSubmitTimer = null; }
};

const removeDigit = () => {
  if (props.loading) return;
  clearAutoSubmit();
  if (pin.value.length > 0) {
    pin.value = pin.value.slice(0, -1);
  }
};

const clearPin = () => {
  if (props.loading) return;
  clearAutoSubmit();
  pin.value = '';
};

const submitPin = () => {
  clearAutoSubmit();
  if (pin.value.length >= 4 && pin.value.length <= 8 && !props.loading) {
    emit('submit', pin.value);
  }
};

const handleKeyDown = (e) => {
  if (props.loading) return;
  if (e.key >= '0' && e.key <= '9') {
    addDigit(Number.parseInt(e.key, 10));
  } else if (e.key === 'Backspace') {
    removeDigit();
  } else if (e.key === 'Escape') {
    emit('cancel');
  } else if (e.key === 'Enter' && pin.value.length >= 4) {
    submitPin();
  }
};

onMounted(() => {
  window.addEventListener('keydown', handleKeyDown);
});

onUnmounted(() => {
  clearAutoSubmit();
  window.removeEventListener('keydown', handleKeyDown);
});
</script>
