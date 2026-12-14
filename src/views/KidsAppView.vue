<template>
  <div class="entry" :style="{ background: 'var(--paper, #f4fbf7)', color: 'var(--ink, #12233a)' }">
    <div class="wrap">
      <div class="brand">
        <div class="mark">📺</div>
        <div>
          <div class="name">Tunza</div>
          <div class="tag">Family video, made safe.</div>
        </div>
      </div>

      <p class="prompt">Who is using Tunza?</p>

      <div class="choices">
        <button class="choice" :class="{ active: mode==='kid' }" @click="selectMode('kid')">
          <span class="choice-icon">🧒</span>
          <span class="choice-label">Kid</span>
        </button>
        <button class="choice" :class="{ active: mode==='parent' }" @click="selectMode('parent')">
          <span class="choice-icon">👨‍👧</span>
          <span class="choice-label">Parent</span>
        </button>
      </div>

      <!-- KID SIDE -->
      <div v-if="mode==='kid'" class="panel">
        <div v-if="loading" class="muted">Loading profiles...</div>
        <template v-else>
          <!-- No household context on this device yet: ask for the join code -->
          <div v-if="kidProfiles.length === 0 && !hasAccountContext" class="hh-box">
            <div class="empty-title">First time on this device?</div>
            <p class="muted">Ask your parent for the 6-character household code from their Tunza dashboard.</p>
            <div class="hh-row">
              <input
                id="household-code"
                v-model="householdCode"
                class="field"
                placeholder="ABC123"
                aria-label="Household code"
                maxlength="8"
                autocapitalize="characters"
                autocomplete="off"
                @keyup.enter="lookupKids"
              />
              <button class="action primary" :disabled="kidsLookupBusy" @click="lookupKids">
                {{ kidsLookupBusy ? '...' : 'Continue' }}
              </button>
            </div>
            <div v-if="kidsLookupError" class="error">{{ kidsLookupError }}</div>
            <p class="hh-alt">
              Have a one-click link from your parent?
              <router-link to="/kid-access" class="foot-link">Open it here →</router-link>
            </p>
          </div>

          <div v-else-if="kidProfiles.length === 0" class="empty">
            <div class="empty-icon">🔒</div>
            <div class="empty-title">No kid account yet</div>
            <div class="muted">Ask a parent to create your account first.</div>
          </div>

          <div v-else class="list" aria-label="Kid accounts">
            <button v-for="p in kidProfiles" :key="p.id" class="row" @click="openKidLogin(p)">
              <span class="avatar">{{ p.avatar || '🧒' }}</span>
              <span class="meta">
                <span class="row-name">{{ p.username || p.name }}</span>
                <span class="row-sub">{{ p.name }}<span v-if="p.age_band"> · {{ p.age_band }}</span></span>
              </span>
              <span class="row-lock" aria-label="Password required">🔑</span>
            </button>
          </div>
        </template>
      </div>

      <!-- PARENT SIDE -->
      <div v-if="mode==='parent'" class="panel">
        <div class="parent-actions">
          <button class="action primary" @click="goParentAccount">Sign in</button>
          <button class="action" @click="goParentRegister">Register</button>
        </div>

        <div v-if="showParentPin" class="parent-pin">
          <div v-if="loading" class="muted">Loading...</div>
          <div v-else-if="adultProfiles.length === 0" class="muted">No parent profile found.</div>
          <div v-else class="list">
            <button v-for="p in adultProfiles" :key="p.id" class="row" @click="openParentPin(p)">
              <span class="avatar">{{ p.avatar || '👤' }}</span>
              <span class="meta">
                <span class="row-name">{{ p.name }}</span>
                <span class="row-sub">Parent / Guardian</span>
              </span>
              <span class="row-lock">PIN</span>
            </button>
          </div>
        </div>

        <div v-if="parentAuthed" class="requests">
          <div class="requests-head">
            <span>Kid login requests</span>
            <button class="link-btn" @click="loadRequests">Refresh</button>
          </div>
          <div v-if="requestsLoading" class="muted">Checking...</div>
          <div v-else-if="requests.length === 0" class="muted">No pending requests.</div>
          <div v-else class="list">
            <div v-for="r in requests" :key="r.id" class="row static">
              <span class="avatar">{{ r.avatar || '🧒' }}</span>
              <span class="meta">
                <span class="row-name">{{ r.profile_name }}</span>
                <span class="row-sub">Wants to log in</span>
              </span>
              <button class="approve-btn" @click="approveRequest(r)">Approve</button>
            </div>
          </div>
        </div>
      </div>

      <p class="foot">
        Parents control what kids watch.
        <router-link to="/about" class="foot-link">About Tunza</router-link>
      </p>
    </div>

    <!-- Kid password modal -->
    <div v-if="kidModal" class="modal-backdrop" @click.self="closeKidModal">
      <div class="modal">
        <div class="modal-title">{{ kidTarget?.name }}</div>
        <div class="modal-sub">Enter your password</div>
        <input v-model="kidPassword" id="kid-password" class="field" type="password" aria-label="Password" placeholder="Password" autocomplete="current-password" @keyup.enter="submitKidLogin" />
        <div v-if="kidError" class="error">{{ kidError }}</div>
        <div class="modal-actions">
          <button class="action" @click="closeKidModal">Cancel</button>
          <button class="action primary" :disabled="kidBusy" @click="submitKidLogin">{{ kidBusy ? '...' : 'Enter' }}</button>
        </div>
        <p class="link-btn ask">Ask a parent to reset this password from your profile settings.</p>
        <div v-if="askStatus" class="ask-status">{{ askStatus }}</div>
      </div>
    </div>

    <!-- Parent PIN modal -->
    <PinModal
      v-if="showPinModal"
      :profile="pinTarget"
      :title="pinMode === 'parent-login' ? 'Parent PIN' : 'Enter PIN'"
      :loading="pinBusy"
      :error-message="pinError"
      @cancel="closePinModal"
      @submit="submitPinModal"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useAuthStore } from '../stores/authStore';
