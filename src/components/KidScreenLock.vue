<template>
  <!--
    Toddler screen lock.
    After `idleSeconds` of no touch/pointer/key activity the overlay covers the
    whole screen (nobody can touch anything underneath) and a padlock appears at
    middle-top. The padlock fades out after 1.5s so it never sits on the video;
    any mouse/touch/keyboard movement reveals it again. Unlock = press & hold 1.5s
    (filling ring gives progress feedback).
    Mount inside the kid feed, inside the player <dialog> (native top layer),
    and inside the player frame (which is what renders while fullscreen).
  -->
  <div
    v-if="locked"
    class="kid-lock-overlay"
    :class="{ 'is-hidden': !padVisible }"
    role="dialog"
    aria-modal="true"
    aria-label="Screen locked"
    @pointerdown.stop
    @touchstart.stop
    @wheel.stop
    @keydown.tab.prevent
    @contextmenu.prevent
  >
    <div class="kid-lock-top">
      <button
        ref="padRef"
        type="button"
        class="kid-lock-pad"
        :class="{ 'is-holding': holding, 'is-hidden': !padVisible }"
        aria-label="Screen locked. Press and hold for one and a half seconds to unlock."
        @pointerdown="beginHold"
        @pointerup="cancelHold"
        @pointercancel="cancelHold"
        @pointerleave="cancelHold"
        @keydown.space.prevent="beginHold"
        @keydown.enter.prevent="beginHold"
        @keyup.space="cancelHold"
        @keyup.enter="cancelHold"
        @blur="cancelHold"
      >
        <span class="kid-lock-circle">
          <svg class="kid-lock-ring" viewBox="0 0 64 64" aria-hidden="true">
            <circle class="kid-lock-ring-bg" cx="32" cy="32" r="29" />
            <circle class="kid-lock-ring-fg" cx="32" cy="32" r="29" />
          </svg>
          <Lock class="kid-lock-icon" :size="24" :stroke-width="2.5" aria-hidden="true" />
        </span>
        <span class="kid-lock-label">{{ holding ? 'Keep holding…' : 'Hold to unlock' }}</span>
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted, onBeforeUnmount, nextTick } from 'vue';
import { Lock } from 'lucide-vue-next';

const props = defineProps({
  /** Idle seconds before the screen locks (parent-controlled, default 3). */
  idleSeconds: { type: Number, default: 3 },
  /** Temporarily suspend the lock (e.g. while a parent PIN sheet is open). */
  enabled: { type: Boolean, default: true }
});

const HOLD_MS = 1500;      // press & hold duration to unlock
const PAD_VISIBLE_MS = 1500; // padlock stays visible this long before fading out
const ACTIVITY_EVENTS = ['pointerdown', 'pointermove', 'touchstart', 'wheel', 'keydown'];

const locked = ref(false);
const holding = ref(false);
const padVisible = ref(true); // padlock fades out after PAD_VISIBLE_MS, reappears on any movement
const padRef = ref(null);
let idleTimer = null;
let holdTimer = null;
let hideTimer = null;

const clearIdle = () => {
  if (idleTimer) { clearTimeout(idleTimer); idleTimer = null; }
};

const clearHide = () => {
  if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
};

/** Show the padlock and start its 1.5s fade-out (unless a hold is in progress). */
const showPad = () => {
  padVisible.value = true;
  clearHide();
  if (!locked.value || holding.value) return;
  hideTimer = setTimeout(() => {
    if (!holding.value) padVisible.value = false;
  }, PAD_VISIBLE_MS);
};

const armIdle = () => {
  clearIdle();
  if (!props.enabled || locked.value) return;
  const secs = Number(props.idleSeconds);
  if (!Number.isFinite(secs) || secs <= 0) return; // 0 or negative = lock turned off
  idleTimer = setTimeout(() => {
    locked.value = true;
    holding.value = false;
    showPad();
    nextTick(() => padRef.value?.focus?.());
  }, secs * 1000);
};

const onActivity = () => {
  // While locked: any mouse/touch/keyboard movement re-reveals the padlock so an
  // adult can always find it and press & hold to escape. It never unlocks by itself.
  if (locked.value) { showPad(); return; }
  armIdle();
};

