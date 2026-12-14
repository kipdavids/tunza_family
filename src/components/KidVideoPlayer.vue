<template>
  <dialog
    ref="dialogRef"
    class="kid-player-dialog"
    :class="{ dark, 'faux-fullscreen': fauxFullscreen }"
    aria-labelledby="kid-player-title"
    @cancel.prevent="close"
    @click="onBackdropClick"
  >
    <div class="kid-player-shell">
      <header class="kid-player-bar">
        <button class="kid-player-close" @click="close" aria-label="Close" title="Close">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M18 6L6 18M6 18L18 6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>
        </button>

        <details class="kid-player-title-details">
          <summary id="kid-player-title" class="kid-player-title">{{ video?.title }}</summary>
          <div class="kid-player-meta">
            <span>{{ video?.author || 'Curated' }}</span>
          </div>
        </details>

        <button class="kid-player-fullscreen" @click="toggleFullscreen" aria-label="Fullscreen" title="Fullscreen">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </button>
      </header>

      <div ref="playerFrame" class="kid-player-frame">
        <div v-if="playerError" class="kid-player-error" role="alert">{{ playerError }}</div>
        <div v-if="isYouTube" :key="video?.id || 'yt'" ref="ytTarget" class="kid-yt-target"></div>
        <iframe
          v-else-if="embedSrc"
          ref="iframeRef"
          :key="embedSrc"
          :src="embedSrc"
          class="kid-player-iframe"
          title="Curated video player"
          allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
          :sandbox="video?.platform === 'facebook' ? 'allow-scripts allow-same-origin allow-presentation' : null"
          allowfullscreen
          webkitallowfullscreen
          mozallowfullscreen
          playsinline
          @load="onFrameLoad"
        ></iframe>
        <button
          v-if="isYouTube || embedSrc"
          class="kid-player-shield"
          :class="{ paused }"
          type="button"
          :aria-label="paused ? 'Play' : 'Pause'"
          @click="togglePlayback"
        ></button>
        <div
          v-if="isYouTube"
          class="kid-seek"
          role="slider"
          :aria-valuemin="0"
          :aria-valuemax="Math.max(1, Math.floor(duration))"
          :aria-valuenow="Math.floor(currentTime)"
          aria-label="Video position"
        >
          <div
            class="kid-seek-track"
            @pointerdown.stop.prevent="onSeekStart"
            @pointermove.stop.prevent="onSeekMove"
            @pointerup.stop.prevent="onSeekEnd"
            @pointercancel.stop.prevent="onSeekEnd"
          >
            <div class="kid-seek-fill" :style="{ width: progressPercent + '%' }"></div>
            <div class="kid-seek-knob" :style="{ left: progressPercent + '%' }"></div>
          </div>
          <span class="kid-seek-time">{{ formatTime(currentTime) }} / {{ formatTime(duration) }}</span>
        </div>
        <div v-else-if="!isYouTube && !embedSrc" class="kid-player-empty">Can't play this video.</div>

        <!-- Adult watch mode: optional screen lock switch, pinned to the same
             top-centre spot the kid padlock occupies. -->
        <div v-if="lockOptional" class="kid-lock-switch" :class="{ on: lockOn }">
          <span class="kid-lock-switch-label">Screen lock</span>
          <button
            type="button"
            role="switch"
            class="kid-lock-switch-track"
            :aria-checked="lockOn"
            aria-label="Toggle screen lock"
            @click="toggleLock"
          >
            <span class="kid-lock-switch-knob"></span>
          </button>
        </div>

        <!-- Adult watch mode: volume (YouTube only) -->
        <div v-if="showVolume && isYouTube" class="kid-volume">
          <button class="kid-volume-btn" type="button" :aria-label="volume === 0 ? 'Unmute' : 'Mute'" @click="toggleMute">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/>
              <template v-if="volume > 0">
                <path d="M16.5 8.5a5 5 0 0 1 0 7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                <path d="M19 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
              </template>
              <template v-else>
                <path d="M16 9l5 5M21 9l-5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
              </template>
            </svg>
          </button>
          <input
            class="kid-volume-range"
            type="range"
            min="0"
            max="100"
            step="1"
            v-model.number="volume"
            @input="applyVolume"
            aria-label="Volume"
          />
        </div>

        <!-- Leave fullscreen (the header is not rendered while the frame itself
             is the fullscreen element, so the control has to live in here). -->
        <button
          v-if="fullscreen"
          class="kid-player-exitfs"
          type="button"
          aria-label="Exit fullscreen"
          title="Exit fullscreen"
          @click="toggleFullscreen"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </button>

        <!-- Single, always-enabled lock. It lives inside the frame, which is the
             element that gets fullscreened, so it renders in both normal and
             fullscreen playback without depending on fullscreenchange timing. -->
        <KidScreenLock :idle-seconds="lockSeconds" :enabled="isPlaying && (!lockOptional || lockOn)" />
      </div>

      <nav class="kid-player-nav" aria-label="More videos">
        <button class="kid-player-navbtn" :disabled="!hasPrev" @click="emit('prev')">Prev</button>
        <button class="kid-player-navbtn primary" @click="emit('next')">Next</button>
      </nav>
    </div>
  </dialog>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue';