import { api, session } from '../services/api';
import PinModal from '../components/PinModal.vue';

const router = useRouter();
const route = useRoute();
const authStore = useAuthStore();
const loading = ref(true);
const mode = ref('parent');

const kidModal = ref(false);
const kidTarget = ref(null);
const kidPassword = ref('');
const kidError = ref('');
const kidBusy = ref(false);
const askStatus = ref('');
let askPoll = null;
let askRequestId = null;

const showParentPin = ref(false);
const showPinModal = ref(false);
const pinTarget = ref(null);
const pinMode = ref('parent-login'); // 'parent-login' | 'parent-approve'
const pinBusy = ref(false);
const pinError = ref('');
const parentAuthed = ref(false);
const parentAuthedProfile = ref(null);
const requests = ref([]);
const requestsLoading = ref(false);
let reqPoll = null;
let prevManifest = null;
let approveTargetRequest = null;

const kidProfiles = computed(() => {
  const base = (authStore.profiles || []).length ? authStore.profiles : lookedUpKids.value;
  return base.filter(p => p.type === 'child' && p.status !== 'dormant_locked');
});
const adultProfiles = computed(() => (authStore.profiles || []).filter(p => p.type === 'adult' && p.status !== 'dormant_locked'));

// Household code lookup: the first time a kid signs in on a device, the
// parent's 6-character household code identifies the account.
const householdCode = ref('');
const lookedUpKids = ref([]);
const kidsLookupBusy = ref(false);
const kidsLookupError = ref('');
const hasAccountContext = computed(() => !!authStore.user || (authStore.profiles || []).length > 0);

async function lookupKids() {
  const code = householdCode.value.trim();
  if (!code) { kidsLookupError.value = 'Enter the household code.'; return; }
  kidsLookupBusy.value = true;
  kidsLookupError.value = '';
  try {
    const kids = await api.getKidProfilesByCode(code);
    if (!Array.isArray(kids) || kids.length === 0) {
      kidsLookupError.value = 'No kid accounts found for that code. Check it with your parent.';
      return;
    }
    lookedUpKids.value = kids;
  } catch (e) {
    kidsLookupError.value = e?.message || 'Could not look up that code.';
  } finally {
    kidsLookupBusy.value = false;
  }
}

function trustKey(id) { return `tunza_kids_pin_rev_${id}`; }
function saveKidTrust(p) {
  localStorage.setItem('tunza_kids_profile_id', p.id);
  if (p.password_rev) localStorage.setItem(trustKey(p.id), String(p.password_rev || ''));
}
async function enterKid(p) {
  saveKidTrust(p);
  authStore.selectProfile(p);
  await router.replace('/kid');
}

