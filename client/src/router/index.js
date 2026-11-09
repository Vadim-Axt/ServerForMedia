import { createRouter, createWebHistory } from 'vue-router'
import App from '@/App.vue'
import NotFound from '@/components/notFound/NotFound.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'home',
      component: App,
    },
    {
        path: '/:pathMatch(.*)*',
        name: 'not-found',
        component: NotFound,
    }
  ],
})

export default router