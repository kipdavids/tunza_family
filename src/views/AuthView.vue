<template>
  <div class="min-h-screen flex flex-col justify-between p-4 sm:p-6 transition-colors duration-300 select-none" :style="{ backgroundColor: 'var(--paper, #f6f3eb)', color: 'var(--ink, #12233a)' }">
    <!-- Top Bar -->
    <header class="w-full max-w-5xl mx-auto flex items-center justify-between py-2 z-10">
      <router-link to="/" class="inline-flex items-center space-x-2 text-xs font-bold px-3.5 py-1.5 rounded-full border transition hover:opacity-80" :style="{ backgroundColor: 'var(--card, #ffffff)', borderColor: 'var(--line, #e2e8f0)', color: 'var(--ink, #12233a)' }">
        <span>←</span>
        <span>Tunza Home</span>
      </router-link>

      <div class="flex items-center space-x-2">
        <span class="text-xs font-bold" :style="{ color: 'var(--ink-soft, #64748b)' }">
          {{ mode === 'register' ? 'Already have an account?' : "Don't have an account?" }}
        </span>
        <button
          @click="mode = mode === 'register' ? 'login' : 'register'"
          class="text-xs font-bold px-3 py-1.5 rounded-full border transition hover:opacity-80"
          :style="{ backgroundColor: 'var(--accent-soft, rgba(29,143,118,0.12))', borderColor: 'var(--teal, #1d8f76)', color: 'var(--teal, #1d8f76)' }"
        >
          {{ mode === 'register' ? 'Sign In' : 'Create Account' }}
        </button>
      </div>
    </header>

    <!-- Center Card Container (Maximized, No Scroll) -->
    <main class="w-full max-w-md mx-auto my-auto py-2 z-10">
      <div
        class="rounded-3xl p-6 sm:p-8 shadow-2xl border transition-all"
        :style="{
          backgroundColor: 'var(--card, #ffffff)',
          borderColor: 'var(--line, #e2e8f0)'
        }"
      >
        <!-- Header Branding & Mode Toggle -->
        <div class="text-center mb-6">
          <div class="w-12 h-12 rounded-2xl mx-auto mb-3 flex items-center justify-center text-2xl font-black text-white shadow-md" :style="{ backgroundColor: 'var(--teal, #1d8f76)' }">
            T
          </div>
          <h1 class="text-2xl font-extrabold tracking-tight mb-1" :style="{ color: 'var(--ink, #12233a)' }">
            {{ mode === 'register' ? 'Start Your Family Sanctuary' : 'Welcome Back' }}
          </h1>
          <p class="text-xs" :style="{ color: 'var(--ink-soft, #64748b)' }">
            {{ mode === 'register' ? 'Pure, calm, parent-approved screen time in under 60 seconds.' : 'Sign in to access your curator tools and family profiles.' }}
          </p>
        </div>

        <!-- Mode Tab Pill Switcher -->
        <div class="flex p-1 rounded-2xl mb-5 border" :style="{ backgroundColor: 'var(--paper, #f6f3eb)', borderColor: 'var(--line, #e2e8f0)' }">
          <button
            type="button"
            @click="mode = 'register'"
            class="flex-1 py-1.5 rounded-xl text-xs font-bold transition-all text-center"
            :class="mode === 'register' ? 'shadow-sm' : 'opacity-60 hover:opacity-100'"
            :style="mode === 'register' ? { backgroundColor: 'var(--card, #ffffff)', color: 'var(--ink, #12233a)' } : { color: 'var(--ink-soft, #64748b)' }"
          >
            Create Account
          </button>
          <button
            type="button"
            @click="mode = 'login'"
            class="flex-1 py-1.5 rounded-xl text-xs font-bold transition-all text-center"
            :class="mode === 'login' ? 'shadow-sm' : 'opacity-60 hover:opacity-100'"
            :style="mode === 'login' ? { backgroundColor: 'var(--card, #ffffff)', color: 'var(--ink, #12233a)' } : { color: 'var(--ink-soft, #64748b)' }"
          >
            Sign In
          </button>
        </div>

        <!-- 1-Click Google Authentication Button -->
        <button
          type="button"
          @click="handleGoogleAuth"
          :disabled="isGoogleLoading"
          class="w-full py-2.5 px-4 rounded-2xl border text-xs font-bold transition flex items-center justify-center space-x-2.5 shadow-sm hover:opacity-90 active:scale-98 disabled:opacity-50 mb-4"
          :style="{
            backgroundColor: 'var(--paper, #f6f3eb)',
            borderColor: 'var(--line, #e2e8f0)',
            color: 'var(--ink, #12233a)'
          }"
        >
          <svg width="18" height="18" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.66v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.15z"/>
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.94H1.26v3.15C3.25 21.36 7.33 24 12 24z"/>
            <path fill="#FBBC05" d="M5.28 14.26c-.25-.72-.38-1.49-.38-2.26s.13-1.54.38-2.26V6.59H1.26C.46 8.18 0 9.97 0 12s.46 3.82 1.26 5.41l4.02-3.15z"/>
            <path fill="#EA4335" d="M12 4.77c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.25 2.64 1.26 6.59l4.02 3.15c.95-2.84 3.6-4.97 6.72-4.97z"/>
          </svg>
          <span v-if="isGoogleLoading">Connecting Google...</span>
          <span v-else>Continue with Google</span>
        </button>

        <div class="relative flex py-2 items-center mb-4">
          <div class="flex-grow border-t" :style="{ borderColor: 'var(--line, #e2e8f0)' }"></div>
          <span class="flex-shrink mx-3 text-[11px] uppercase tracking-wider font-semibold" :style="{ color: 'var(--ink-soft, #64748b)' }">or with password</span>
          <div class="flex-grow border-t" :style="{ borderColor: 'var(--line, #e2e8f0)' }"></div>
        </div>

        <!-- FORM: REGISTER -->
        <form v-if="mode === 'register'" @submit.prevent="handleRegister" class="space-y-3">
          <div>
            <label class="block text-[11px] font-bold uppercase tracking-wider mb-1" :style="{ color: 'var(--ink-soft, #64748b)' }">Your Name</label>
            <input
              v-model="regForm.name"
              type="text"
              placeholder="e.g. Mama Liam, David"
              required
              class="w-full rounded-xl py-2 px-3 text-xs border outline-none transition"
              :style="{
                backgroundColor: 'var(--paper, #f6f3eb)',
                borderColor: 'var(--line, #cbd5e1)',
                color: 'var(--ink, #12233a)'
              }"
            />
          </div>

          <div>
            <label class="block text-[11px] font-bold uppercase tracking-wider mb-1" :style="{ color: 'var(--ink-soft, #64748b)' }">Phone Number (M-Pesa)</label>
            <input
              v-model="regForm.phone"
              type="tel"
              placeholder="0712 345 678"
              required
              class="w-full rounded-xl py-2 px-3 text-xs border outline-none transition"
              :style="{
                backgroundColor: 'var(--paper, #f6f3eb)',
                borderColor: 'var(--line, #cbd5e1)',
                color: 'var(--ink, #12233a)'
              }"
            />
          </div>

          <div>
            <label class="block text-[11px] font-bold uppercase tracking-wider mb-1" :style="{ color: 'var(--ink-soft, #64748b)' }">Email <span class="font-normal lowercase">(optional)</span></label>
            <input
              v-model="regForm.email"
              type="email"
              placeholder="parent@domain.com"
              class="w-full rounded-xl py-2 px-3 text-xs border outline-none transition"
              :style="{
                backgroundColor: 'var(--paper, #f6f3eb)',
                borderColor: 'var(--line, #cbd5e1)',
                color: 'var(--ink, #12233a)'
              }"
            />
          </div>

          <div>
            <label class="block text-[11px] font-bold uppercase tracking-wider mb-1" :style="{ color: 'var(--ink-soft, #64748b)' }">Password</label>
            <input
              v-model="regForm.password"
              type="password"
              placeholder="At least 6 characters"
              minlength="6"
              required
              class="w-full rounded-xl py-2 px-3 text-xs border outline-none transition"
              :style="{
                backgroundColor: 'var(--paper, #f6f3eb)',
                borderColor: 'var(--line, #cbd5e1)',
                color: 'var(--ink, #12233a)'
              }"
            />
          </div>

          <div v-if="authError" class="p-2.5 rounded-xl border bg-rose-500/10 border-rose-500/30 text-rose-600 text-xs font-semibold">
            {{ authError }}
          </div>

          <button
            type="submit"
            :disabled="isLoading"
            class="w-full py-2.5 rounded-2xl text-xs font-bold text-white shadow-lg transition flex items-center justify-center space-x-2 active:scale-98 disabled:opacity-50 mt-4"
            :style="{
              backgroundColor: 'var(--teal, #1d8f76)',
              boxShadow: '0 8px 20px var(--accent-soft, rgba(29,143,118,0.25))'
            }"
          >
            <Loader2 v-if="isLoading" class="w-4 h-4 animate-spin" />
            <span v-else>Create Family Account</span>
          </button>
        </form>

        <!-- FORM: SIGN IN -->
        <form v-else @submit.prevent="handleLogin" class="space-y-3">
          <div>
            <label class="block text-[11px] font-bold uppercase tracking-wider mb-1" :style="{ color: 'var(--ink-soft, #64748b)' }">Phone or Email</label>
            <input
              v-model="loginForm.identifier"
              type="text"
              placeholder="0712 345 678 or parent@gmail.com"
              required
              class="w-full rounded-xl py-2.5 px-3 text-xs border outline-none transition"
              :style="{
                backgroundColor: 'var(--paper, #f6f3eb)',
                borderColor: 'var(--line, #cbd5e1)',
                color: 'var(--ink, #12233a)'
              }"
            />
          </div>

          <div>
            <label class="block text-[11px] font-bold uppercase tracking-wider mb-1" :style="{ color: 'var(--ink-soft, #64748b)' }">Password</label>
            <input
              v-model="loginForm.password"
              type="password"
              placeholder="Your password"
              required
              class="w-full rounded-xl py-2.5 px-3 text-xs border outline-none transition"
              :style="{
                backgroundColor: 'var(--paper, #f6f3eb)',
                borderColor: 'var(--line, #cbd5e1)',
                color: 'var(--ink, #12233a)'
              }"
            />
          </div>

          <div v-if="authError" class="p-2.5 rounded-xl border bg-rose-500/10 border-rose-500/30 text-rose-600 text-xs font-semibold">
            {{ authError }}
          </div>

          <button
            type="submit"
            :disabled="isLoading"
            class="w-full py-2.5 rounded-2xl text-xs font-bold text-white shadow-lg transition flex items-center justify-center space-x-2 active:scale-98 disabled:opacity-50 mt-4"
            :style="{
              backgroundColor: 'var(--teal, #1d8f76)',
              boxShadow: '0 8px 20px var(--accent-soft, rgba(29,143,118,0.25))'
            }"
          >
            <Loader2 v-if="isLoading" class="w-4 h-4 animate-spin" />
            <span v-else>Sign In to Sanctuary</span>
          </button>
        </form>
      </div>
    </main>

    <!-- Footer -->
    <footer class="w-full max-w-5xl mx-auto py-2 text-center text-[11px] opacity-70 z-10" :style="{ color: 'var(--ink-soft, #64748b)' }">
      <span>🔒 Tunza Family Video · End-to-end curated child screen time</span>
    </footer>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Loader2 } from 'lucide-vue-next';