function selectMode(m) { mode.value = m; if (m === 'parent') loadRequestsMaybe(); }

function openKidLogin(p) {
  kidTarget.value = p;
  kidPassword.value = '';
  kidError.value = '';
  askStatus.value = '';
  kidModal.value = true;
}
function closeKidModal() { kidModal.value = false; kidTarget.value = null; kidPassword.value = ''; kidError.value = ''; askStatus.value = ''; stopAskPoll(); }
function stopAskPoll(){ if(askPoll){ clearInterval(askPoll); askPoll=null; } askRequestId=null; }

async function submitKidLogin() {
  if (!kidTarget.value) return;
  kidBusy.value = true; kidError.value = '';
  try {
    const res = await api.kidLogin({
      account_id: kidTarget.value.account_id,
      household_code: householdCode.value.trim() || undefined,
      username: kidTarget.value.username || kidTarget.value.name,
      password: kidPassword.value
    });
    if (res?.profile) {
      const p = { ...kidTarget.value, ...res.profile };
      // Persist the kid session (localStorage) so the installed PWA stays
      // signed in after download.
      authStore.saveKidSession(p, res.session_token, res.session_expires_at);
      closeKidModal();
      await enterKid(p);
    } else kidError.value = res?.error || 'Login failed.';
  } catch (e) { kidError.value = e?.message || 'Wrong password.'; }
  finally { kidBusy.value = false; }
}

async function askParent() {
  if (!kidTarget.value) return;
  kidBusy.value = true; kidError.value = '';
  try {
    const res = await api.askParentHelp(kidTarget.value.id, kidTarget.value.account_id, householdCode.value.trim() || undefined);
    askRequestId = res?.request?.id;
    askStatus.value = 'Waiting for parent approval...';
    stopAskPoll();
    askPoll = setInterval(pollAsk, 4000);
  } catch (e) { kidError.value = e?.message || 'Could not ask parent.'; }
  finally { kidBusy.value = false; }
}
async function pollAsk() {
  if (!askRequestId) return;
  try {
    const res = await api.getLoginRequest(askRequestId);
    if (res?.request?.status === 'approved' && res?.profile) {
      stopAskPoll();
      const p = { ...kidTarget.value, ...res.profile };
      authStore.saveKidSession(p);
      closeKidModal();
      await enterKid(p);
    }
  } catch (_) {}
}

function goParentAccount() { router.push('/auth?mode=login'); }
function goParentRegister() { router.push('/auth?mode=register'); }
function openParentPin(p) {
  pinTarget.value = p; pinMode.value = 'parent-login'; pinError.value = ''; showPinModal.value = true;
}
function closePinModal(){ showPinModal.value=false; pinTarget.value=null; pinError.value=''; pinBusy.value=false; approveTargetRequest=null; }
async function submitPinModal(input) {
  const pin = typeof input === 'object' && input !== null ? input.pin : input;
  if (!pinTarget.value) return;
  pinBusy.value = true; pinError.value = '';
  try {
    if (pinMode.value === 'parent-approve') {
      await api.approveLoginRequest(approveTargetRequest.id, { parent_profile_id: pinTarget.value.id, pin });
      closePinModal();
      await loadRequests();
      return;
    }
    const res = await api.verifyPin(pinTarget.value.id, pin);
    if (res?.success) {
      // Parent verified on a kid device: switch this tab to a parent session.
      if (res.elevated_token) session.elevate(res.elevated_token);
      parentAuthed.value = true;
      parentAuthedProfile.value = pinTarget.value;
      authStore.selectProfile(pinTarget.value);
      authStore.isCuratorUnlocked = true;
      sessionStorage.setItem('tunza_curator_unlocked', 'true');
      localStorage.setItem('tunza_kids_parent_ok', pinTarget.value.id);
      closePinModal();
      await router.push('/curator');
    } else {
      pinError.value = res?.error || 'Wrong PIN.';
    }
  } catch (e) { pinError.value = e?.message || 'Wrong PIN.'; }
  finally { pinBusy.value = false; }
}

