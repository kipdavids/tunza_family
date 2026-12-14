<template>
  <main class="min-h-screen grid place-items-center p-4" :style="{ backgroundColor: 'var(--paper, #f6f3eb)', color: 'var(--ink, #12233a)' }">
    <section class="w-full max-w-md rounded-3xl border p-6 sm:p-8 shadow-xl" :style="{ backgroundColor: 'var(--card, #fff)', borderColor: 'var(--line, #e2e8f0)' }">
      <div class="text-center mb-6">
        <div class="w-12 h-12 rounded-2xl mx-auto mb-3 grid place-items-center text-2xl font-black text-white" :style="{ backgroundColor: 'var(--teal, #1d8f76)' }">T</div>
        <h1 class="text-2xl font-extrabold">Choose a new password</h1>
        <p class="mt-2 text-sm" :style="{ color: 'var(--ink-soft, #64748b)' }">Use at least 8 characters.</p>
      </div>

      <form v-if="!complete" class="space-y-4" @submit.prevent="submit">
        <label class="block text-xs font-bold">
          New password
          <input v-model="password" :type="showPassword ? 'text' : 'password'" minlength="8" autocomplete="new-password" required class="mt-1 w-full rounded-xl border px-3 py-2.5 text-sm" :style="inputStyle" />
        </label>
        <label class="block text-xs font-bold">
          Confirm password
          <input v-model="confirmPassword" :type="showPassword ? 'text' : 'password'" minlength="8" autocomplete="new-password" required class="mt-1 w-full rounded-xl border px-3 py-2.5 text-sm" :style="inputStyle" />
        </label>
        <label class="flex items-center gap-2 text-xs cursor-pointer" :style="{ color: 'var(--ink-soft, #64748b)' }">
          <input v-model="showPassword" type="checkbox" class="rounded" />
          Show passwords
        </label>
        <p v-if="error" role="alert" class="rounded-xl border border-rose-300 bg-rose-50 p-3 text-sm text-rose-700">{{ error }}</p>
        <button :disabled="loading || !token" type="submit" class="w-full rounded-2xl py-3 text-sm font-bold text-white disabled:opacity-50" :style="{ backgroundColor: 'var(--teal, #1d8f76)' }">
          {{ loading ? 'Saving…' : 'Save password' }}
        </button>
      </form>

      <div v-else class="space-y-4 text-center">
        <p class="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-800">Password updated. Sign in with your new password.</p>
        <router-link to="/auth?mode=login" class="block w-full rounded-2xl py-3 text-sm font-bold text-white" :style="{ backgroundColor: 'var(--teal, #1d8f76)' }">Go to sign in</router-link>
      </div>
    </section>
  </main>
</template>

<script setup>
import { computed, ref } from 'vue';
import { useRoute } from 'vue-router';
import { api } from '../services/api';

const route = useRoute();
const token = computed(() => String(route.query.token || ''));
const password = ref('');
const confirmPassword = ref('');
const showPassword = ref(false);
const loading = ref(false);
const complete = ref(false);
const error = ref('');
const inputStyle = { backgroundColor: 'var(--paper, #f6f3eb)', borderColor: 'var(--line, #cbd5e1)', color: 'var(--ink, #12233a)' };

async function submit() {
  error.value = '';
  if (password.value.length < 8) {
    error.value = 'Choose a password with at least 8 characters.';
    return;
  }
  if (password.value !== confirmPassword.value) {
    error.value = 'The passwords do not match.';
    return;
  }
  loading.value = true;
  try {
    await api.completePasswordReset(token.value, password.value);
    complete.value = true;
    password.value = '';
    confirmPassword.value = '';
  } catch (err) {
    error.value = err.message || 'This reset link is invalid or expired.';
  } finally {
    loading.value = false;
  }
}
</script>
