import { createRouter, createWebHashHistory } from 'vue-router';
import ProfilePickerView from '../views/ProfilePickerView.vue';
import CuratorView from '../views/CuratorView.vue';
import KidModeView from '../views/KidModeView.vue';
import ShareHandlerView from '../views/ShareHandlerView.vue';

const routes = [
  {
    path: '/',
    name: 'profile-picker',
    component: ProfilePickerView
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
  routes
});

export default router;