import KidScreenLock from './KidScreenLock.vue';
import { useAuthStore } from '../stores/authStore';
import { api } from '../services/api';

const props = defineProps({
  video: { type: Object, default: null },
  dark: { type: Boolean, default: false },
  /** Idle seconds before auto-lock (parent-controlled, passed down from feed). */
  lockSeconds: { type: Number, default: 3 },
  /** Adult watch mode: show an on/off switch instead of always arming the lock. */
  lockOptional: { type: Boolean, default: false },
  /** Initial lock state for adult watch mode (v-model:lock-enabled). */
  lockEnabled: { type: Boolean, default: true },
  /** Adult watch mode: show the volume slider (YouTube playback only). */
  showVolume: { type: Boolean, default: false }
});
const emit = defineEmits(['close', 'next', 'prev', 'update:lockEnabled']);

const dialogRef = ref(null);
const isFullscreen = ref(false);   // native Fullscreen API is active
const fauxFullscreen = ref(false); // in-page fullscreen (iOS / unsupported browsers)
const fullscreen = computed(() => isFullscreen.value || fauxFullscreen.value);
const playerFrame = ref(null);
const ytTarget = ref(null);
const iframeRef = ref(null);
let prevBodyOverflow = '';
let ytPlayer = null;
let progressTimer = null;
let apiPromise = null;
const paused = ref(true);
const isPlaying = ref(false); // true only while the video is actually playing
const playerError = ref('');
const lockOn = ref(props.lockEnabled);
const volume = ref(100);
const currentTime = ref(0);
const duration = ref(0);
const seeking = ref(false);
const progressPercent = computed(() => duration.value > 0 ? Math.min(100, (currentTime.value / duration.value) * 100) : 0);

// ── Watch-time ledger ───────────────────────────────────────────────────────
// Counts 5-second ticks while the video plays and writes them to the API in
// batches, so reports and screen-time limits have real data. Failures are
// silent: watching must never be blocked by reporting.
const authStore = useAuthStore();
let watchSeconds = 0;
let watchVideo = null;
let watchStartedAt = new Date().toISOString();
let watchTimer = null;

function flushWatchTime() {
  const seconds = Math.round(watchSeconds);
  const video = watchVideo;
  watchSeconds = 0;
  watchVideo = null;
  if (seconds < 5 || !video) return;
  api.addWatchEvent({
    profile_id: authStore.activeProfile?.id,
    video_id: video.id,
    video_title: video.title,
    category_tags: Array.isArray(video.category_tags) ? video.category_tags : [],
    seconds,
    started_at: watchStartedAt
  }).catch(() => {});
  watchStartedAt = new Date().toISOString();
}

function startWatchTimer() {
  if (watchTimer) return;
  if (!watchVideo) watchVideo = props.video;
  watchTimer = setInterval(() => {
    watchSeconds += 5;
    // Flush every five minutes so a long video is never lost.
    if (watchSeconds >= 300) flushWatchTime();
  }, 5000);
}

function stopWatchTimer() {
  if (watchTimer) { clearInterval(watchTimer); watchTimer = null; }
  flushWatchTime();
}

watch(isPlaying, (playing) => {
  if (playing) startWatchTimer();
  else stopWatchTimer();
});

