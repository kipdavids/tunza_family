<template>
  <div class="access-page">
    <div class="access-card">
      <div class="brand">
        <div class="mark">📺</div>
        <div>
          <div class="name">Tunza</div>
          <div class="tag">Family video, made safe.</div>
        </div>
      </div>

      <h1 class="title">Open my videos</h1>
      <p class="sub">Type the code from your parent, or open the link they sent you.</p>

      <form @submit.prevent="redeem" class="code-form">
        <label for="access-code" class="code-label">Access code</label>
        <div class="code-row">
          <input
            id="access-code"
            v-model="code"
            class="code-input"
            placeholder="ABCD-EFGH"
            autocomplete="off"
            autocapitalize="characters"
            spellcheck="false"
            maxlength="12"
          />
          <button type="submit" class="primary-btn" :disabled="busy || !code.trim()">
            {{ busy ? '…' : 'Open' }}
          </button>
        </div>
      </form>

      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <p v-if="success" class="success" role="status">{{ success }}</p>

      <!-- New link request -->
      <div class="help-box">
        <button type="button" class="help-toggle" @click="showHelp = !showHelp">
          {{ showHelp ? 'Hide' : 'Lost your link or code?' }}
        </button>

        <div v-if="showHelp" class="help-body">
          <p class="sub">Ask your parent for a new link. Enter your household code to find your name.</p>
          <div class="code-row">
            <input
              v-model="householdCode"
              class="code-input"
              placeholder="Household code"
              aria-label="Household code"
              maxlength="8"
              autocapitalize="characters"
            />
            <button type="button" class="primary-btn" :disabled="lookupBusy || !householdCode.trim()" @click="findProfiles">
              {{ lookupBusy ? '…' : 'Find' }}
            </button>
          </div>

          <div v-if="kidProfiles.length" class="kid-list">
            <button
              v-for="kid in kidProfiles"
              :key="kid.id"
              type="button"
              class="kid-row"
              :disabled="requestBusy"
              @click="requestNewLink(kid)"
            >
              <span class="kid-avatar">{{ kid.avatar || '🧒' }}</span>
              <span class="kid-name">{{ kid.name }}</span>
              <span class="kid-action">Ask for a link →</span>
            </button>
          </div>

          <p v-if="lookupError" class="error" role="alert">{{ lookupError }}</p>
          <p v-if="requestMessage" class="success" role="status">{{ requestMessage }}</p>
        </div>
      </div>

      <router-link to="/" class="back-link">← Back to Tunza home</router-link>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '../stores/authStore';
import { api } from '../services/api';

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();

const code = ref(String(route.query.code || ''));
const busy = ref(false);
const error = ref('');
const success = ref('');

const showHelp = ref(false);
const householdCode = ref('');
const kidProfiles = ref([]);
const lookupBusy = ref(false);
const lookupError = ref('');
const requestBusy = ref(false);
const requestMessage = ref('');

async function redeem() {
  if (!code.value.trim() || busy.value) return;
  busy.value = true;
  error.value = '';
  success.value = '';
  try {
    const res = await api.redeemKidAccess(code.value.trim());
    if (!res?.profile) throw new Error('This link did not work. Ask your parent for a new one.');
    authStore.saveKidSession(res.profile, res.session_token, res.session_expires_at);
    success.value = `Welcome, ${res.profile.name}! Opening your videos…`;
    setTimeout(() => router.replace('/kid'), 500);
  } catch (e) {
    error.value = e?.message || 'This link did not work. Ask your parent for a new one.';
    showHelp.value = true;
  } finally {
    busy.value = false;
  }
}

async function findProfiles() {
  lookupBusy.value = true;
  lookupError.value = '';
  requestMessage.value = '';
  kidProfiles.value = [];
  try {
    const kids = await api.getKidProfilesByCode(householdCode.value.trim());
    if (!Array.isArray(kids) || kids.length === 0) {
      lookupError.value = 'No kid accounts found for that code. Check it with your parent.';
      return;
    }
    kidProfiles.value = kids;
  } catch (e) {
    lookupError.value = e?.message || 'Could not look up that code.';
  } finally {
    lookupBusy.value = false;
  }
}

