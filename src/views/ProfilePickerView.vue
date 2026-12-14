<template>
  <div class="min-h-screen flex flex-col items-center justify-center p-4 sm:p-8 relative overflow-hidden select-none transition-colors duration-300" :style="{ backgroundColor: 'var(--paper)', color: 'var(--ink)' }">
    <!-- Top Navigation Bar -->
    <div class="absolute top-6 left-6 right-6 z-20 flex items-center justify-between">
      <router-link
        to="/"
        class="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors shadow"
        :style="{ backgroundColor: 'var(--card)', borderColor: 'var(--line)', color: 'var(--ink)' }"
      >
        <span>←</span>
        <span>Tunza Home</span>
      </router-link>

      <div class="flex items-center space-x-2 sm:space-x-3">
        <!-- Persistent Theme Format Selector -->
        <PalettePicker />

        <!-- Superadmin Board Link -->
        <router-link
          v-if="authStore.canAccessAdmin"
          to="/admin"
          class="inline-flex items-center space-x-1 px-3 py-1.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-xs font-bold text-amber-500 hover:bg-amber-500/30 transition shadow"
          title="Owner Superadmin Board"
        >
          <span>👑 Admin</span>
        </router-link>

        <button
          @click="openAddProfileModal"
          class="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold text-white transition shadow"
          :style="{ backgroundColor: 'var(--teal)' }"
        >
          <span>+ Add Profile</span>
        </button>

        <button
          @click="handleLogout"
          class="inline-flex items-center space-x-1 px-3 py-1.5 rounded-full text-xs font-semibold opacity-70 hover:opacity-100 transition border"
          :style="{ backgroundColor: 'var(--card)', borderColor: 'var(--line)', color: 'var(--ink)' }"
          title="Log out"
        >
          <span>Log out</span>
        </button>
      </div>
    </div>

    <!-- Branding -->
    <div class="text-center mb-8 sm:mb-12 z-10 pt-12 sm:pt-0">
      <div class="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider mb-4 border" :style="{ backgroundColor: 'var(--accent-soft)', borderColor: 'var(--line)', color: 'var(--teal)' }">
        <span>🛡️</span>
        <span>Tunza Family Video</span>
      </div>
      <h1 class="text-3xl sm:text-5xl font-extrabold tracking-tight mb-2" :style="{ color: 'var(--ink)' }">
        Who is watching?
      </h1>
      <p class="text-sm sm:text-base opacity-70" :style="{ color: 'var(--ink-soft)' }">Select your profile to start watching curated videos</p>
    </div>

    <!-- Loading State -->
    <div v-if="loading" class="flex items-center space-x-3 py-12 z-10 opacity-70">
      <Loader2 class="w-6 h-6 animate-spin text-teal-500" />
      <span>Loading household profiles...</span>
    </div>

    <!-- Empty State: No profiles yet -->
    <div v-else-if="authStore.profiles.length === 0" class="max-w-md w-full border rounded-3xl p-6 sm:p-8 text-center z-10 shadow-2xl" :style="{ backgroundColor: 'var(--card)', borderColor: 'var(--line)' }">
      <div class="text-5xl mb-4">🏡</div>
      <h3 class="text-xl font-bold mb-2">Welcome to Tunza!</h3>
      <p class="text-sm opacity-70 mb-6">
        Let's add your first profile. You can create a child profile calibrated to their age, or enter parent curator mode.
      </p>

      <div class="flex flex-col space-y-3">
        <button
          @click="openAddProfileModal"
          class="w-full py-3 px-4 rounded-2xl text-white font-bold text-sm shadow-lg transition flex items-center justify-center space-x-2"
          :style="{ backgroundColor: 'var(--teal)' }"
        >
          <span>👶</span>
          <span>Add Child Profile</span>
        </button>

        <button
          @click="handleQuickCuratorSetup"
          class="w-full py-3 px-4 rounded-2xl border font-bold text-sm transition flex items-center justify-center space-x-2"
          :style="{ backgroundColor: 'var(--paper)', borderColor: 'var(--line)', color: 'var(--ink)' }"
        >
          <span>🛡️</span>
          <span>Enter Curator Control Center</span>
        </button>
      </div>
    </div>

    <!-- Profiles Grid (Matching Simulator Profile Switcher Style) -->
    <div v-else class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-8 max-w-4xl w-full z-10">
      <div
        v-for="profile in authStore.profiles"
        :key="profile.id"
        @click="handleProfileClick(profile)"
        class="group flex flex-col items-center cursor-pointer select-none"
      >
        <!-- Avatar card -->
        <div
          class="w-24 h-24 sm:w-32 sm:h-32 rounded-3xl flex items-center justify-center text-4xl sm:text-5xl transition-all duration-300 transform group-hover:scale-105 group-hover:shadow-2xl relative border-2"
          :style="{
            backgroundColor: 'var(--card)',
            borderColor: 'var(--line)',
            boxShadow: '0 8px 24px rgba(0,0,0,0.06)'
          }"
        >
          {{ profile.avatar }}

          <!-- Adult Lock Badge -->
          <span
            v-if="profile.type === 'adult'"
            class="absolute top-2 right-2 p-1.5 rounded-full border text-xs"
            :style="{ backgroundColor: 'var(--paper)', borderColor: 'var(--line)', color: 'var(--teal)' }"
            title="Protected with adult PIN"
          >
            <Lock class="w-3.5 h-3.5" />
          </span>

          <!-- Age band badge for kids -->
          <span
            v-else-if="profile.age_band"
            class="absolute -bottom-2 px-2.5 py-0.5 rounded-full text-[10px] font-bold shadow-md border whitespace-nowrap"
            :style="{ backgroundColor: 'var(--teal)', borderColor: 'var(--teal)', color: '#fff' }"
          >
            {{ formatAgeBandLabel(profile.age_band) }}
          </span>
        </div>

        <!-- Name -->
        <span class="mt-4 text-sm sm:text-base font-semibold opacity-90 group-hover:opacity-100 group-hover:text-teal-500 transition" :style="{ color: 'var(--ink)' }">
          {{ profile.name }}
        </span>
        <span class="text-[11px] text-[#5f8778] capitalize">
          {{ profile.type === 'adult' ? 'Curator (PIN Locked)' : 'Kid Mode Stream' }}
        </span>
        <button
          v-if="profile.type === 'adult'"
          type="button"
          class="mt-1.5 text-[10px] font-bold px-2.5 py-1 rounded-full border transition hover:opacity-80"
          :style="{ borderColor: 'var(--line)', color: 'var(--teal)', backgroundColor: 'var(--card)' }"
          @click.stop="handleAdultWatch(profile)"
        >
          ▶ Watch mode
        </button>
      </div>

      <!-- Add Profile Tile -->
      <div
        @click="openAddProfileModal"
        class="group flex flex-col items-center cursor-pointer select-none"
      >
        <div class="w-24 h-24 sm:w-32 sm:h-32 rounded-3xl flex items-center justify-center text-3xl sm:text-4xl transition-all duration-300 transform group-hover:scale-105 bg-[#0a241c]/60 border-2 border-dashed border-[#1b4a38] hover:border-[#4dd0b1] text-[#5f8778] hover:text-[#4dd0b1]">
          +
        </div>
        <span class="mt-3 text-sm sm:text-base font-semibold text-[#8fb0a3] group-hover:text-white transition">
          Add Profile
        </span>
        <span class="text-[11px] text-[#5f8778]">
          New profile
        </span>
      </div>
    </div>

    <!-- PIN Modal for Adult Unlock -->
    <PinModal
      v-if="showPinModal"
      :profile="selectedProfile"
      :loading="pinLoading"
      :error-message="pinErrorMessage"
      @cancel="closePinModal"
      @submit="verifyPinSubmission"
      @success="onPinSuccess"
    />

    <!-- Quick Add Profile Modal -->
    <div v-if="showAddModal" class="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div class="w-full max-w-md bg-[#0a241c] border border-[#123528] rounded-3xl p-6 sm:p-8 shadow-2xl relative">
        <button
          @click="showAddModal = false"
          class="absolute top-5 right-5 text-[#8fb0a3] hover:text-white text-xl"
        >
          ✕
        </button>

        <h3 class="text-xl font-bold text-white mb-1">Add Family Profile</h3>
        <p class="text-xs text-[#8fb0a3] mb-5">Create a safe profile for your child or a guardian</p>

        <form @submit.prevent="submitCreateProfile" class="space-y-4">
          <div>
            <label for="new-profile-name" class="block text-xs font-semibold text-[#bfd4cc] mb-1.5">Profile Name</label>
            <input
              id="new-profile-name"
              v-model="newProfileForm.name"
              type="text"
              placeholder="e.g. Maya, David, Liam"
              required
              class="w-full bg-[#061a14] border border-[#1b4a38] rounded-xl px-3.5 py-2.5 text-sm text-white focus:border-[#25a386] outline-none"
            />
          </div>

          <div>
            <span class="block text-xs font-semibold text-[#bfd4cc] mb-1.5">Profile Type</span>
            <div class="grid grid-cols-2 gap-2">
              <button v-if="false"
                type="button"
                @click="newProfileForm.type = 'child'"
                :class="[
                  'py-2 px-3 rounded-xl text-xs font-semibold border text-center transition',
                  newProfileForm.type === 'child'
                    ? 'bg-[#1d8f76]/30 border-[#25a386] text-white'
                    : 'bg-[#061a14] border-[#123528] text-[#8fb0a3] hover:border-[#1b4a38]'
                ]"
              >
                👶 Child (Kid Mode)
              </button>
              <button v-if="false"
                type="button"
                @click="newProfileForm.type = 'adult'"
                :class="[
                  'py-2 px-3 rounded-xl text-xs font-semibold border text-center transition',
                  newProfileForm.type === 'adult'
                    ? 'bg-[#1d8f76]/30 border-[#25a386] text-white'
                    : 'bg-[#061a14] border-[#123528] text-[#8fb0a3] hover:border-[#1b4a38]'
                ]"
              >
                🛡️ Adult (Curator)
              </button>
            </div>
          </div>

          <!-- Child Age Band -->
          <div v-if="newProfileForm.type === 'child'">
            <label for="new-profile-age" class="block text-xs font-semibold text-[#bfd4cc] mb-1.5">Age Band</label>
            <select
              id="new-profile-age"
              v-model="newProfileForm.age_band"
              class="w-full bg-[#061a14] border border-[#1b4a38] rounded-xl px-3.5 py-2.5 text-sm text-white focus:border-[#25a386] outline-none"
            >
              <option value="0-4">0–4 yrs (Toddler)</option>
              <option value="5-8">5–8 yrs (Early Reader)</option>
              <option value="9-12">9–12 yrs (Tween Explorer)</option>
              <option value="13+">13+ yrs (Teen Academy)</option>
            </select>
          </div>

          <!-- Child username + password -->
          <div v-if="newProfileForm.type === 'child'">
            <label for="new-profile-username" class="block text-xs font-semibold text-[#bfd4cc] mb-1.5">Kid username</label>
            <input
              id="new-profile-username"
              v-model="newProfileForm.username"
              type="text"
              placeholder="e.g. amani"
              required
              class="w-full bg-[#061a14] border border-[#1b4a38] rounded-xl px-3.5 py-2.5 text-sm text-white focus:border-[#25a386] outline-none"
            />
          </div>
          <div v-if="newProfileForm.type === 'child'">
            <label for="new-profile-password" class="block text-xs font-semibold text-[#bfd4cc] mb-1.5">Kid password (set by parent)</label>
            <input
              id="new-profile-password"
              v-model="newProfileForm.password"
              type="password"
              placeholder="Set a password for this child"
              required
              class="w-full bg-[#061a14] border border-[#1b4a38] rounded-xl px-3.5 py-2.5 text-sm text-white focus:border-[#25a386] outline-none"
            />
            <p class="mt-1 text-[10px] text-[#8fb0a3]">The child will use this username + password to sign in. If they forget, they can ask you to approve.</p>
          </div>
          <div v-if="newProfileForm.type === 'child'">
            <label for="new-profile-tags" class="block text-xs font-semibold text-[#bfd4cc] mb-1.5">Interests and tags</label>
            <input id="new-profile-tags" v-model="newProfileForm.tags" type="text" placeholder="science, animals, music" class="w-full bg-[#061a14] border border-[#1b4a38] rounded-xl px-3.5 py-2.5 text-sm text-white outline-none" />
            <p class="mt-1 text-[10px] text-[#8fb0a3]">These tags help choose videos for this child.</p>
          </div>

          <!-- Adult PIN -->
          <div v-if="false && newProfileForm.type === 'adult'">
            <label for="new-profile-pin" class="block text-xs font-semibold text-[#bfd4cc] mb-1.5">4-Digit PIN</label>
            <input
              id="new-profile-pin"
              v-model="newProfileForm.pin"
              type="password"
              maxlength="4"
              pattern="[0-9]{4}"
              placeholder="e.g. 1234"
              required
              class="w-full bg-[#061a14] border border-[#1b4a38] rounded-xl px-3.5 py-2.5 text-sm text-white focus:border-[#25a386] outline-none"
            />
          </div>

          <!-- Avatar Emoji Selector -->
          <div>
            <span class="block text-xs font-semibold text-[#bfd4cc] mb-1.5">Choose Avatar</span>
            <div class="flex flex-wrap gap-2">
              <button
                type="button"
                v-for="em in avatarList"
                :key="em"
                @click="newProfileForm.avatar = em"
                :class="[
                  'w-9 h-9 rounded-xl flex items-center justify-center text-lg border transition',
                  newProfileForm.avatar === em
                    ? 'bg-[#1d8f76]/30 border-[#4dd0b1] scale-110 shadow'
                    : 'bg-[#061a14] border-[#123528] hover:border-[#1b4a38]'
                ]"
              >
                {{ em }}
              </button>
            </div>
          </div>

          <div v-if="createError" class="p-2.5 bg-rose-950/60 border border-rose-800 rounded-xl text-rose-300 text-xs">
            {{ createError }}
          </div>

          <button
            type="submit"
            :disabled="isCreating"
            class="w-full py-3 rounded-xl bg-[#1d8f76] hover:bg-[#25a386] text-white font-bold text-sm shadow-lg shadow-[#1d8f76]/30 transition"
          >
            <span v-if="isCreating">Creating Profile...</span>
            <span v-else>Save Profile</span>
          </button>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { Lock, Loader2 } from 'lucide-vue-next';
