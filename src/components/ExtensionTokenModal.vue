<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto animate-in fade-in duration-150">
    <div
      class="w-full max-w-2xl rounded-3xl p-6 sm:p-8 shadow-2xl my-8 border transition-colors duration-300"
      :style="{
        backgroundColor: 'var(--card, #ffffff)',
        borderColor: 'var(--line, #e2e8f0)',
        color: 'var(--ink, #12233a)'
      }"
    >
      <!-- Header -->
      <div class="flex items-center justify-between mb-6">
        <div class="flex items-center space-x-3">
          <div
            class="w-10 h-10 rounded-2xl flex items-center justify-center text-xl border shadow-sm"
            :style="{
              backgroundColor: 'var(--accent-soft, rgba(29,143,118,0.12))',
              borderColor: 'var(--teal, #1d8f76)',
              color: 'var(--teal, #1d8f76)'
            }"
          >
            🧩
          </div>
          <div>
            <h3 class="text-lg font-bold" :style="{ color: 'var(--ink, #12233a)' }">
              Browser Extension &amp; Mobile Setup
            </h3>
            <p class="text-xs" :style="{ color: 'var(--ink-soft, #64748b)' }">
              Send videos to Tunza directly from your browser or phone share sheet
            </p>
          </div>
        </div>
        <button
          @click="$emit('close')"
          class="p-2 rounded-full transition hover:opacity-75"
          :style="{ color: 'var(--ink-soft, #64748b)', backgroundColor: 'var(--paper, #f8fafc)' }"
        >
          <X class="w-5 h-5" />
        </button>
      </div>

      <!-- Active / Generated Token Box -->
      <div
        class="mb-6 p-5 rounded-2xl border"
        :style="{
          backgroundColor: 'var(--paper, #f8fafc)',
          borderColor: 'var(--line, #e2e8f0)'
        }"
      >
        <div class="flex items-center justify-between mb-2">
          <span class="text-xs font-bold uppercase tracking-wider" :style="{ color: 'var(--teal, #1d8f76)' }">
            Your Tunza API Token
          </span>
          <button
            @click="generateNewToken"
            :disabled="generating"
            class="text-[11px] font-semibold hover:underline"
            :style="{ color: 'var(--teal, #1d8f76)' }"
          >
            Generate New Token
          </button>
        </div>

        <div class="flex items-center space-x-2">
          <input
            id="extension-token"
            type="text"
            readonly
            aria-label="API token"
            :value="currentToken"
            class="flex-1 rounded-xl px-3.5 py-2.5 text-xs font-mono tracking-wider outline-none border"
            :style="{
              backgroundColor: 'var(--card, #ffffff)',
              borderColor: 'var(--line, #cbd5e1)',
              color: 'var(--ink, #12233a)'
            }"
          />
          <button
            @click="copyToken"
            class="px-4 py-2.5 rounded-xl text-white text-xs font-bold flex items-center space-x-1.5 transition shadow active:scale-95"
            :style="{
              backgroundColor: 'var(--accent-primary, #1d8f76)',
              boxShadow: '0 4px 14px var(--accent-glow, rgba(29,143,118,0.3))'
            }"
          >
            <Check v-if="copied" class="w-4 h-4 text-emerald-300" />
            <Copy v-else class="w-4 h-4" />
            <span>{{ copied ? 'Copied!' : 'Copy' }}</span>
          </button>
        </div>
        <p class="text-[11px] mt-2" :style="{ color: 'var(--ink-soft, #64748b)' }">
          Use this token in the Tunza Browser Extension popup or your mobile shortcut.
        </p>
      </div>

      <!-- Installation Tabs -->
      <div class="mb-4">
        <div class="flex space-x-2 border-b pb-2" :style="{ borderColor: 'var(--line, #e2e8f0)' }">
          <button
            v-for="tab in ['extension', 'android', 'ios']"
            :key="tab"
            @click="activeTab = tab"
            :class="[
              'px-3 py-1.5 rounded-xl text-xs font-bold capitalize transition border',
              activeTab === tab ? 'shadow-xs' : 'hover:opacity-80'
            ]"
            :style="{
              backgroundColor: activeTab === tab ? 'var(--accent-soft, rgba(29,143,118,0.12))' : 'var(--paper, #f8fafc)',
              borderColor: activeTab === tab ? 'var(--teal, #1d8f76)' : 'var(--line, #e2e8f0)',
              color: activeTab === tab ? 'var(--teal, #1d8f76)' : 'var(--ink-soft, #64748b)'
            }"
          >
            {{ tab === 'extension' ? '💻 Chrome / Firefox' : tab === 'android' ? '📱 Android Share' : '🍏 iOS Shortcut' }}
          </button>
        </div>
      </div>

      <!-- Extension Guide -->
      <div v-if="activeTab === 'extension'" class="space-y-3 text-xs" :style="{ color: 'var(--ink, #12233a)' }">
        <p class="font-bold">How to install the Tunza Desktop Extension:</p>
        <ol
          class="list-decimal list-inside space-y-2 p-4 rounded-2xl border"
          :style="{
            backgroundColor: 'var(--paper, #f8fafc)',
            borderColor: 'var(--line, #e2e8f0)'
          }"
        >
          <li>Open <code>chrome://extensions</code> (or <code>edge://extensions</code>) in your browser.</li>
          <li>Turn on <strong>Developer mode</strong> (toggle switch in the top right).</li>
          <li>Click <strong>Load unpacked</strong> and select the <code>tunza/extension</code> folder.</li>
          <li>Click the Tunza icon in your toolbar, open <strong>Settings</strong>, and paste your API token.</li>
          <li>You can now right-click any video or link and select <strong>"Send to Tunza"</strong>!</li>
        </ol>
      </div>

      <!-- Android Guide -->
      <div v-if="activeTab === 'android'" class="space-y-3 text-xs" :style="{ color: 'var(--ink, #12233a)' }">
        <p class="font-bold">Android PWA Native Share Target:</p>
        <div
          class="p-4 rounded-2xl border space-y-2"
          :style="{
            backgroundColor: 'var(--paper, #f8fafc)',
            borderColor: 'var(--line, #e2e8f0)'
          }"
        >
          <p>1. Open Tunza in Chrome on your Android device.</p>
          <p>2. Tap the browser menu (three dots) and tap <strong>"Install app"</strong> or <strong>"Add to Home screen"</strong>.</p>
          <p>3. Once installed, tap <strong>Share</strong> inside the YouTube, Vimeo, or TikTok app and choose <strong>Tunza</strong>!</p>
          <p>4. Tunza will open its <strong>Quick Save</strong> screen so you can tag and assign the video in 2 taps.</p>
        </div>
      </div>

      <!-- iOS Guide -->
      <div v-if="activeTab === 'ios'" class="space-y-3 text-xs" :style="{ color: 'var(--ink, #12233a)' }">
        <p class="font-bold">iOS Shortcuts Webhook Action:</p>
        <div
          class="p-4 rounded-2xl border space-y-2"
          :style="{
            backgroundColor: 'var(--paper, #f8fafc)',
            borderColor: 'var(--line, #e2e8f0)'
          }"
        >
          <p>1. Open the Apple <strong>Shortcuts</strong> app on your iPhone or iPad.</p>
          <p>2. Create a new shortcut accepting Safari/Share URLs as input.</p>
          <p>3. Add a <strong>"Get Contents of URL"</strong> action posting JSON with your token and URL to <code>https://tunza.app/api/videos</code>.</p>
        </div>
      </div>

      <!-- Footer Actions -->
      <div class="mt-6 pt-4 border-t flex justify-end" :style="{ borderColor: 'var(--line, #e2e8f0)' }">
        <button
          @click="$emit('close')"
          class="px-5 py-2 text-xs font-bold text-white rounded-xl shadow-lg transition active:scale-95"
          :style="{
            backgroundColor: 'var(--accent-primary, #1d8f76)',
            boxShadow: '0 4px 14px var(--accent-glow, rgba(29,143,118,0.3))'
          }"
        >
          Done
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { X, Copy, Check } from 'lucide-vue-next';
import { api } from '../services/api';

defineEmits(['close']);

const currentToken = ref('');
const activeTab = ref('extension');
const copied = ref(false);
const generating = ref(false);

const loadToken = async () => {
  try {
    const tokens = await api.getTokens();
    if (tokens && tokens.length > 0) {
      currentToken.value = tokens[0].token;
    } else {
      await generateNewToken();
    }
  } catch (err) {
    console.error('Error loading token:', err);
  }
};

const generateNewToken = async () => {
  generating.value = true;
  try {
    const res = await api.createToken('Browser Extension', 'prof_guardian_default');
    currentToken.value = res.token;
  } catch (err) {
    console.error('Error generating token:', err);
  } finally {
    generating.value = false;
  }
};

const copyToken = () => {
  if (!currentToken.value) return;
  navigator.clipboard.writeText(currentToken.value).catch(() => {});
  copied.value = true;
  setTimeout(() => {
    copied.value = false;
  }, 2000);
};

onMounted(() => {
  void loadToken();
});
</script>