import { useAuthStore } from '../stores/authStore';

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();

const mode = ref('register'); // 'register' | 'login'
const isLoading = ref(false);
const isGoogleLoading = ref(false);
const authError = ref('');

const regForm = ref({
  name: '',
  phone: '',
  email: '',
  password: ''
});

const loginForm = ref({
  identifier: '',
  password: ''
});

onMounted(() => {
  if (route.query.mode === 'login' || route.path === '/login') {
    mode.value = 'login';
  } else {
    mode.value = 'register';
  }
  if (route.query.phone) {
    regForm.value.phone = route.query.phone;
    loginForm.value.identifier = route.query.phone;
  }
});

async function handleGoogleAuth() {
  isGoogleLoading.value = true;
  authError.value = '';
  try {
    const targetPlan = route.query.plan || 'monthly';
    const isTrial = route.query.trial === 'true' || true;
    await authStore.loginWithGoogle(targetPlan, isTrial);
    router.push('/profiles');
  } catch (err) {
    authError.value = err.message || 'Google authentication failed. Please try again.';
  } finally {
    isGoogleLoading.value = false;
  }
}

async function handleRegister() {
  if (!regForm.value.name || !regForm.value.phone || !regForm.value.password) return;
  isLoading.value = true;
  authError.value = '';
  try {
    const targetPlan = route.query.plan || 'free';
    await authStore.registerUser(regForm.value, targetPlan);
    router.push('/profiles');
  } catch (err) {
    authError.value = err.message || 'Registration failed. Please try again.';
  } finally {
    isLoading.value = false;
  }
}

async function handleLogin() {
  if (!loginForm.value.identifier || !loginForm.value.password) return;
  isLoading.value = true;
  authError.value = '';
  try {
    await authStore.loginUser(loginForm.value);
    router.push('/profiles');
  } catch (err) {
    authError.value = err.message || 'Invalid credentials. Please check your phone/email and password.';
  } finally {
    isLoading.value = false;
  }
}
</script>
