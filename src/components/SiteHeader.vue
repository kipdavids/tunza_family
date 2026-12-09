<template>
  <!-- One navigation for the whole marketing site. Used by the homepage and
       the product preview; no view defines its own header any more. -->
  <header class="site-header">
    <div class="nav-inner">
      <router-link to="/" class="brand" @click="closeMenu">
        <span class="brand-mark">T</span>
        <span class="brand-name">Tunza</span>
      </router-link>

      <nav class="nav-links" aria-label="Main navigation">
        <router-link to="/about">About</router-link>
        <router-link :to="{ path: '/about', hash: '#how' }">How it works</router-link>
        <router-link :to="{ path: '/about', hash: '#why' }">Why Tunza</router-link>
        <router-link :to="{ path: '/about', hash: '#compare' }">Compare</router-link>
        <router-link :to="{ path: '/about', hash: '#faq' }">FAQ</router-link>
      </nav>

      <div class="nav-actions">
        <router-link to="/auth?mode=login" class="sign-in">Sign in</router-link>
        <router-link to="/simulation" class="see-app-btn" :class="{ current: isPreview }">See the app</router-link>
        <button
          class="menu-button"
          commandfor="site-mobile-menu"
          command="toggle-popover"
          :aria-expanded="menuOpen"
          aria-label="Toggle navigation"
        >☰</button>
      </div>
    </div>

    <div id="site-mobile-menu" class="mobile-menu" popover @toggle="menuOpen = $event.newState === 'open'">
      <router-link to="/" @click="closeMenu">Home</router-link>
      <router-link to="/about" @click="closeMenu">About</router-link>
      <router-link :to="{ path: '/about', hash: '#how' }" @click="closeMenu">How it works</router-link>
      <router-link :to="{ path: '/about', hash: '#why' }" @click="closeMenu">Why Tunza</router-link>
      <router-link :to="{ path: '/about', hash: '#compare' }" @click="closeMenu">Compare</router-link>
      <router-link :to="{ path: '/about', hash: '#faq' }" @click="closeMenu">FAQ</router-link>
      <router-link to="/simulation" class="mobile-see-app" @click="closeMenu">See the app</router-link>
      <router-link to="/auth?mode=login" class="mobile-sign-in" @click="closeMenu">Sign in</router-link>
    </div>
  </header>
</template>

<script setup>
import { ref, computed } from 'vue';
import { useRoute } from 'vue-router';

const route = useRoute();
const menuOpen = ref(false);
const isPreview = computed(() => route.path === '/simulation');

const closeMenu = () => {
  menuOpen.value = false;
  document.getElementById('site-mobile-menu')?.hidePopover?.();
};
</script>

<style scoped>
.site-header { position: sticky; top: 0; z-index: 50; background: #263a33; color: #fff; }
.nav-inner { width: min(1240px, calc(100% - 48px)); margin: 0 auto; height: 66px; display: flex; align-items: center; justify-content: space-between; gap: 24px; }
.brand { display: inline-flex; align-items: center; gap: 10px; color: #fff; text-decoration: none; }
.brand-mark { display: grid; place-items: center; width: 30px; height: 30px; border-radius: 9px; background: #7fd0a8; color: #102e24; font-weight: 900; }
.brand-name { font-size: 20px; font-weight: 800; letter-spacing: -.03em; }
.nav-links { display: flex; align-items: center; gap: 26px; }
.nav-links a { color: #dfe8e2; font-size: 13px; font-weight: 600; text-decoration: none; }
.nav-links a:hover, .nav-links a.current { color: #fff; }
.nav-actions { display: flex; align-items: center; gap: 12px; }
.sign-in { color: #dfe8e2; font-size: 12px; font-weight: 600; text-decoration: none; opacity: .85; }
.sign-in:hover { opacity: 1; color: #fff; }
.see-app-btn { background: #7fd0a8; color: #102e24; padding: 10px 18px; border-radius: 10px; font-size: 13px; font-weight: 800; text-decoration: none; box-shadow: 0 8px 20px rgba(127,208,168,.25); transition: transform .15s, filter .15s; }
.see-app-btn:hover, .see-app-btn.current { filter: brightness(1.03); transform: translateY(-1px); }
.menu-button { display: none; border: 0; background: transparent; color: #fff; font-size: 22px; cursor: pointer; }
.mobile-menu { position: fixed; inset: 66px 16px auto auto; width: min(320px, calc(100vw - 32px)); margin: 0; padding: 18px; border: 0; border-radius: 16px; background: #fff; color: #1d2b25; box-shadow: 0 18px 40px rgb(0 0 0 / .2); flex-direction: column; gap: 4px; }
.mobile-menu:popover-open { display: flex; }
.mobile-menu a { padding: 10px 12px; border-radius: 9px; color: inherit; text-decoration: none; font-weight: 600; font-size: 14px; }
.mobile-menu a:hover { background: #e3e9dd; }
.mobile-see-app { background: #7fd0a8 !important; color: #102e24 !important; text-align: center; margin-top: 8px; font-weight: 800 !important; }
.mobile-sign-in { color: #5f6b63 !important; text-align: center; font-size: 12px !important; font-weight: 600 !important; }
@media (max-width: 860px) { .nav-links { display: none; } .menu-button { display: block; } }
</style>