const hasPrev = computed(() => true);

function youtubeId(video) {
  if (!video) return '';
  if (video.platform_video_id && video.platform === 'youtube') return String(video.platform_video_id);
  const url = String(video.source_url || video.url || '');
  const match = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/i);
  return match ? match[1] : (video.platform_video_id ? String(video.platform_video_id) : '');
}

const isYouTube = computed(() => {
  const v = props.video;
  if (!v) return false;
  return v.platform === 'youtube' || (!v.platform && v.platform_video_id) || /youtube|youtu\.be/.test(String(v.source_url || v.url || ''));
});

const isFacebook = computed(() => {
  const v = props.video;
  if (!v) return false;
  if (v.platform === 'facebook') return true;
  return /facebook|fb\.watch/.test(String(v.source_url || v.url || ''));
});

const fbEmbedSrc = (autoplay = true) => {
  const v = props.video;
  const id = v?.platform_video_id || facebookIdFromUrl(v?.source_url || v?.url || '');
  if (!id) return '';
  const href = /\/reel\//i.test(String(v?.source_url || ''))
    ? `https://www.facebook.com/reel/${id}`
    : `https://www.facebook.com/video.php?v=${id}`;
  const a = autoplay ? '1' : '0';
  // Keep this in sync with the curator player (FacebookProvider.getEmbedUrl):
  // plugins/video.php?...&autoplay=1&width=640
  return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(href)}&autoplay=${a}&width=640`;
};

const embedSrc = computed(() => {
  const v = props.video;
  if (!v || isYouTube.value) return '';
  if (v.platform === 'vimeo') return `https://player.vimeo.com/video/${v.platform_video_id || ''}?autoplay=1&dnt=1`;
  if (isFacebook.value) {
    const id = v.platform_video_id || facebookIdFromUrl(v.source_url || v.url || '');
    if (!id) return '';
    return fbEmbedSrc();
  }
  return v.source_url || v.url || '';
});
function facebookIdFromUrl(url) {
  const match = String(url || '').match(/(?:\/reel\/|\/videos\/|video\.php\?v=|[?&]v=)(\d{6,})/i);
  return match ? match[1] : '';
}

function toggleLock() {
  lockOn.value = !lockOn.value;
  emit('update:lockEnabled', lockOn.value);
}

function applyVolume() {
  if (!ytPlayer || typeof ytPlayer.setVolume !== 'function') return;
  try { ytPlayer.setVolume(Number(volume.value) || 0); } catch (_) {}
}

function toggleMute() {
  volume.value = volume.value > 0 ? 0 : 100;
  applyVolume();
}

function close() { stopWatchTimer(); void leaveFullscreen(); emit('close'); }

function targetOrigin() {
  // Never use '*': derive the origin from the actual embed, falling back to
  // YouTube's origin for the IFrame API player (which has no iframe ref).
  try {
    const src = iframeRef.value?.src || embedSrc.value;
    if (src) return new URL(src).origin;
  } catch (_) {}
  return 'https://www.youtube.com';
}

function sendRaw(payload) {
  try { iframeRef.value?.contentWindow?.postMessage(payload, targetOrigin()); } catch (_) {}
}
function sendPlayerCommand(func, args = []) {
  sendRaw(JSON.stringify({ event: 'command', func, args }));
}

function formatTime(seconds) {
  const s = Math.max(0, Math.floor(Number(seconds) || 0));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}

function loadYouTubeApi() {
  if (apiPromise) return apiPromise;
  apiPromise = new Promise((resolve) => {
    let poll;
    let timeout;
    const ready = () => {
      clearInterval(poll);
      clearTimeout(timeout);
      resolve(window.YT || null);
    };
    if (window.YT && window.YT.Player) { ready(); return; }
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { if (typeof prev === 'function') prev(); ready(); };
    if (!document.getElementById('tunza-yt-iframe-api')) {
      const tag = document.createElement('script');
      tag.id = 'tunza-yt-iframe-api';
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      tag.onerror = ready;
      document.head.appendChild(tag);
    }
    poll = setInterval(() => { if (window.YT && window.YT.Player) ready(); }, 100);
    timeout = setTimeout(ready, 15000);
  });
  return apiPromise;
}

