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
          @click="mode = mode === 'register' ? 'login' : 'register'; showReset = false"
          class="text-xs font-bold px-3 py-1.5 rounded-full border transition hover:opacity-80"
          :style="{ backgroundColor: 'var(--accent-soft, rgba(29,143,118,0.12))', borderColor: 'var(--teal, #1d8f76)', color: 'var(--teal, #1d8f76)' }"
        >
          {{ mode === 'register' ? 'Sign In' : 'Create Account' }}
        </button>
      </div>
    </header>

    <!-- Center Card Container -->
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
            {{ mode === 'register' ? 'Create your parent account with a 4–8 digit PIN.' : 'Sign in to your family account.' }}
          </p>
        </div>

        <!-- Saved accounts on this device -->
        <div v-if="false && savedAccounts.length" class="mb-5">
          <div class="flex items-center justify-between mb-2">
            <span class="text-[10px] font-bold uppercase tracking-wider" :style="{ color: 'var(--ink-soft, #64748b)' }">Accounts on this device</span>
            <button type="button" class="text-[10px] font-bold underline opacity-70 hover:opacity-100" @click="useAnotherAccount">Use another account</button>
          </div>
          <div class="space-y-1.5">
            <div
              v-for="acc in savedAccounts"
              :key="acc.id"
              class="flex items-center gap-2.5 rounded-2xl border px-3 py-2 cursor-pointer transition hover:opacity-90"
              :class="selectedSaved?.id === acc.id ? 'ring-2' : ''"
              :style="{ borderColor: selectedSaved?.id === acc.id ? 'var(--teal, #1d8f76)' : 'var(--line, #e2e8f0)', backgroundColor: 'var(--paper, #f8fafc)' }"
              @click="selectSavedAccount(acc)"
            >
              <span class="w-8 h-8 rounded-xl grid place-items-center text-sm font-black text-white" :style="{ backgroundColor: 'var(--teal, #1d8f76)' }">
                {{ (acc.name || '?').slice(0, 1).toUpperCase() }}
              </span>
              <span class="min-w-0 flex-1">
                <span class="block text-xs font-bold truncate" :style="{ color: 'var(--ink, #12233a)' }">{{ acc.name }}</span>
                <span class="block text-[10px] truncate" :style="{ color: 'var(--ink-soft, #64748b)' }">{{ acc.email || acc.id }}</span>
              </span>
              <button
                type="button"
                class="p-1.5 rounded-lg text-xs opacity-50 hover:opacity-100 hover:bg-black/5"
                :aria-label="'Remove ' + acc.name + ' from this device'"
                @click.stop="forgetSavedAccount(acc)"
              >✕</button>
            </div>
          </div>
        </div>

        <!-- Mode Tab Pill Switcher -->
        <div class="flex p-1 rounded-2xl mb-5 border" :style="{ backgroundColor: 'var(--paper, #f6f3eb)', borderColor: 'var(--line, #e2e8f0)' }">
          <button
            type="button"
            @click="mode = 'register'; showReset = false"
            class="flex-1 py-1.5 rounded-xl text-xs font-bold transition-all text-center"
            :class="mode === 'register' ? 'shadow-sm' : 'opacity-60 hover:opacity-100'"
            :style="mode === 'register' ? { backgroundColor: 'var(--card, #ffffff)', color: 'var(--ink, #12233a)' } : { color: 'var(--ink-soft, #64748b)' }"
          >
            Create Account
          </button>
          <button
            type="button"
            @click="mode = 'login'; showReset = false"
            class="flex-1 py-1.5 rounded-xl text-xs font-bold transition-all text-center"
            :class="mode === 'login' ? 'shadow-sm' : 'opacity-60 hover:opacity-100'"
            :style="mode === 'login' ? { backgroundColor: 'var(--card, #ffffff)', color: 'var(--ink, #12233a)' } : { color: 'var(--ink-soft, #64748b)' }"
          >
            Sign In
          </button>
        </div>

        <!-- FORM: SET / RESET PIN -->
        <form v-if="showReset" @submit.prevent="handleResetPassword" class="space-y-3">
          <div class="text-center mb-1">
            <h2 class="text-sm font-bold" :style="{ color: 'var(--ink, #12233a)' }">Reset your password</h2>
            <p class="text-[11px]" :style="{ color: 'var(--ink-soft, #64748b)' }">
              Confirm with your email and parent profile PIN, then choose a 4–8 digit PIN.
            </p>
          </div>

          <div>
            <label for="reset-email" class="block text-[11px] font-bold uppercase tracking-wider mb-1" :style="{ color: 'var(--ink-soft, #64748b)' }">Email</label>
            <input
              id="reset-email"
              v-model="resetForm.email"
              type="email"
              placeholder="parent@domain.com"
              autocomplete="email"
              required
              class="w-full rounded-xl py-2 px-3 text-xs border outline-none transition"
              :style="{ backgroundColor: 'var(--paper, #f6f3eb)', borderColor: 'var(--line, #cbd5e1)', color: 'var(--ink, #12233a)' }"
            />
          </div>

          <div>
            <label for="reset-profile-pin" class="block text-[11px] font-bold uppercase tracking-wider mb-1" :style="{ color: 'var(--ink-soft, #64748b)' }">Parent Profile PIN</label>
            <input
              id="reset-profile-pin"
              v-model="resetForm.profilePin"
              type="password"
              inputmode="numeric"
              pattern="\d{4,8}"
              minlength="4"
              maxlength="8"
              placeholder="The PIN that opens parent controls"
              autocomplete="current-password"
              required
              class="w-full rounded-xl py-2 px-3 text-xs border outline-none tracking-widest transition"
              :style="{ backgroundColor: 'var(--paper, #f6f3eb)', borderColor: 'var(--line, #cbd5e1)', color: 'var(--ink, #12233a)' }"
            />
          </div>

          <div class="grid grid-cols-2 gap-2">
            <div>
              <label for="reset-new-password" class="block text-[11px] font-bold uppercase tracking-wider mb-1" :style="{ color: 'var(--ink-soft, #64748b)' }">New PIN</label>
              <input
                id="reset-new-password"
                v-model="resetForm.newPassword"
                :type="showResetPasswords ? 'text' : 'password'"
                inputmode="numeric"
                pattern="\d{4,8}"
                minlength="4"
                maxlength="8"
                placeholder="4–8 digits"
                autocomplete="new-password"
                required
                class="w-full rounded-xl py-2 px-3 text-xs border outline-none transition"
                :style="{ backgroundColor: 'var(--paper, #f6f3eb)', borderColor: 'var(--line, #cbd5e1)', color: 'var(--ink, #12233a)' }"
              />
            </div>
            <div>
              <label for="reset-confirm-password" class="block text-[11px] font-bold uppercase tracking-wider mb-1" :style="{ color: 'var(--ink-soft, #64748b)' }">Confirm PIN</label>
              <input
                id="reset-confirm-password"
                v-model="resetForm.confirmPassword"
                :type="showResetPasswords ? 'text' : 'password'"
                inputmode="numeric"
                pattern="\d{4,8}"
                minlength="4"
                maxlength="8"
                placeholder="Repeat PIN"
                autocomplete="new-password"
                required
                class="w-full rounded-xl py-2 px-3 text-xs border outline-none transition"
                :style="{ backgroundColor: 'var(--paper, #f6f3eb)', borderColor: 'var(--line, #cbd5e1)', color: 'var(--ink, #12233a)' }"
              />
            </div>
          </div>

          <label class="flex items-center gap-2 text-[11px] font-semibold cursor-pointer" :style="{ color: 'var(--ink-soft, #64748b)' }">
            <input v-model="showResetPasswords" type="checkbox" class="rounded" />
            <span>Show PINs</span>
          </label>

          <div v-if="resetError" class="p-2.5 rounded-xl border bg-rose-500/10 border-rose-500/30 text-rose-600 text-xs font-semibold">
            {{ resetError }}
          </div>
          <div v-if="resetSuccess" class="p-2.5 rounded-xl border bg-emerald-500/10 border-emerald-500/30 text-emerald-600 text-xs font-semibold">
            {{ resetSuccess }}
          </div>

          <button
            type="submit"
            :disabled="isResetting"
            class="w-full py-2.5 rounded-2xl text-xs font-bold text-white shadow-lg transition flex items-center justify-center space-x-2 disabled:opacity-50"
            :style="{ backgroundColor: 'var(--teal, #1d8f76)' }"
          >
            <Loader2 v-if="isResetting" class="w-4 h-4 animate-spin" />
            <span v-else>Save password</span>
          </button>
          <button type="button" class="w-full py-1 text-[11px] font-semibold opacity-70 hover:opacity-100" @click="showReset = false">
            Back to sign in
          </button>
        </form>

        <!-- FORM: REGISTER -->
        <form v-else-if="mode === 'register'" @submit.prevent="handleRegister" class="space-y-3">
          <div>
            <label for="reg-name" class="block text-[11px] font-bold uppercase tracking-wider mb-1" :style="{ color: 'var(--ink-soft, #64748b)' }">Your Name</label>
            <input
              id="reg-name"
              v-model="regForm.name"
              type="text"
              placeholder="e.g. Mama Liam, David"
              required
              class="w-full rounded-xl py-2 px-3 text-xs border outline-none transition"
              :style="{ backgroundColor: 'var(--paper, #f6f3eb)', borderColor: 'var(--line, #cbd5e1)', color: 'var(--ink, #12233a)' }"
            />
          </div>

          <div>
            <label for="reg-email" class="block text-[11px] font-bold uppercase tracking-wider mb-1" :style="{ color: 'var(--ink-soft, #64748b)' }">Email</label>
            <input
              id="reg-email"
              v-model="regForm.email"
              type="email"
              placeholder="parent@domain.com"
              autocomplete="email"
              required
              class="w-full rounded-xl py-2 px-3 text-xs border outline-none transition"
              :style="{ backgroundColor: 'var(--paper, #f6f3eb)', borderColor: 'var(--line, #cbd5e1)', color: 'var(--ink, #12233a)' }"
            />
          </div>

          <div>
            <label for="reg-password" class="block text-[11px] font-bold uppercase tracking-wider mb-1" :style="{ color: 'var(--ink-soft, #64748b)' }">PIN</label>
            <input id="reg-password" v-model="regForm.password" :type="showRegisterPasswords ? 'text' : 'password'" inputmode="numeric" pattern="\d{4,8}" minlength="4" maxlength="8" autocomplete="new-password" required placeholder="4–8 digits" class="w-full rounded-xl py-2.5 px-3 text-xs border outline-none" :style="{ backgroundColor: 'var(--paper, #f6f3eb)', borderColor: 'var(--line, #cbd5e1)', color: 'var(--ink, #12233a)' }" />
          </div>
          <div>
            <label for="reg-confirm-password" class="block text-[11px] font-bold uppercase tracking-wider mb-1" :style="{ color: 'var(--ink-soft, #64748b)' }">Confirm PIN</label>
            <input id="reg-confirm-password" v-model="regForm.confirmPassword" :type="showRegisterPasswords ? 'text' : 'password'" inputmode="numeric" pattern="\d{4,8}" minlength="4" maxlength="8" autocomplete="new-password" required placeholder="Enter it again" class="w-full rounded-xl py-2.5 px-3 text-xs border outline-none" :style="{ backgroundColor: 'var(--paper, #f6f3eb)', borderColor: 'var(--line, #cbd5e1)', color: 'var(--ink, #12233a)' }" />
          </div>

          <label class="flex items-center gap-2 text-[11px] font-semibold cursor-pointer" :style="{ color: 'var(--ink-soft, #64748b)' }">
            <input v-model="showRegisterPasswords" type="checkbox" class="rounded" />
            <span>Show PINs</span>
          </label>

          <label class="flex items-center gap-2 text-[11px] font-semibold cursor-pointer" :style="{ color: 'var(--ink-soft, #64748b)' }">
            <input v-model="remember" type="checkbox" class="rounded" />
            <span>Keep me signed in on this device</span>
          </label>

          <div v-if="authError" class="p-2.5 rounded-xl border bg-rose-500/10 border-rose-500/30 text-rose-600 text-xs font-semibold">
            {{ authError }}
          </div>

          <button
            type="submit"
            :disabled="isLoading"
            class="w-full py-2.5 rounded-2xl text-xs font-bold text-white shadow-lg transition flex items-center justify-center space-x-2 active:scale-98 disabled:opacity-50 mt-4"
            :style="{ backgroundColor: 'var(--teal, #1d8f76)', boxShadow: '0 8px 20px var(--accent-soft, rgba(29,143,118,0.25))' }"
          >
            <Loader2 v-if="isLoading" class="w-4 h-4 animate-spin" />
            <span v-else>Create Family Account</span>
          </button>
        </form>

        <!-- FORM: SIGN IN -->
        <form v-else @submit.prevent="handleLogin" class="space-y-3">
          <div>
            <label for="login-email" class="block text-[11px] font-bold uppercase tracking-wider mb-1" :style="{ color: 'var(--ink-soft, #64748b)' }">Email</label>
            <input
              id="login-email"
              v-model="loginForm.identifier"
              type="email"
              placeholder="parent@gmail.com"
              autocomplete="email"
              required
              class="w-full rounded-xl py-2.5 px-3 text-xs border outline-none transition"
              :style="{ backgroundColor: 'var(--paper, #f6f3eb)', borderColor: 'var(--line, #cbd5e1)', color: 'var(--ink, #12233a)' }"
            />
          </div>

          <div>
            <div class="flex items-center justify-between mb-1">
              <label for="login-password" class="block text-[11px] font-bold uppercase tracking-wider" :style="{ color: 'var(--ink-soft, #64748b)' }">PIN</label>
            </div>
            <div class="relative">
              <input
                id="login-password"
                v-model="loginForm.password"
                :type="showLoginPassword ? 'text' : 'password'"
                inputmode="numeric"
                pattern="\d{4,8}"
                minlength="4"
                maxlength="8"
                placeholder="4–8 digit PIN"
                autocomplete="current-password"
                required
                class="w-full rounded-xl py-2.5 px-3 text-xs border outline-none transition"
                :style="{ backgroundColor: 'var(--paper, #f6f3eb)', borderColor: 'var(--line, #cbd5e1)', color: 'var(--ink, #12233a)' }"
              />
            </div>
          </div>

          <label class="flex items-center gap-2 text-[11px] font-semibold cursor-pointer" :style="{ color: 'var(--ink-soft, #64748b)' }">
            <input v-model="showLoginPassword" type="checkbox" class="rounded" />
            <span>Show PIN</span>
          </label>

          <label class="flex items-center gap-2 text-[11px] font-semibold cursor-pointer" :style="{ color: 'var(--ink-soft, #64748b)' }">
            <input v-model="remember" type="checkbox" class="rounded" />
            <span>Keep me signed in on this device</span>
          </label>

          <div v-if="authError" class="p-2.5 rounded-xl border bg-rose-500/10 border-rose-500/30 text-rose-600 text-xs font-semibold">
            {{ authError }}
          </div>

          <button
            type="submit"
            :disabled="isLoading"
            class="w-full py-2.5 rounded-2xl text-xs font-bold text-white shadow-lg transition flex items-center justify-center space-x-2 active:scale-98 disabled:opacity-50 mt-4"
            :style="{ backgroundColor: 'var(--teal, #1d8f76)', boxShadow: '0 8px 20px var(--accent-soft, rgba(29,143,118,0.25))' }"
          >
            <Loader2 v-if="isLoading" class="w-4 h-4 animate-spin" />
            <span v-else>Sign in</span>
          </button>
          <button
            type="button"
            class="w-full py-1 text-[11px] font-semibold underline opacity-75 hover:opacity-100"
            @click="openReset"
          >
            Forgot your PIN?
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
import { ref, onMounted, nextTick } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Loader2, Eye, EyeOff } from 'lucide-vue-next';
import { useAuthStore } from '../stores/authStore';
import { api } from '../services/api';

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();