import { useAuthStore } from '../stores/authStore';
import PinModal from '../components/PinModal.vue';
import PalettePicker from '../components/PalettePicker.vue';

const router = useRouter();
const authStore = useAuthStore();

const loading = ref(true);
const showPinModal = ref(false);
const postAuthDestination = ref('/curator');
const pinLoading = ref(false);
const pinErrorMessage = ref('');
const selectedProfile = ref(null);

const showAddModal = ref(false);
const isCreating = ref(false);
const createError = ref('');

const avatarList = ['🦁', '🚀', '🐼', '🐬', '🌟', '🎨', '🦄', '🦖', '🛡️', '👨‍💻'];

const newProfileForm = ref({
  name: '',
  type: 'child',
  age_band: '5-8',
  avatar: '🦁',
  pin: '1234',
  tags: ''
});

const formatAgeBandLabel = (band) => {
  if (['0-2', '0-4'].includes(band)) return '👶 0–4 yrs (Toddler)';
  if (['3-5', '5-8'].includes(band)) return '🎈 5–8 yrs (Kid)';
  if (['6-9', '9-12'].includes(band)) return '🚀 9–12 yrs (Tween)';
  if (['13-17', '13+'].includes(band)) return '⚡ 13+ yrs (Teen)';
  return band ? `${band} yrs` : 'Kids';
};

