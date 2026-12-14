import { createApp, nextTick } from 'vue';
import { createPinia } from 'pinia';
import router from './router';
import App from './App.vue';
import { installCommandFallback, prefersReducedMotion, startViewTransition } from './services/mwg';
import { api, session } from './services/api';
import { useAuthStore } from './stores/authStore';
import '@tabler/icons-webfont/dist/tabler-icons.min.css';
import './styles/main.css';

const app = createApp(App);
const pinia = createPinia();

/* MWG declarative-dialog-popover-control: one delegated fallback handler for
   browsers that do not support command/commandfor. */
installCommandFallback();

/* MWG same-document-transitions: morph between routes. The helper falls back
   to a normal navigation in Safari or when reduced motion is requested. */
router.beforeResolve(async (to, from) => {
  if (from.name === undefined || to.fullPath === from.fullPath) return true;
  if (prefersReducedMotion()) return true;

  return new Promise((resolve) => {
    let done = false;
    const finish = () => { if (!done) { done = true; resolve(true); } };

    // Release the router as soon as the transition callback starts, so Vue
    // can patch the DOM while the browser captures the new snapshot.
    startViewTransition(async () => {
      finish();
      await nextTick();
    }).catch(finish);

    // Safety net: a stalled transition must never block navigation.
    setTimeout(finish, 800);
  });
});

app.use(pinia);
const authStore = useAuthStore(pinia);
router.beforeEach(async (to) => {
  const protectedRoute = ['/profiles', '/curator', '/kid', '/adult', '/admin'].includes(to.path);
  const token = session.token();
  if (!token) {
    if (protectedRoute) return to.path === '/kid' ? '/' : '/auth?mode=login';
    return true;
  }

  try {
    const result = await api.getSession();
    if (result.session?.role === 'kid') {
      authStore.user = null;
      authStore.profiles = [];
      if (result.profile) authStore.selectProfile(result.profile);
      if (['/curator', '/profiles', '/adult', '/admin'].includes(to.path)) return '/kid';
    } else {
      const accountId = result.account?.id;
      if (!accountId || (authStore.user?.account_id && authStore.user.account_id !== accountId)) {
        authStore.logout();
        return protectedRoute ? '/auth?mode=login' : true;
      }
      authStore.user = {
        ...(authStore.user || {}),
        ...(result.user || {}),
        account_id: accountId,
        name: result.user?.name || result.account?.name || 'Parent',
        plan: authStore.user?.plan || 'free',
        is_admin: Number(result.user?.is_admin) || 0
      };
      authStore.isAdmin = Number(authStore.user.is_admin) === 1;
      authStore.closeAuthWizard();
      if (to.path === '/admin' && !authStore.canAccessAdmin) return '/curator';
      // Parent auth survives in localStorage, but curator unlock is tab-scoped.
      // A verified parent session is enough to enter the parent dashboard in a new tab.
      if (to.path === '/curator') {
        authStore.isCuratorUnlocked = true;
        sessionStorage.setItem('tunza_curator_unlocked', 'true');
      }
    }
    return true;
  } catch (_) {
    // An expired tab-scoped parent unlock must not sign the kid device out:
    // drop the elevation and fall back to the device's own session.
    if (session.isElevated()) {
      session.clearElevated();
      authStore.isCuratorUnlocked = false;
      sessionStorage.removeItem('tunza_curator_unlocked');
      return ['/curator', '/profiles', '/adult', '/admin'].includes(to.path) ? '/kid' : true;
    }
    authStore.logout();
    return protectedRoute ? (to.path === '/kid' ? '/' : '/auth?mode=login') : true;
  }
});
app.use(router);

app.mount('#app');

if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    // If a worker was already controlling this page, a new one taking over means
    // the bundle changed — reload once so the latest build is actually running.
    const hadController = !!navigator.serviceWorker.controller;
    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || refreshing) return;
      refreshing = true;
      window.location.reload();
    });

    try {
      const registration = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });
      registration.update?.().catch(() => {});
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') registration.update?.().catch(() => {});
      });
    } catch (_) {}
  });
}
