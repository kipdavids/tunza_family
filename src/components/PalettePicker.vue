<template>
  <div class="palette-picker-container" ref="containerRef">
    <button
      type="button"
      class="palette-trigger-btn"
      @click="toggleOpen"
      :title="`Theme: ${currentPaletteObj.name}`"
      aria-label="Select color palette"
    >
      <span class="color-swatch-dot" :style="{ background: currentPaletteObj.color }"></span>
      <span class="palette-label">{{ currentPaletteObj.name }}</span>
      <i class="ti ti-chevron-down chevron-icon" :class="{ rotated: isOpen }"></i>
    </button>

    <!-- Dropdown Menu -->
    <div v-if="isOpen" class="palette-dropdown" role="menu">
      <div class="dropdown-header">☀️ Bright Themes</div>
      <button
        v-for="p in brightPalettes"
        :key="p.id"
        type="button"
        class="palette-item"
        :class="{ active: currentPalette === p.id }"
        @click="selectPalette(p.id)"
        role="menuitem"
      >
        <span class="color-swatch-dot" :style="{ background: p.color }"></span>
        <div class="item-text">
          <span class="item-name">{{ p.name }}</span>
          <span class="item-desc">{{ p.desc }}</span>
        </div>
        <i v-if="currentPalette === p.id" class="ti ti-check check-icon"></i>
      </button>

      <div class="dropdown-header mt-2 border-t border-[var(--line)] pt-2">🌙 Dark Themes</div>
      <button
        v-for="p in darkPalettes"
        :key="p.id"
        type="button"
        class="palette-item"
        :class="{ active: currentPalette === p.id }"
        @click="selectPalette(p.id)"
        role="menuitem"
      >
        <span class="color-swatch-dot" :style="{ background: p.color }"></span>
        <div class="item-text">
          <span class="item-name">{{ p.name }}</span>
          <span class="item-desc">{{ p.desc }}</span>
        </div>
        <i v-if="currentPalette === p.id" class="ti ti-check check-icon"></i>
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';

const brightPalettes = [
  { id: 'savannah', name: 'Savannah Slate', desc: 'Oceanic navy & fresh teal', color: '#1d8f76' },
  { id: 'lavender', name: 'Calm Lavender', desc: 'Soothing lilac & soft purple', color: '#8b5cf6' },
  { id: 'forest', name: 'Nordic Sage', desc: 'Cedar highlands & pine sage', color: '#2d6a4f' },
  { id: 'sunrise', name: 'Buttercream & Sky', desc: 'Warm cream with clear blue accents', color: '#3985c6' },
  { id: 'peach', name: 'Peach & Coral', desc: 'Soft peach with friendly coral accents', color: '#e87962' },
  { id: 'seaglass', name: 'Sea Glass', desc: 'Pale aqua with calm teal accents', color: '#3c9f91' }
];

const darkPalettes = [
  { id: 'tunza-dark', name: 'Tunza Royal Dark', desc: 'Deep violet & soft lavender', color: '#ad96ff' },
  { id: 'midnight', name: 'Midnight Obsidian', desc: 'Deep obsidian & vibrant cyan', color: '#14b8a6' },
  { id: 'espresso', name: 'Warm Espresso', desc: 'Roasted clay & rich terracotta', color: '#d97736' }
];

const allPalettes = [...brightPalettes, ...darkPalettes];

const currentPalette = ref('savannah');
const isOpen = ref(false);
const containerRef = ref(null);

const currentPaletteObj = computed(() => {
  return allPalettes.find(p => p.id === currentPalette.value) || allPalettes[0];
});

import { api } from '../services/api';

function applyPalette(id) {
  currentPalette.value = id;
  document.documentElement.setAttribute('data-palette', id);
  if (['tunza-dark', 'midnight', 'espresso'].includes(id)) {
    document.documentElement.setAttribute('data-theme', 'dark');
  } else {
    document.documentElement.setAttribute('data-theme', 'light');
  }
  try {
    localStorage.setItem('tunza-palette', id);
  } catch (e) {}
}

function selectPalette(id) {
  applyPalette(id);
  isOpen.value = false;
  // Sync to backend DB account settings
  api.saveTheme(id).catch(() => {});
}

function toggleOpen() {
  isOpen.value = !isOpen.value;
}

function handleClickOutside(event) {
  if (containerRef.value && !containerRef.value.contains(event.target)) {
    isOpen.value = false;
  }
}

onMounted(() => {
  let saved = null;
  try {
    saved = localStorage.getItem('tunza-palette');
    if (!saved && localStorage.getItem('tunza-theme') === 'dark') {
      saved = 'tunza-dark';
    }
  } catch (e) {}

  if (saved && allPalettes.some(p => p.id === saved)) {
    applyPalette(saved);
  } else {
    applyPalette('savannah');
  }

  document.addEventListener('click', handleClickOutside);
});

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside);
});
</script>

<style scoped>
.palette-picker-container {
  position: relative;
  display: inline-block;
}

.palette-trigger-btn {
  display: flex;
  align-items: center;
  gap: 7px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.16);
  color: #c7d2dc;
  padding: 6px 12px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  font-family: inherit;
  cursor: pointer;
  transition: all 0.2s ease;
}
.palette-trigger-btn:hover {
  background: rgba(255, 255, 255, 0.14);
  color: #fff;
}

.color-swatch-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  display: inline-block;
  flex-shrink: 0;
  box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.2);
}

.chevron-icon {
  font-size: 11px;
  transition: transform 0.2s ease;
}
.chevron-icon.rotated {
  transform: rotate(180deg);
}

.palette-dropdown {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  background: var(--card);
  color: var(--ink);
  border: 1px solid var(--line);
  border-radius: 14px;
  padding: 6px;
  min-width: 230px;
  box-shadow: 0 16px 36px rgba(0, 0, 0, 0.28);
  z-index: 1500;
  animation: dropFade 0.15s ease-out;
}

@keyframes dropFade {
  from { opacity: 0; transform: translateY(-4px); }
  to { opacity: 1; transform: translateY(0); }
}

.dropdown-header {
  padding: 6px 10px 4px;
  font-size: 10.5px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--ink-soft);
}

.palette-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  background: transparent;
  border: 0;
  border-radius: 8px;
  color: var(--ink);
  font-family: inherit;
  text-align: left;
  cursor: pointer;
  transition: background 0.15s ease;
}
.palette-item:hover {
  background: var(--paper);
}
.palette-item.active {
  background: rgba(29, 143, 118, 0.08);
  font-weight: 700;
}

.item-text {
  display: flex;
  flex-direction: column;
  flex: 1;
}
.item-name {
  font-size: 12.5px;
  font-weight: 700;
}
.item-desc {
  font-size: 10.5px;
  color: var(--ink-soft);
}

.check-icon {
  color: var(--teal);
  font-size: 15px;
}
</style>
