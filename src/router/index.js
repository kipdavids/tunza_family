import { createRouter, createWebHashHistory } from 'vue-router';
import LandingView from '../views/LandingView.vue';
import SafeView from '../views/SafeView.vue';
import ProfilePickerView from '../views/ProfilePickerView.vue';
import CuratorView from '../views/CuratorView.vue';
import KidModeView from '../views/KidModeView.vue';
import AdultWatchView from '../views/AdultWatchView.vue';
import ShareHandlerView from '../views/ShareHandlerView.vue';
import AdminDashboardView from '../views/AdminDashboardView.vue';
import PricingView from '../views/PricingView.vue';
import SimulationView from '../views/SimulationView.vue';
import AuthView from '../views/AuthView.vue';

import WatchSharedView from '../views/WatchSharedView.vue';
import ShareToolView from '../views/ShareToolView.vue';
import KidsAppView from '../views/KidsAppView.vue';
import KidAccessView from '../views/KidAccessView.vue';
import ResetPasswordView from '../views/ResetPasswordView.vue';

// ---------------------------------------------------------------------------
// PWA share-target normalization ("Share → Tunza").
// This app uses hash routing, but a share_target intent can deliver the params
// either in the path (/share-handler?url=…) or ahead of the hash
// (/?url=…#/share-handler), depending on how the browser appends them.
// Normalize both forms to /#/share-handler?url=… BEFORE the router boots so
// ShareHandlerView can read route.query.
// ---------------------------------------------------------------------------
(function normalizeShareTarget() {
  try {
    if (typeof window === 'undefined') return;
    const { pathname, search, hash } = window.location;
    if (!search) return;
    const params = new URLSearchParams(search);
    const hasShareParam = ['url', 'text', 'title'].some((k) => params.has(k));
    if (!hasShareParam) return;

    const pathIsShare = /^\/share-handler\/?$/.test(pathname);
    const hashIsShare = /^#\/share-handler/.test(hash);
    if (pathIsShare || hashIsShare) {
      window.history.replaceState(null, '', `/#/share-handler${search}`);
    }
  } catch (e) { /* never block app boot on share parsing */ }
})();

const routes = [
  {
    path: '/',
    name: 'entry',
    component: KidsAppView
  },
  {
    path: '/about',
    alias: '/welcome',
    name: 'landing',
    component: LandingView
  },
  {
    path: '/pricing',
    name: 'pricing',
    component: PricingView
  },
  {
    path: '/simulation',
    name: 'simulation',
    component: SimulationView
  },
  {
    path: '/demo',
    redirect: '/simulation'
  },
  {
    path: '/auth',
    name: 'auth',
    component: AuthView
  },
  {
    path: '/login',
    name: 'login',
    component: AuthView
  },
  {
    path: '/register',
    name: 'register',
    component: AuthView
  },
  {
    path: '/signup',
    redirect: '/register'
  },
  {
    path: '/admin',
    name: 'admin-dashboard',
    component: AdminDashboardView
  },
  {
    path: '/reset-password',
    name: 'reset-password',
    component: ResetPasswordView
  },
  {
    path: '/share',
    name: 'share-tool',
    component: ShareToolView
  },
  {
    path: '/watch',
    name: 'watch-shared',
    component: WatchSharedView
  },
  {
    path: '/s/:token',
    redirect: to => ({ path: '/watch', query: { s: to.params.token } })
  },
  {
    path: '/safe',
    name: 'safe-grader',
    component: SafeView
  },
  {
    path: '/kids',
    name: 'kids-app',
    component: KidsAppView
  },
  {
    path: '/profiles',
    name: 'profile-picker',
    component: ProfilePickerView
  },
  {
    path: '/app',
    redirect: '/profiles'
  },
  {
    path: '/curator',
    name: 'curator',
    component: CuratorView
  },
  {
    path: '/kid',
    name: 'kid-mode',
    component: KidModeView
  },
  {
    path: '/kid-access',
    name: 'kid-access',
    component: KidAccessView
  },
  {
    path: '/adult',
    name: 'adult-mode',
    component: AdultWatchView
  },
  {
    path: '/share-handler',
    name: 'share-handler',
    component: ShareHandlerView
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/'
  }
];

const router = createRouter({
  history: createWebHashHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      return savedPosition;
    }
    if (to.hash) {
      return new Promise((resolve) => {
        setTimeout(() => {
          const el = document.querySelector(to.hash);
          if (el) {
            resolve({
              el: to.hash,
              top: 70,
              behavior: 'smooth'
            });
          } else {
            resolve({ top: 0, left: 0, behavior: 'smooth' });
          }
        }, 120);
      });
    }
    return { top: 0, left: 0, behavior: 'instant' };
  }
});

router.afterEach((to) => {
  if (!to.hash) {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }
});

export default router;