const unlock = () => {
  cancelHold();
  clearHide();
  padVisible.value = true;
  locked.value = false;
  armIdle();
};

const beginHold = (e) => {
  if (!locked.value || holding.value) return;
  holding.value = true;
  padVisible.value = true;
  clearHide(); // keep the padlock visible for the whole hold
  try { e?.currentTarget?.setPointerCapture?.(e.pointerId); } catch (_) {}
  if (holdTimer) clearTimeout(holdTimer);
  holdTimer = setTimeout(unlock, HOLD_MS);
};

const cancelHold = () => {
  if (!holding.value) return;
  holding.value = false;
  if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
  showPad(); // released early: keep it visible, fade again after 1.5s
};

watch(() => props.enabled, (on) => {
  if (!on) unlock();
  else if (!locked.value) armIdle();
});

watch(() => props.idleSeconds, () => {
  if (!locked.value) armIdle();
});

onMounted(() => {
  ACTIVITY_EVENTS.forEach((ev) => window.addEventListener(ev, onActivity, { passive: true, capture: true }));
  armIdle();
});

onBeforeUnmount(() => {
  ACTIVITY_EVENTS.forEach((ev) => window.removeEventListener(ev, onActivity, { capture: true }));
  clearIdle();
  clearHide();
  if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
});
</script>

<style scoped>
.kid-lock-overlay {
  position: fixed;
  inset: 0;
  z-index: 50000;
  background: rgba(3, 17, 13, 0.42);
  touch-action: none;
  overscroll-behavior: contain;
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
  /* Whole lock (scrim + pad) fades out after 1.5s; it stays mounted so the
     screen is still blocked. Any movement fades it back in. */
  opacity: 1;
  transition: opacity 0.25s ease;
}
.kid-lock-overlay.is-hidden {
  opacity: 0;
}
.kid-lock-top {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  display: flex;
  justify-content: center;
  padding-top: max(12px, env(safe-area-inset-top, 0px));
}
.kid-lock-pad {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 4px 14px 8px;
  background: rgba(4, 24, 19, 0.72);
  border: 0;
  border-bottom-left-radius: 18px;
  border-bottom-right-radius: 18px;
  color: #eafff8;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  opacity: 1;
  transform: translateY(0);
  /* Transient padlock: visible on lock/reveal, fades after 1.5s of stillness */
  transition: opacity 0.25s ease, transform 0.25s ease;
}
.kid-lock-pad.is-hidden {
  opacity: 0;
  transform: translateY(-8px);
}
@media (prefers-reduced-motion: reduce) {
  .kid-lock-overlay,
  .kid-lock-pad { transition: none; }
}
.kid-lock-circle {
  position: relative;
  width: 58px;
  height: 58px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: #06251d;
  border: 2px solid rgba(77, 208, 177, 0.55);
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.4);
}
.kid-lock-ring {
  position: absolute;
  inset: -5px;
  width: calc(100% + 10px);
  height: calc(100% + 10px);
  transform: rotate(-90deg);
}
.kid-lock-ring-bg,
.kid-lock-ring-fg {
  fill: none;
  stroke-width: 4;
  stroke-linecap: round;
}
.kid-lock-ring-bg { stroke: rgba(255, 255, 255, 0.14); }
.kid-lock-ring-fg {
  stroke: #4dd0b1;
  /* circumference = 2 * pi * 29 ≈ 182.2 */
  stroke-dasharray: 182.2;
  stroke-dashoffset: 182.2;
  transition: stroke-dashoffset 0.18s ease;
}
.kid-lock-pad.is-holding .kid-lock-ring-fg {
  stroke-dashoffset: 0;
  transition: stroke-dashoffset 1.5s linear;
}
.kid-lock-icon { color: #9df0d8; }
.kid-lock-label {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.03em;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.6);
}
.kid-lock-pad:focus-visible {
  outline: 2px solid #4dd0b1;
  outline-offset: 2px;
  border-radius: 18px;
}
</style>