async function requestNewLink(kid) {
  requestBusy.value = true;
  requestMessage.value = '';
  try {
    await api.askParentHelp(kid.id, kid.account_id, householdCode.value.trim(), 'access_link');
    requestMessage.value = 'Asked! Your parent will get a notification and can send you a new link.';
  } catch (e) {
    lookupError.value = e?.message || 'Could not send the request.';
  } finally {
    requestBusy.value = false;
  }
}

onMounted(() => {
  if (code.value.trim()) void redeem();
});
</script>

<style scoped>
.access-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: var(--paper, #f4fbf7);
  color: var(--ink, #12233a);
  font-family: 'Outfit', system-ui, sans-serif;
}
.access-card {
  width: min(520px, 100%);
  background: var(--card, #fff);
  border: 1px solid var(--line, #e7e2d6);
  border-radius: 24px;
  padding: 26px;
  box-shadow: 0 18px 50px rgba(18, 35, 58, 0.08);
}
.brand { display: flex; align-items: center; gap: 12px; margin-bottom: 22px; }
.mark { width: 44px; height: 44px; border-radius: 14px; display: grid; place-items: center; font-size: 24px; background: #fff; border: 1px solid var(--line, #e7e2d6); }
.name { font-size: 26px; font-weight: 800; letter-spacing: -0.03em; line-height: 1; }
.tag { font-size: 13px; color: var(--ink-soft, #5b6f84); margin-top: 3px; }
.title { font-size: 24px; font-weight: 800; margin: 0 0 6px; letter-spacing: -0.02em; }
.sub { font-size: 13px; color: var(--ink-soft, #5b6f84); margin: 0 0 16px; line-height: 1.5; }
.code-label { display: block; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; color: var(--ink-soft, #5b6f84); margin-bottom: 6px; }
.code-row { display: flex; gap: 10px; }
.code-input {
  flex: 1; min-width: 0; padding: 13px 14px; border-radius: 14px;
  border: 1px solid var(--line, #d7e3dd); background: var(--paper, #f4fbf7);
  font: inherit; font-size: 15px; font-weight: 700; letter-spacing: 0.12em;
  text-transform: uppercase; color: var(--ink, #12233a); outline: none;
}
.code-input:focus { border-color: var(--teal, #1d8f76); }
.primary-btn {
  padding: 13px 20px; border-radius: 14px; border: 0; cursor: pointer;
  background: var(--teal, #1d8f76); color: #fff; font: inherit; font-size: 14px; font-weight: 800;
}
.primary-btn:disabled { opacity: 0.5; cursor: default; }
.error { margin-top: 12px; font-size: 13px; font-weight: 600; color: #c24141; }
.success { margin-top: 12px; font-size: 13px; font-weight: 600; color: var(--teal, #1d8f76); }
.help-box { margin-top: 22px; padding-top: 18px; border-top: 1px solid var(--line, #e7e2d6); }
.help-toggle { border: 0; background: none; padding: 0; font: inherit; font-size: 13px; font-weight: 800; color: var(--teal, #1d8f76); cursor: pointer; text-decoration: underline; text-underline-offset: 3px; }
.help-body { margin-top: 12px; }
.kid-list { display: grid; gap: 8px; margin-top: 12px; }
.kid-row {
  display: flex; align-items: center; gap: 12px; width: 100%;
  padding: 12px 14px; border-radius: 14px; cursor: pointer;
  border: 1px solid var(--line, #d7e3dd); background: var(--paper, #f4fbf7);
  font: inherit; text-align: left; color: var(--ink, #12233a);
}
.kid-row:disabled { opacity: 0.6; }
.kid-avatar { font-size: 22px; }
.kid-name { flex: 1; font-weight: 800; font-size: 14px; }
.kid-action { font-size: 12px; font-weight: 700; color: var(--teal, #1d8f76); }
.back-link { display: inline-block; margin-top: 22px; font-size: 12px; font-weight: 700; color: var(--ink-soft, #5b6f84); text-decoration: none; }
.back-link:hover { color: var(--ink, #12233a); }
</style>