async function loadRequests() {
  const accountId = parentAuthedProfile.value?.account_id || authStore.user?.account_id;
  if (!accountId) { requests.value = []; return; }
  requestsLoading.value = true;
  try { requests.value = await api.getLoginRequests(accountId); } catch (_) { requests.value = []; }
  finally { requestsLoading.value = false; }
}
function loadRequestsMaybe(){ if (parentAuthed.value) { void loadRequests(); startReqPoll(); } }
function startReqPoll(){ if (reqPoll) return; reqPoll = setInterval(() => { if (parentAuthed.value) void loadRequests(); }, 5000); }
function stopReqPoll(){ if(reqPoll){ clearInterval(reqPoll); reqPoll=null; } }

function approveRequest(r) {
  // require parent PIN to approve
  const parent = parentAuthedProfile.value || adultProfiles.value[0];
  if (!parent) return;
  approveTargetRequest = r;
  pinTarget.value = parent;
  pinMode.value = 'parent-approve';
  pinError.value = '';
  showPinModal.value = true;
}

async function tryAutoEnterKid() {
  if (authStore.user) return false; // a parent is signed in on this device
  const savedId = localStorage.getItem('tunza_kids_profile_id');
  if (!savedId) return false;
  const p = kidProfiles.value.find(x => x.id === savedId);
  if (!p) return false;
  // if they have password, require login (don't auto-enter) for safety; only auto-enter if no password
  if (p.has_password) return false;
  await enterKid(p);
  return true;
}

// The kid-branded manifest is only used on the kids-install entry (/#/kids).
// The parent entry (/) keeps the main manifest, which is the one Chrome reads
// when installing from the home screen — and the one carrying the Share Target.
function syncManifest() {
  const link = document.querySelector('link[rel="manifest"]');
  if (!link) return;
  if (route.name === 'kids-app') {
    if (!prevManifest) prevManifest = link.getAttribute('href');
    link.setAttribute('href', '/manifest-kids.webmanifest');
  } else if (prevManifest) {
    link.setAttribute('href', prevManifest);
  }
}

onMounted(async () => {
  syncManifest();

  // A saved kid session means this device belongs to a kid: go straight in,
  // even after the PWA was closed or reinstalled. Skipped when a parent is
  // signed in on the same device.
  const restoredKid = authStore.user ? null : authStore.restoreKidSession();
  if (restoredKid) {
    loading.value = false;
    await router.replace('/kid');
    return;
  }

  try {
    // Only load profiles for the household signed in on this device.
    if (authStore.user?.account_id) {
      await authStore.fetchProfiles(authStore.user.account_id);
    } else {
      authStore.profiles = [];
    }
  } finally { loading.value = false; }
  if (localStorage.getItem('tunza_kids_parent_ok')) { /* keep parent authed state light */ }
  await tryAutoEnterKid();
});
watch(kidProfiles, (list) => { if (!loading.value && list.length) void tryAutoEnterKid(); });
watch(() => route.name, syncManifest);
onUnmounted(() => {
  stopAskPoll(); stopReqPoll();
  const link = document.querySelector('link[rel="manifest"]');
  if (link && prevManifest) link.setAttribute('href', prevManifest);
});
</script>