function stopProgressTracker() { if (progressTimer) { clearInterval(progressTimer); progressTimer = null; } }
function startProgressTracker() {
  stopProgressTracker();
  progressTimer = setInterval(() => {
    try {
      if (ytPlayer && typeof ytPlayer.getCurrentTime === 'function') currentTime.value = ytPlayer.getCurrentTime() || 0;
      if (ytPlayer && typeof ytPlayer.getDuration === 'function') {
        const d = ytPlayer.getDuration() || 0;
        if (d > 0) duration.value = d;
      }
    } catch (_) {}
  }, 400);
}

function cleanupYouTube() {
  stopProgressTracker();
  if (ytPlayer && typeof ytPlayer.destroy === 'function') { try { ytPlayer.destroy(); } catch (_) {} }
  ytPlayer = null;
}

async function initYouTubePlayer() {
  if (!isYouTube.value) return;
  playerError.value = '';
  const id = youtubeId(props.video);
  if (!id) return;
  cleanupYouTube();
  await nextTick();
  if (!ytTarget.value) return;
  const YT = await loadYouTubeApi();
  if (!YT || !isYouTube.value || !ytTarget.value) {
    if (!YT) playerError.value = 'The video player could not load. Check your connection and try again.';
    return;
  }
  try {
    ytPlayer = new YT.Player(ytTarget.value, {
      videoId: id,
      width: '100%',
      height: '100%',
      playerVars: {
        autoplay: 1,
        controls: 0,
        rel: 0,
        modestbranding: 1,
        playsinline: 1,
        iv_load_policy: 3,
        disablekb: 1,
        fs: 0,
        origin: window.location.origin
      },
      events: {
        onReady: (e) => {
          try {
            duration.value = e.target.getDuration() || 0;
            e.target.setVolume(Number(volume.value) || 0);
            e.target.playVideo();
          } catch (_) {}
        },
        onStateChange: (e) => {
          const state = e.data;
          paused.value = state === 2 || state === 0;
          // YT states: 1 = playing, 3 = buffering, 2 = paused, 0 = ended.
          isPlaying.value = state === 1 || state === 3;
          if (state === 1) playerError.value = '';
        },
        onError: (e) => {
          paused.value = true;
          isPlaying.value = false;
          playerError.value = e.data === 101 || e.data === 150
            ? 'This video does not allow playback here. Ask a parent to choose another video.'
            : 'This video could not be played. Try again or ask a parent to choose another video.';
        }
      }
    });
  } catch (err) {
    console.warn('YouTube player init failed', err);
  }
  startProgressTracker();
}

function onFrameLoad() {
  paused.value = true;
  isPlaying.value = false;
  currentTime.value = 0;
  duration.value = 0;
}

function seekFromEvent(event) {
  const track = event.currentTarget;
  if (!track || !duration.value) return;
  const rect = track.getBoundingClientRect();
  const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
  const target = Math.floor(ratio * duration.value);
  currentTime.value = target;
  if (ytPlayer && typeof ytPlayer.seekTo === 'function') {
    try { ytPlayer.seekTo(target, true); return; } catch (_) {}
  }
  sendPlayerCommand('seekTo', [target, true]);
}
function onSeekStart(event) { seeking.value = true; event.currentTarget.setPointerCapture?.(event.pointerId); seekFromEvent(event); }
function onSeekMove(event) { if (seeking.value) seekFromEvent(event); }
function onSeekEnd(event) { seeking.value = false; try { event.currentTarget.releasePointerCapture?.(event.pointerId); } catch (_) {} }

function togglePlayback() {
  playerError.value = '';
  paused.value = !paused.value;
  isPlaying.value = !paused.value;
  if (ytPlayer) {
    try { paused.value ? ytPlayer.pauseVideo() : ytPlayer.playVideo(); return; } catch (_) {}
  }
  if (isFacebook.value) {
    // Facebook iframe player has no external play/pause handle — drive it by
    // reloading the embed with the autoplay token the player honours.
    const src = fbEmbedSrc(!paused.value);
    if (iframeRef.value) iframeRef.value.src = src;
    return;
  }
  sendPlayerCommand(paused.value ? 'pauseVideo' : 'playVideo');
}