onMounted(async () => {
  await authStore.fetchProfiles();
  loading.value = false;
});

const closePinModal = () => {
  showPinModal.value = false;
  pinErrorMessage.value = '';
  pinLoading.value = false;
};

const handleProfileClick = (profile) => {
  selectedProfile.value = profile;
  pinErrorMessage.value = '';
  postAuthDestination.value = '/curator';

  if (profile.type === 'adult') {
    authStore.selectProfile(profile);
    authStore.isCuratorUnlocked = true;
    sessionStorage.setItem('tunza_curator_unlocked', 'true');
    router.push(authStore.canAccessAdmin ? '/admin' : '/curator');
  } else {
    // Child profiles enter Kid Mode directly
    authStore.selectProfile(profile);
    router.push('/kid');
  }
};

/** Adult profile → the parent watch view (same PIN gate as the curator). */
const handleAdultWatch = (profile) => {
  selectedProfile.value = profile;
  pinErrorMessage.value = '';
  postAuthDestination.value = '/adult';
  authStore.selectProfile(profile);
  authStore.isCuratorUnlocked = true;
  sessionStorage.setItem('tunza_curator_unlocked', 'true');
  router.push('/adult');
};

const verifyPinSubmission = async (input) => {
  const pin = typeof input === 'object' && input !== null ? input.pin : input;
  pinLoading.value = true;
  pinErrorMessage.value = '';

  try {
    const verified = await authStore.verifyAdultPin(selectedProfile.value.id, pin);
    if (verified) {
      showPinModal.value = false;
      onPinSuccess();
    } else {
      pinErrorMessage.value = 'Incorrect PIN. Please try again.';
      if (typeof input === 'object' && input?.onError) {
        input.onError(pinErrorMessage.value);
      }
    }
  } catch (err) {
    pinErrorMessage.value = err.response?.data?.error || err.message || 'Verification failed';
    if (typeof input === 'object' && input?.onError) {
      input.onError(pinErrorMessage.value);
    }
  } finally {
    pinLoading.value = false;
  }
};

