import { createApp } from 'vue';
import { createRouter, createWebHistory } from 'vue-router';
import {
  createRuntimeBasePathPlugin,
  getVueRouterBase,
} from '@build-once-spa/vue';
import App from './App.vue';

const router = createRouter({
  history: createWebHistory(getVueRouterBase()),
  routes: [
    {
      path: '/',
      name: 'home',
      component: { template: '<p>Home route mounted cleanly.</p>' },
    },
    {
      path: '/items/:id',
      name: 'item-details',
      component: () => import('./DetailsView.vue'),
    },
  ],
});

createApp(App)
  .use(createRuntimeBasePathPlugin())
  .use(router)
  .mount('#app');