watch(() => props.lockEnabled, (value) => { lockOn.value = value; });

watch(() => props.video?.id, async () => {
  stopWatchTimer();
  currentTime.value = 0;
  duration.value = 0;
  paused.value = true;
  isPlaying.value = false;
  playerError.value = '';
  await initYouTubePlayer();
});

function onBackdropClick(event) {
  if (event.target === event.currentTarget) close();
}

function onFullscreenChange() {
  isFullscreen.value = !!(document.fullscreenElement || document.webkitFullscreenElement);
  if (isFullscreen.value) fauxFullscreen.value = false;
}

/** Leave native fullscreen if it is active. Returns true if it did something. */
async function exitNativeFullscreen() {
  const doc = document;
  if (!(doc.fullscreenElement || doc.webkitFullscreenElement)) return false;
  try {
    if (doc.exitFullscreen) await doc.exitFullscreen();
    else if (doc.webkitExitFullscreen) doc.webkitExitFullscreen();
  } catch (_) {}
  return true;
}

/**
 * Try the real Fullscreen API. Some engines (and unfocused/embedded contexts)
 * leave the returned promise pending forever, so never await it unbounded —
 * otherwise the button silently does nothing and the fallback never runs.
 */
async function tryNativeFullscreen(target) {
  if (!target) return false;
  const isNative = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  try {
    let attempt;
    if (target.requestFullscreen) {
      attempt = target.requestFullscreen().then(() => true, () => false);
    } else if (target.webkitRequestFullscreen) {
      attempt = Promise.resolve(target.webkitRequestFullscreen()).then(() => true, () => false);
    } else {
      return false;
    }
    const result = await Promise.race([
      attempt,
      new Promise((resolve) => setTimeout(() => resolve('timeout'), 1200))
    ]);
    if (result === true) return true;
    if (result === 'timeout') return isNative(); // only claim success if it really entered
    return false;
  } catch (err) {
    return false;
  }
}

async function toggleFullscreen() {
  if (isFullscreen.value) { await exitNativeFullscreen(); return; }
  if (fauxFullscreen.value) { fauxFullscreen.value = false; return; }

  const target = playerFrame.value || dialogRef.value;
  // Prefer the real Fullscreen API (hides browser chrome on Android/desktop).
  if (await tryNativeFullscreen(target)) return;
  // iOS Safari / unsupported: expand the player in-page. This keeps the lock
  // overlay renderable (native video fullscreen would hide all web content).
  fauxFullscreen.value = true;
}

/** Restore the normal player layout (used on close / unmount). */
async function leaveFullscreen() {
  fauxFullscreen.value = false;
  await exitNativeFullscreen();
}

onMounted(async () => {
  prevBodyOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
  document.addEventListener('fullscreenchange', onFullscreenChange);
  document.addEventListener('webkitfullscreenchange', onFullscreenChange);
  onFullscreenChange();
  try { await dialogRef.value?.showModal?.(); } catch (_) {}
  await initYouTubePlayer();
});
onUnmounted(() => {
  stopWatchTimer();
  document.removeEventListener('fullscreenchange', onFullscreenChange);
  document.removeEventListener('webkitfullscreenchange', onFullscreenChange);
  void exitNativeFullscreen();
  cleanupYouTube();
  document.body.style.overflow = prevBodyOverflow;
});
</script>

