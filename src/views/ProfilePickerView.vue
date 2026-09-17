<template>
  <div class="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 sm:p-8 relative overflow-hidden">
    <!-- Ambient glowing gradients -->
    <div class="absolute -top-40 -left-40 w-96 h-96 bg-indigo-600/15 rounded-full blur-3xl pointer-events-none"></div>
    <div class="absolute -bottom-40 -right-40 w-96 h-96 bg-purple-600/15 rounded-full blur-3xl pointer-events-none"></div>

    <!-- Branding -->
    <div class="text-center mb-10 sm:mb-14 z-10">
      <div class="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-semibold uppercase tracking-wider mb-4">
        <span>🛡️</span>
        <span>Tunza Family Video</span>
      </div>
      <h1 class="text-3xl sm:text-5xl font-extrabold text-white tracking-tight mb-2">
        Who is watching?
      </h1>
      <p class="text-sm sm:text-base text-slate-400">Select your profile to start watching curated videos</p>
    </div>

    <!-- Profiles Grid (Netflix style) -->
    <div v-if="loading" class="flex items-center space-x-3 text-slate-400 py-12">
      <Loader2 class="w-6 h-6 animate-spin text-indigo-400" />
      <span>Loading household profiles...</span>
    </div>

    <div v-else class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4 sm:gap-8 max-w-4xl w-full z-10">
      <div
        v-for="profile in authStore.profiles"
        :key="profile.id"
        @click="handleProfileClick(profile)"
        class="group flex flex-col items-center cursor-pointer select-none"
      >
        <!-- Avatar card -->
        <div
          :class="[
            'w-24 h-24 sm:w-32 sm:h-32 rounded-3xl flex items-center justify-center text-4xl sm:text-5xl transition-all duration-300 transform group-hover:scale-105 group-hover:shadow-2xl relative border-2',
            profile.type === 'adult'
              ? 'bg-gradient-to-tr from-slate-900 to-indigo-950 border-indigo-500/40 group-hover:border-indigo-400 group-hover:shadow-indigo-500/25'
              : profile.age_band === '0-2'
              ? 'bg-gradient-to-tr from-rose-950/60 to-amber-950/60 border-rose-500/40 group-hover:border-rose-400 group-hover:shadow-rose-500/25'
              : profile.age_band === '13-17'
              ? 'bg-gradient-to-tr from-slate-900 to-cyan-950 border-cyan-500/40 group-hover:border-cyan-400 group-hover:shadow-cyan-500/25'
              : 'bg-gradient-to-tr from-slate-900 to-emerald-950 border-emerald-500/40 group-hover:border-emerald-400 group-hover:shadow-emerald-500/25'
          ]"
        >
          {{ profile.avatar }}

          <!-- Adult Lock Badge -->
          <span
            v-if="profile.type === 'adult'"
            class="absolute top-2 right-2 p-1.5 bg-slate-900/90 rounded-full text-slate-400 border border-slate-700/60 text-xs"
            title="Protected with adult PIN"
          >
            <Lock class="w-3.5 h-3.5 text-indigo-400" />
          </span>

          <!-- Age band badge for kids -->
          <span
            v-else-if="profile.age_band"
            class="absolute bottom-1.5 px-2 py-0.5 bg-black/70 rounded-full text-[10px] font-semibold text-slate-300 border border-slate-700/50"
          >
            {{ profile.age_band }} yrs
          </span>
        </div>

        <!-- Name -->
        <span class="mt-3 text-sm sm:text-base font-semibold text-slate-300 group-hover:text-white transition">
          {{ profile.name }}
        </span>
        <span class="text-[11px] text-slate-500 capitalize">
          {{ profile.type === 'adult' ? 'Curator (Adult)' : 'Kid Mode' }}
        </span>
      </div>
    </div>

    <!-- PIN Modal for Adult Unlock -->
    <PinModal
      v-if="showPinModal"
      :profile="selectedProfile"
      @cancel="showPinModal = false"
      @submit="verifyPinSubmission"
      @success="onPinSuccess"
    />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { Lock, Loader2 } from 'lucide-vue-next';
import { useAuthStore } from '../stores/authStore';
import PinModal from '../components/PinModal.vue';

const router = useRouter();
const authStore = useAuthStore();

const loading = ref(true);
const showPinModal = ref(false);
const selectedProfile = ref(null);

onMounted(async () => {
  await authStore.fetchProfiles();
  loading.value = false;
});

const handleProfileClick = (profile) => {
  selectedProfile.value = profile;

  if (profile.type === 'adult') {
    // Adults require PIN unlock
    showPinModal.value = true;
  } else {
    // Child profiles enter Kid Mode directly
    authStore.selectProfile(profile);
    router.push('/kid');
  }
};

const verifyPinSubmission = async ({ pin, onSuccess, onError }) => {
  try {
    const verified = await authStore.verifyAdultPin(selectedProfile.value.id, pin);
    if (verified) {
      onSuccess();
    } else {
      onError('Incorrect PIN. Please try again.');
    }
  } catch (err) {
    onError(err.message || 'Verification failed');
  }
};

const onPinSuccess = () => {
  showPinModal.value = false;
  router.push('/curator');
};
</script>