<style scoped>
.entry { min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 24px; font-family: 'Outfit', system-ui, sans-serif; }
.wrap { width: min(520px, 100%); }
.brand { display: flex; align-items: center; gap: 12px; margin-bottom: 28px; }
.mark { width: 44px; height: 44px; border-radius: 14px; display: grid; place-items: center; font-size: 24px; background: #fff; border: 1px solid var(--line,#e7e2d6); }
.name { font-size: 28px; font-weight: 800; letter-spacing: -0.03em; line-height: 1; color: var(--ink,#12233a); }
.tag { font-size: 13px; color: var(--ink-soft,#5b6f84); margin-top: 4px; }
.prompt { font-size: 16px; font-weight: 700; margin: 0 0 14px; color: var(--ink,#12233a); }
.choices { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.choice { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 22px 16px; border-radius: 20px; border: 1px solid var(--line,#e7e2d6); background: var(--card,#fff); cursor: pointer; font: inherit; transition: transform .12s ease, border-color .12s ease; -webkit-tap-highlight-color: transparent; }
.choice:active { transform: scale(.99); }
.choice.active { border-color: var(--teal,#1d8f76); box-shadow: 0 0 0 2px rgba(29,143,118,.10); }
.choice-icon { font-size: 34px; line-height: 1; }
.choice-label { font-size: 15px; font-weight: 700; color: var(--ink,#12233a); }
.panel { margin-top: 18px; }
.muted { color: var(--ink-soft,#5b6f84); font-size: 13px; padding: 10px 0; }
.empty { padding: 20px 0; }
.empty-icon { font-size: 28px; margin-bottom: 8px; }
.empty-title { font-weight: 700; margin-bottom: 4px; color: var(--ink,#12233a); }
.list { display: grid; gap: 10px; }
.row { display: flex; align-items: center; gap: 14px; width: 100%; padding: 14px 16px; border-radius: 16px; border: 1px solid var(--line,#e7e2d6); background: var(--card,#fff); cursor: pointer; text-align: left; font: inherit; -webkit-tap-highlight-color: transparent; }
.row.static { cursor: default; }
.avatar { width: 44px; height: 44px; border-radius: 14px; display: grid; place-items: center; font-size: 24px; background: var(--paper,#f4fbf7); flex: 0 0 44px; }
.meta { display: flex; flex-direction: column; min-width: 0; }
.row-name { font-size: 15px; font-weight: 700; color: var(--ink,#12233a); }
.row-sub { font-size: 12px; color: var(--ink-soft,#5b6f84); margin-top: 2px; }
.row-lock { margin-left: auto; font-size: 12px; color: var(--ink-soft,#5b6f84); }
.parent-actions { display: flex; gap: 10px; }
.parent-actions .action { flex: 1; }
.parent-pin-toggle { margin-top: 10px; text-align: center; }
.action { padding: 13px 16px; border-radius: 14px; border: 1px solid var(--line,#e7e2d6); background: var(--card,#fff); color: var(--ink,#12233a); font: inherit; font-size: 14px; font-weight: 700; cursor: pointer; }
.action.primary { background: var(--teal,#1d8f76); color: #fff; border-color: var(--teal,#1d8f76); }
.action:disabled { opacity: .6; cursor: default; }
.parent-pin { margin-top: 14px; }
.hh-box { padding: 16px 0 4px; }
.hh-box .muted { padding: 4px 0 10px; }
.hh-row { display: flex; gap: 10px; }
.hh-row .field { flex: 1; text-transform: uppercase; letter-spacing: .12em; font-weight: 700; }
.hh-row .action { flex: 0 0 auto; padding-inline: 18px; }
.hh-alt { margin-top: 12px; font-size: 12px; color: var(--ink-soft, #5b6f84); }
.requests { margin-top: 20px; padding-top: 16px; border-top: 1px solid var(--line,#e7e2d6); }
.requests-head { display:flex; justify-content:space-between; align-items:center; font-size:13px; font-weight:700; color:var(--ink,#12233a); margin-bottom:10px; }
.link-btn { background:none; border:0; color:var(--teal,#1d8f76); font:inherit; font-size:12px; font-weight:700; cursor:pointer; padding:0; }
.approve-btn { margin-left:auto; padding:8px 12px; border-radius:10px; border:0; background:var(--teal,#1d8f76); color:#fff; font:inherit; font-size:12px; font-weight:700; cursor:pointer; }
.foot { margin-top: 24px; font-size: 12px; color: var(--ink-soft,#5b6f84); }
.modal-backdrop { position:fixed; inset:0; background:rgba(18,35,58,.28); display:flex; align-items:center; justify-content:center; padding:20px; z-index:60; }
.modal { width:min(420px,100%); background:var(--card,#fff); border:1px solid var(--line,#e7e2d6); border-radius:22px; padding:22px; box-shadow:0 20px 60px rgba(0,0,0,.12); }
.modal-title { font-size:20px; font-weight:800; color:var(--ink,#12233a); }
.modal-sub { font-size:13px; color:var(--ink-soft,#5b6f84); margin:4px 0 14px; }
.field { width:100%; padding:13px 14px; border-radius:12px; border:1px solid var(--line,#d7e3dd); background:var(--paper,#f4fbf7); font:inherit; font-size:14px; color:var(--ink,#12233a); outline:none; box-sizing:border-box; }
.field:focus { border-color: var(--teal,#1d8f76); }
.error { margin-top:10px; color:#c24141; font-size:13px; }
.modal-actions { display:flex; gap:10px; margin-top:16px; }
.modal-actions .action { flex:1; }
.ask { margin-top:14px; display:inline-block; }
.ask-status { margin-top:10px; font-size:13px; color:var(--teal,#1d8f76); }
@media (prefers-reduced-motion: reduce) { .choice { transition: none; } }
</style>