const mode = ref('register'); // 'register' | 'login'
const isLoading = ref(false);
const authError = ref('');
const remember = ref(true);
const showLoginPassword = ref(false);
const showRegisterPasswords = ref(false);
const showResetPasswords = ref(false);
const pinInput = ref(null);
const savedAccounts = ref([]);
const selectedSaved = ref(null);

const regForm = ref({ name: '', email: '', password: '', confirmPassword: '' });
const loginForm = ref({ identifier: '', password: '' });

const showReset = ref(false);
const resetForm = ref({ email: '', profilePin: '', newPassword: '', confirmPassword: '' });
const resetError = ref('');
const resetSuccess = ref('');
const isResetting = ref(false);

function openReset() {
  showReset.value = true;
  resetError.value = '';
  resetSuccess.value = '';
  resetForm.value = { email: loginForm.value.identifier || '', profilePin: '', newPassword: '', confirmPassword: '' };
}

async function handleResetPassword() {
  resetError.value = '';
  resetSuccess.value = '';
  const password = String(resetForm.value.newPassword || '');
  if (!/^\d{4,8}$/.test(password)) { resetError.value = 'PIN must be 4 to 8 digits.'; return; }
  if (password !== String(resetForm.value.confirmPassword || '')) { resetError.value = 'The PINs do not match.'; return; }
  isResetting.value = true;
  try {
    const res = await api.resetPassword({
      email: resetForm.value.email,
      profile_pin: resetForm.value.profilePin,
      new_password: password
    });
    resetSuccess.value = res?.message || 'Password updated.';
    loginForm.value.identifier = resetForm.value.email;
    setTimeout(() => { showReset.value = false; mode.value = 'login'; }, 1600);
  } catch (e) {
    resetError.value = e.message || 'Could not save the PIN.';
  } finally {
    isResetting.value = false;
  }
}