<style scoped>
.kid-player-dialog {
  position: fixed; inset: 0; width: 100%; height: 100%; max-width: none; max-height: none;
  margin: 0; padding: 0; border: 0; background: var(--paper, #f4fbf7); color: var(--ink, #12233a);
  overflow: hidden;
}
.kid-player-dialog::backdrop { background: rgba(255,255,255,.86); }
.kid-player-dialog.dark { background: #061a14; color: #dce9e3; }
.kid-player-dialog.dark::backdrop { background: rgba(0,0,0,.85); }

.kid-player-shell { height: 100%; display: flex; flex-direction: column; min-height: 0; }
.kid-player-bar {
  display: flex; align-items: center; gap: 10px; padding: 10px 12px;
  background: var(--card, #fff); border-bottom: 1px solid var(--line, #e7e2d6); flex: 0 0 auto;
}
.kid-player-dialog.dark .kid-player-bar { background: #0a241c; border-color: rgba(255,255,255,.12); }
.kid-player-close, .kid-player-fullscreen {
  width: 40px; height: 40px; border-radius: 12px; border: 1px solid var(--line, #e7e2d6); background: transparent;
  color: inherit; display: grid; place-items: center; cursor: pointer; flex: 0 0 40px;
}
.kid-player-close:hover, .kid-player-fullscreen:hover { background: rgba(0,0,0,.05); }
.kid-player-dialog.dark .kid-player-close, .kid-player-dialog.dark .kid-player-fullscreen { border-color: rgba(255,255,255,.12); }
.kid-player-dialog.dark .kid-player-close:hover, .kid-player-dialog.dark .kid-player-fullscreen:hover { background: rgba(255,255,255,.08); }

.kid-player-title-details { flex: 1; min-width: 0; }
.kid-player-title {
  display: block; font-size: 14px; font-weight: 700; line-height: 1.25; cursor: pointer;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis; list-style: none;
}
.kid-player-title::-webkit-details-marker { display: none; }
.kid-player-title::after { content: '▾'; margin-left: 6px; color: var(--ink-soft, #5b6f84); font-size: 12px; }
.kid-player-title-details[open] .kid-player-title { white-space: normal; overflow: visible; }
.kid-player-title-details[open] .kid-player-title::after { content: '▴'; }
.kid-player-meta { margin-top: 4px; font-size: 12px; color: var(--ink-soft, #5b6f84); }

.kid-player-frame { position: relative; flex: 1; min-height: 0; background: #000; display: block; overflow: hidden; }
.kid-player-error { position: absolute; inset: auto 16px 16px; z-index: 12; padding: 12px 14px; border-radius: 12px; background: rgba(10,20,16,.92); color: #fff; text-align: center; font-size: 13px; line-height: 1.45; }
.kid-yt-target { position: absolute; inset: 0; width: 100%; height: 100%; }
/* :deep() — YT.Player *replaces* the target div with a runtime-created iframe
   that never carries Vue's scoped-data attribute, so plain scoped rules miss it. */
.kid-player-frame :deep(iframe) { position: absolute; inset: 0; width: 100% !important; height: 100% !important; border: 0; display: block; background: #000; }
.kid-player-iframe { width: 100%; height: 100%; border: 0; display: block; background: #000; }
.kid-player-shield {
  position: absolute; inset: 0; z-index: 5; width: 100%; height: 100%;
  border: 0; padding: 0; margin: 0; background: transparent; cursor: pointer; -webkit-tap-highlight-color: transparent;
}
.kid-player-shield.paused::after {
  content: '▶'; position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%);
  width: 64px; height: 64px; border-radius: 50%; background: rgba(0,0,0,.45); color: #fff;
  display: grid; place-items: center; padding-left: 4px; font-size: 24px; backdrop-filter: blur(4px);
}
.kid-seek {
  position: absolute; left: 0; right: 0; bottom: 0; z-index: 6;
  display: flex; align-items: center; gap: 10px; padding: 18px 12px 10px;
  background: linear-gradient(to top, rgba(0,0,0,.6), rgba(0,0,0,0));
  pointer-events: none;
}
.kid-seek-track {
  position: relative; flex: 1; height: 6px; border-radius: 999px;
  background: rgba(255,255,255,.4); cursor: pointer; touch-action: none; pointer-events: auto;
}
.kid-seek-fill { height: 100%; border-radius: 999px; background: var(--teal, #1d8f76); }
.kid-seek-knob {
  position: absolute; top: 50%; width: 14px; height: 14px; border-radius: 50%; background: #fff;
  transform: translate(-50%, -50%); box-shadow: 0 2px 8px rgba(0,0,0,.4);
}
.kid-seek-time { color: #fff; font-size: 11px; font-variant-numeric: tabular-nums; white-space: nowrap; text-shadow: 0 1px 3px rgba(0,0,0,.6); }
.kid-player-empty { color: #fff; padding: 24px; }
/* Exit control for real fullscreen (the header, where the toggle normally lives,
   is not part of the fullscreen subtree). Sits below the lock overlay (z 50000). */
.kid-player-exitfs {
  position: absolute; top: max(10px, env(safe-area-inset-top, 0px)); right: 10px; z-index: 7;
  width: 40px; height: 40px; border-radius: 12px; border: 0; cursor: pointer;
  display: grid; place-items: center; color: #fff;
  background: rgba(0,0,0,.45); backdrop-filter: blur(4px);
}
.kid-player-exitfs:hover { background: rgba(0,0,0,.65); }

/* ── Adult watch mode: optional lock switch (top-centre, where the kid pad sits) ── */
.kid-lock-switch {
  position: absolute; top: max(8px, env(safe-area-inset-top, 0px)); left: 50%;
  transform: translateX(-50%); z-index: 50010;
  display: flex; align-items: center; gap: 8px;
  padding: 6px 10px 6px 12px; border-radius: 999px;
  background: rgba(0,0,0,.48); color: #fff; backdrop-filter: blur(6px);
  font-size: 11px; font-weight: 700; letter-spacing: .02em;
  box-shadow: 0 4px 14px rgba(0,0,0,.25);
}
.kid-lock-switch-track {
  width: 40px; height: 22px; border-radius: 999px; border: 0; padding: 0;
  background: rgba(255,255,255,.3); position: relative; cursor: pointer;
  transition: background .18s ease; flex: 0 0 40px;
}
.kid-lock-switch.on .kid-lock-switch-track { background: var(--teal, #1d8f76); }
.kid-lock-switch-knob {
  position: absolute; top: 3px; left: 3px; width: 16px; height: 16px; border-radius: 50%;
  background: #fff; transition: transform .18s ease; box-shadow: 0 1px 4px rgba(0,0,0,.3);
}
.kid-lock-switch.on .kid-lock-switch-knob { transform: translateX(18px); }

/* ── Adult watch mode: volume ── */
.kid-volume {
  position: absolute; right: 10px; bottom: 54px; z-index: 8;
  display: flex; align-items: center; gap: 6px; padding: 6px 10px;
  border-radius: 999px; background: rgba(0,0,0,.48); color: #fff; backdrop-filter: blur(6px);
}
.kid-volume-btn { border: 0; background: transparent; color: inherit; display: grid; place-items: center; padding: 0; cursor: pointer; }
.kid-volume-range { width: 84px; accent-color: #fff; cursor: pointer; }
.kid-volume-range::-webkit-slider-runnable-track { height: 4px; border-radius: 999px; background: rgba(255,255,255,.4); }
@media (max-width: 480px) {
  .kid-lock-switch { padding: 5px 8px 5px 10px; gap: 6px; font-size: 10px; }
  .kid-volume-range { width: 64px; }
}

/* In-page fullscreen fallback (iOS / browsers without element fullscreen). */
.kid-player-dialog.faux-fullscreen { background: #000; }
.kid-player-dialog.faux-fullscreen .kid-player-bar,
.kid-player-dialog.faux-fullscreen .kid-player-nav { display: none; }
.kid-player-frame:fullscreen,
.kid-player-frame:-webkit-full-screen {
  position: fixed; inset: 0; width: 100% !important; height: 100% !important;
  max-width: none; max-height: none; margin: 0; background: #000;
}

.kid-player-nav { display: flex; gap: 8px; padding: 10px 12px; background: var(--card, #fff); border-top: 1px solid var(--line, #e7e2d6); flex: 0 0 auto; }
.kid-player-dialog.dark .kid-player-nav { background: #0a241c; border-color: rgba(255,255,255,.12); }
.kid-player-navbtn { flex: 1; padding: 11px 12px; border-radius: 12px; border: 1px solid var(--line, #e7e2d6); background: transparent; color: inherit; font: inherit; font-size: 13px; font-weight: 700; cursor: pointer; }
.kid-player-navbtn.primary { background: var(--teal, #1d8f76); color: #fff; border-color: var(--teal, #1d8f76); }
.kid-player-navbtn:disabled { opacity: .4; cursor: default; }
@media (max-width: 480px) {
  .kid-player-bar { padding: 8px 10px; }
  .kid-player-nav { padding: 8px 10px; }
  .kid-player-title { font-size: 13px; }
}
</style>
