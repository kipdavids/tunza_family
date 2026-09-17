<template>
  <div v-if="video" class="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-md p-2 sm:p-6 animate-in fade-in duration-200">
    <!-- Top Action Bar -->
    <div class="absolute top-3 left-4 right-4 flex items-center justify-between z-10">
      <div class="flex items-center space-x-3 bg-slate-900/80 px-4 py-2 rounded-full border border-slate-700/50 backdrop-blur max-w-[70%]">
        <span class="text-xl">{{ video.platform === 'youtube' ? '▶️' : video.platform === 'vimeo' ? '🌀' : '🎬' }}</span>
        <h3 class="text-sm sm:text-base font-semibold text-white truncate">{{ video.title }}</h3>
        <span v-if="video.author" class="text-xs text-slate-400 hidden md:inline">by {{ video.author }}</span>
      </div>

      <div class="flex items-center space-x-2">
        <!-- Loop button (especially helpful for baby/toddler mode) -->
        <button
          @click="toggleLoop"
          :class="[
            'px-3 py-2 rounded-full text-xs font-medium border flex items-center space-x-1.5 transition-all',
            isLooping ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-600/30' : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-700'
          ]"
          title="Loop Video"
        >
          <RotateCcw class="w-4 h-4" />
          <span class="hidden sm:inline">Loop</span>
        </button>

        <!-- Close button -->
        <button
          @click="$emit('close')"
          class="p-2.5 rounded-full bg-slate-800/90 border border-slate-700 text-slate-200 hover:bg-rose-600 hover:text-white transition-all shadow-lg"
          title="Close Player"
        >
          <X class="w-5 h-5" />
        </button>
      </div>
    </div>

    <!-- Main Player Frame -->
    <div class="w-full max-w-5xl aspect-video bg-black rounded-2xl overflow-hidden shadow-2xl border border-slate-800 relative flex items-center justify-center">
      <!-- YouTube Embed -->
      <iframe
        v-if="video.platform === 'youtube'"
        :key="embedSrc"
        :src="embedSrc"
        class="w-full h-full border-0"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowfullscreen
      ></iframe>

      <!-- Vimeo Embed -->
      <iframe
        v-else-if="video.platform === 'vimeo'"
        :key="embedSrc"
        :src="embedSrc"
        class="w-full h-full border-0"
        allow="autoplay; fullscreen; picture-in-picture"
        allowfullscreen
      ></iframe>

      <!-- TikTok / Generic Iframe -->
      <iframe
        v-else
        :key="embedSrc"
        :src="embedSrc"
        class="w-full h-full border-0"
        allowfullscreen
      ></iframe>
    </div>

    <!-- Bottom Playback Navigation Bar -->
    <div class="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center space-x-4 bg-slate-900/90 px-6 py-3 rounded-full border border-slate-800/80 backdrop-blur shadow-xl">
      <button
        @click="$emit('prev')"
        class="p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-full transition flex items-center space-x-1"
        title="Previous Video"
      >
        <SkipBack class="w-5 h-5" />
        <span class="text-xs hidden sm:inline">Previous</span>
      </button>

      <span class="w-px h-5 bg-slate-700"></span>

      <button
        @click="$emit('next')"
        class="p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-full transition flex items-center space-x-1"
        title="Next Video"
      >
        <span class="text-xs hidden sm:inline">Next</span>
        <SkipForward class="w-5 h-5" />
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';
import { X, RotateCcw, SkipBack, SkipForward } from 'lucide-vue-next';
import { providerRegistry } from '../services/providers/ProviderRegistry';

const props = defineProps({
  video: {
    type: Object,
    default: null
  }
});

defineEmits(['close', 'next', 'prev']);

const isLooping = ref(false);

const toggleLoop = () => {
  isLooping.value = !isLooping.value;
};

const embedSrc = computed(() => {
  if (!props.video) return '';
  const provider = providerRegistry.getProviderForUrl(props.video.source_url || '');
  return provider.getEmbedUrl(props.video.platform_video_id, {
    autoplay: true,
    loop: isLooping.value
  });
});
</script>