const onPinSuccess = () => {
  showPinModal.value = false;
  router.push(postAuthDestination.value || '/curator');
};

const openAddProfileModal = () => {
  createError.value = '';
  newProfileForm.value = {
    name: '',
    type: 'child',
    age_band: '5-8',
    avatar: '🦁',
    pin: '1234',
    tags: ''
  };
  showAddModal.value = true;
};

const submitCreateProfile = async () => {
  if (!newProfileForm.value.name) return;
  isCreating.value = true;
  createError.value = '';
  try {
    await authStore.addProfile({
      name: newProfileForm.value.name,
      avatar: newProfileForm.value.avatar,
      type: 'child',
      age_band: newProfileForm.value.type === 'child' ? newProfileForm.value.age_band : 'all',
      pin: newProfileForm.value.type === 'adult' ? newProfileForm.value.pin : '',
      username: newProfileForm.value.type === 'child' ? newProfileForm.value.username : null,
      password: newProfileForm.value.password,
      preferences: { tags: (newProfileForm.value.tags || '').split(',').map(tag => tag.trim().toLowerCase()).filter(Boolean) }
    });
    showAddModal.value = false;
  } catch (err) {
    createError.value = err.message || 'Failed to create profile';
  } finally {
    isCreating.value = false;
  }
};

const handleQuickCuratorSetup = async () => {
  try {
    await authStore.addProfile({
      name: authStore.user?.name || 'Parent Guardian',
      avatar: '🛡️',
      type: 'adult',
      age_band: 'all',
      pin: '1234'
    });
    router.push('/curator');
  } catch (err) {
    router.push('/curator');
  }
};

const handleLogout = () => {
  authStore.logout();
  router.push('/');
};
</script>