function loadSavedAccounts() {
  savedAccounts.value = authStore.getSavedAccounts();
}

onMounted(() => {
  loadSavedAccounts();
  if (route.query.mode === 'login' || route.path === '/login') {
    mode.value = 'login';
  } else {
    mode.value = 'register';
  }
  const email = route.query.email || route.query.phone;
  if (email) {
    loginForm.value.identifier = String(email);
    mode.value = 'login';
  }
});

function selectSavedAccount(acc) {
  selectedSaved.value = acc;
  loginForm.value.identifier = acc.email || '';
  mode.value = 'login';
  authError.value = '';
  nextTick(() => pinInput.value?.focus?.());
}

function useAnotherAccount() {
  selectedSaved.value = null;
  loginForm.value = { identifier: '', password: '' };
  mode.value = 'login';
}

function forgetSavedAccount(acc) {
  authStore.forgetAccount(acc.id);
  if (selectedSaved.value?.id === acc.id) useAnotherAccount();
  loadSavedAccounts();
}

async function handleRegister() {
  authError.value = '';
  const password = String(regForm.value.password || '');
  if (!/^\d{4,8}$/.test(password)) {
    authError.value = 'PIN must be 4 to 8 digits.';
    return;
  }
  if (password !== String(regForm.value.confirmPassword || '')) {
    authError.value = 'The PINs do not match.';
    return;
  }
  if (!regForm.value.email) {
    authError.value = 'Email is required.';
    return;
  }
  isLoading.value = true;
  try {
    const targetPlan = route.query.plan || 'free';
    await authStore.registerUser(
      { name: regForm.value.name, email: regForm.value.email, password },
      targetPlan,
      remember.value
    );
    authStore.closeAuthWizard();
    router.push('/curator?setup=pin');
  } catch (err) {
    authError.value = err.message || 'Registration failed. Please try again.';
  } finally {
    isLoading.value = false;
  }
}

async function handleLogin() {
  authError.value = '';
  isLoading.value = true;
  try {
    await authStore.loginUser(
      { identifier: loginForm.value.identifier, password: loginForm.value.password },
      remember.value
    );
    authStore.closeAuthWizard();
    loadSavedAccounts();
    router.push(authStore.canAccessAdmin ? '/admin' : '/curator');
  } catch (err) {
    authError.value = err.message || 'Invalid email or password.';
  } finally {
    isLoading.value = false;
  }
}
</script>

<style scoped>
.pin-eye {
  position: absolute;
  right: 6px;
  top: 50%;
  transform: translateY(-50%);
  padding: 4px;
  border: 0;
  background: transparent;
  color: var(--ink-soft, #64748b);
  cursor: pointer;
  display: grid;
  place-items: center;
  opacity: .65;
  transition: opacity .15s ease;
}
.pin-eye:hover { opacity: 1; }
</style>
