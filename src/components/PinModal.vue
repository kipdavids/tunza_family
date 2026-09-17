<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-150">
    <div
      :class="[
        'w-full max-w-sm bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl text-center transform transition-transform duration-200',
        hasError ? 'animate-shake' : ''
      ]"
    >
      <!-- Profile Header -->
      <div class="w-16 h-16 rounded-2xl bg-gradient-to-tr from-indigo-600 to-purple-600 flex items-center justify-center text-3xl mx-auto mb-3 shadow-lg shadow-indigo-500/20">
        {{ profile?.avatar || '🔒' }}
      </div>
      <h3 class="text-xl font-bold text-white mb-1">
        {{ title || (profile ? `Enter PIN for ${profile.name}` : 'Parental Lock') }}
      </h3>
      <p class="text-xs text-slate-400 mb-6">Adult PIN required to access curator mode or switch profiles</p>

      <!-- PIN Digits Display -->
      <div class="flex justify-center space-x-3 mb-6">
        <div
          v-for="i in 4"
          :key="i"
          :class="[
            'w-4 h-4 rounded-full border-2 transition-all duration-150',
            pin.length >= i
              ? 'bg-indigo-500 border-indigo-400 scale-110 shadow-md shadow-indigo-500/40'
              : 'border-slate-600 bg-slate-800/50'
          ]"
        ></div>
      </div>

      <!-- Error Message -->
      <div v-if="errorMessage" class="text-xs text-rose-400 font-medium mb-4 bg-rose-950/40 py-1.5 px-3 rounded-lg border border-rose-900/50">
        {{ errorMessage }}
      </div>

      <!-- Numeric Keypad -->
      <div class="grid grid-cols-3 gap-3 mb-5 max-w-[260px] mx-auto">
        <button
          v-for="n in [1,2,3,4,5,6,7,8,9]"
          :key="n"
          @click="addDigit(n)"
          class="h-14 rounded-2xl bg-slate-800/80 hover:bg-slate-700/80 active:scale-95 text-xl font-bold text-white border border-slate-700/50 transition-all flex items-center justify-center shadow"
        >
          {{ n }}
        </button>
        <button
          @click="clearPin"
          class="h-14 rounded-2xl bg-slate-800/40 hover:bg-slate-800 text-xs font-semibold text-slate-400 border border-slate-800 transition-all flex items-center justify-center"
        >
          CLEAR
        </button>
        <button
          @click="addDigit(0)"
          class="h-14 rounded-2xl bg-slate-800/80 hover:bg-slate-700/80 active:scale-95 text-xl font-bold text-white border border-slate-700/50 transition-all flex items-center justify-center shadow"
        >
          0
        </button>
        <button
          @click="removeDigit"
          class="h-14 rounded-2xl bg-slate-800/40 hover:bg-slate-800 text-sm font-semibold text-slate-400 border border-slate-800 transition-all flex items-center justify-center"
        >
          ⌫
        </button>
      </div>

      <!-- Action buttons -->
      <div class="flex space-x-3">
        <button
          @click="$emit('cancel')"
          class="flex-1 py-3 px-4 rounded-xl text-sm font-medium text-slate-400 hover:text-white bg-slate-800/50 hover:bg-slate-800 border border-slate-700/50 transition"
        >
          Cancel
        </button>
        <button
          @click="submitPin"
          :disabled="pin.length < 4 || loading"
          :class="[
            'flex-1 py-3 px-4 rounded-xl text-sm font-semibold transition flex items-center justify-center space-x-1',
            pin.length === 4 && !loading
              ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/30 active:scale-98'
              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
          ]"
        >
          <span v-if="loading">Verifying...</span>
          <span v-else>Unlock</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue';

const props = defineProps({
  profile: {
    type: Object,
    default: null
  },
  title: {
    type: String,
    default: ''
  }
});

const emit = defineEmits(['success', 'cancel']);

const pin = ref('');
const errorMessage = ref('');
const hasError = ref(false);
const loading = ref(false);

const addDigit = (digit) => {
  if (pin.value.length < 4) {
    pin.value += String(digit);
    errorMessage.value = '';
    if (pin.value.length === 4) {
      submitPin();
    }
  }
};

const removeDigit = () => {
  if (pin.value.length > 0) {
    pin.value = pin.value.slice(0, -1);
    errorMessage.value = '';
  }
};

const clearPin = () => {
  pin.value = '';
  errorMessage.value = '';
};

const submitPin = () => {
  if (pin.value.length < 4) return;
  loading.value = true;

  emit('submit', {
    pin: pin.value,
    onSuccess: () => {
      loading.value = false;
      emit('success');
    },
    onError: (msg) => {
      loading.value = false;
      errorMessage.value = msg || 'Incorrect PIN. Default is 1234.';
      hasError.value = true;
      pin.value = '';
      setTimeout(() => {
        hasError.value = false;
      }, 500);
    }
  });
};

const handleKeyDown = (e) => {
  if (e.key >= '0' && e.key <= '9') {
    addDigit(e.key);
  } else if (e.key === 'Backspace') {
    removeDigit();
  } else if (e.key === 'Escape') {
    emit('cancel');
  }
};

onMounted(() => {
  window.addEventListener('keydown', handleKeyDown);
});

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeyDown);
});
</script>

<style scoped>
@keyframes shake {
  0%, 100% { transform: translateX(0); }
  20%, 60% { transform: translateX(-8px); }
  40%, 80% { transform: translateX(8px); }
}
.animate-shake {
  animation: shake 0.4s cubic-bezier(.36,.07,.19,.97) both;
}
</style>
