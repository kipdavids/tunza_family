<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 overflow-y-auto animate-in fade-in duration-150">
    <div class="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl my-8">
      <!-- Header -->
      <div class="flex items-center justify-between mb-6">
        <div class="flex items-center space-x-3">
          <div class="w-10 h-10 rounded-xl bg-purple-600/20 border border-purple-500/30 flex items-center justify-center text-purple-400 text-xl">
            🧩
          </div>
          <div>
            <h3 class="text-lg font-bold text-white">Browser Extension & Mobile Setup</h3>
            <p class="text-xs text-slate-400">Send videos to Tunza directly from your browser or phone share sheet</p>
          </div>
        </div>
        <button
          @click="$emit('close')"
          class="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-full transition"
        >
          <X class="w-5 h-5" />
        </button>
      </div>

      <!-- Active / Generated Token Box -->
      <div class="mb-6 p-5 bg-slate-950 rounded-2xl border border-indigo-900/40">
        <div class="flex items-center justify-between mb-2">
          <span class="text-xs font-semibold text-indigo-400 uppercase tracking-wider">Your Tunza API Token</span>
          <button
            @click="generateNewToken"
            :disabled="generating"
            class="text-[11px] text-slate-400 hover:text-indigo-300 underline"
          >
            Generate New Token
          </button>
        </div>

        <div class="flex items-center space-x-2">
          <input
            type="text"
            readonly
            :value="currentToken"
            class="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-indigo-200 font-mono tracking-wider focus:outline-none"
          />
          <button
            @click="copyToken"
            class="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center space-x-1.5 transition shadow"
          >
            <Check v-if="copied" class="w-4 h-4 text-emerald-300" />
            <Copy v-else class="w-4 h-4" />
            <span>{{ copied ? 'Copied!' : 'Copy' }}</span>
          </button>
        </div>
        <p class="text-[11px] text-slate-500 mt-2">
          Use this token in the Tunza Browser Extension popup or your mobile shortcut.
        </p>
      </div>

      <!-- Installation Tabs -->
      <div class="mb-4">
        <div class="flex space-x-2 border-b border-slate-800 pb-2">
          <button
            v-for="tab in ['extension', 'android', 'ios']"
            :key="tab"
            @click="activeTab = tab"
            :class="[
              'px-3 py-1.5 rounded-xl text-xs font-semibold capitalize transition',
              activeTab === tab
                ? 'bg-slate-800 text-white border border-slate-700'
                : 'text-slate-400 hover:text-slate-200'
            ]"
          >
            {{ tab === 'extension' ? '💻 Chrome / Firefox' : tab === 'android' ? '📱 Android Share' : '🍏 iOS Shortcut' }}
          </button>
        </div>
      </div>

      <!-- Extension Guide -->
      <div v-if="activeTab === 'extension'" class="space-y-3 text-xs text-slate-300">
        <p class="font-medium text-white">How to install the Tunza Desktop Extension:</p>
        <ol class="list-decimal list-inside space-y-2 text-slate-300 bg-slate-950/60 p-4 rounded-2xl border border-slate-800/80">
          <li>Open <code>chrome://extensions</code> (or <code>edge://extensions</code>) in your browser.</li>
          <li>Turn on <strong>Developer mode</strong> (toggle switch in the top right).</li>
          <li>Click <strong>Load unpacked</strong> and select the <code>tunza/extension</code> folder.</li>
          <li>Click the Tunza icon in your toolbar, open <strong>Settings</strong>, and paste your API token.</li>
          <li>You can now right-click any video or link and select <strong>"Send to Tunza"</strong>!</li>
        </ol>
      </div>

      <!-- Android Guide -->
      <div v-if="activeTab === 'android'" class="space-y-3 text-xs text-slate-300">
        <p class="font-medium text-white">Android PWA Native Share Target:</p>
        <div class="bg-slate-950/60 p-4 rounded-2xl border border-slate-800/80 space-y-2">
          <p>1. Open Tunza in Chrome on your Android device.</p>
          <p>2. Tap the browser menu (three dots) and tap <strong>"Install app"</strong> or <strong>"Add to Home screen"</strong>.</p>
          <p>3. Once installed, tap <strong>Share</strong> inside the YouTube, Vimeo, or TikTok app and choose <strong>Tunza</strong>!</p>
          <p>4. Tunza will open its <strong>Quick Save</strong> screen so you can tag and assign the video in 2 taps.</p>
        </div>
      </div>

      <!-- iOS Guide -->
      <div v-if="activeTab === 'ios'" class="space-y-3 text-xs text-slate-300">
        <p class="font-medium text-white">iOS Shortcuts Share Workflow (§4.3):</p>
        <div class="bg-slate-950/60 p-4 rounded-2xl border border-slate-800/80 space-y-2">
          <p>1. Open the <strong>Shortcuts</strong> app on your iPhone or iPad.</p>
          <p>2. Create a new shortcut with <strong>"Receive URLs from Share Sheet"</strong>.</p>
          <p>3. Add action: <strong>Get Contents of URL</strong>:</p>
          <div class="bg-slate-900 p-2.5 rounded-xl font-mono text-[11px] text-indigo-300 break-all">
            POST {{ serverUrl }}/api/videos<br/>
            Headers: Authorization: Bearer {{ currentToken }}<br/>
            Request Body (JSON): { "url": Shortcut Input }
          </div>
          <p>4. Save shortcut as <strong>"Send to Tunza"</strong>. Now you can share directly from Safari or YouTube!</p>
        </div>
      </div>

      <!-- Footer -->
      <div class="mt-6 flex justify-end">
        <button
          @click="$emit('close')"
          class="py-2.5 px-5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold transition"
        >
          Done
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import { X, Copy, Check } from 'lucide-vue-next';
import { api } from '../services/api';

defineEmits(['close']);

const currentToken = ref('tunza_ext_dev_token_123');
const activeTab = ref('extension');
const copied = ref(false);
const generating = ref(false);

const serverUrl = computed(() => {
  if (typeof window !== 'undefined') {
    return window.location.origin + (window.location.pathname.includes('/tunza') ? '/tunza' : '');
  }
  return 'https://dukadash.co.ke/tunza';
});

onMounted(async () => {
  try {
    const tokens = await api.getTokens();
    if (tokens && tokens.length > 0) {
      currentToken.value = tokens[0].token;
    }
  } catch (e) {}
});

const copyToken = () => {
  navigator.clipboard.writeText(currentToken.value);
  copied.value = true;
  setTimeout(() => {
    copied.value = false;
  }, 2000);
};

const generateNewToken = async () => {
  generating.value = true;
  try {
    const res = await api.createToken('Desktop Extension Token ' + new Date().toLocaleDateString(), 'prof_david');
    currentToken.value = res.token;
    copied.value = false;
  } catch (e) {
    alert('Failed to generate token: ' + e.message);
  } finally {
    generating.value = false;
  }
};
</script>
