import { createRouter, createWebHistory } from 'vue-router';
import store from '../store';

const routes = [
  {
    path: '/',
    name: 'EventList',
    component: () => import('../views/EventListView.vue')
  },
  {
    path: '/events/:id',
    name: 'EventDetail',
    component: () => import('../views/EventDetailView.vue'),
    props: true
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/LoginView.vue'),
    meta: { requiresGuest: true }
  },
  {
    path: '/register',
    name: 'Register',
    component: () => import('../views/RegisterView.vue'),
    meta: { requiresGuest: true }
  },
  {
    path: '/events/create',
    name: 'CreateEvent',
    component: () => import('../views/EventFormView.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/events/:id/edit',
    name: 'EditEvent',
    component: () => import('../views/EventFormView.vue'),
    props: true,
    meta: { requiresAuth: true }
  },
  {
    path: '/my-events',
    name: 'MyEvents',
    component: () => import('../views/MyEventsView.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/my-attendances',
    name: 'MyAttendances',
    component: () => import('../views/MyAttendancesView.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/drafts',
    name: 'Drafts',
    component: () => import('../views/DraftsView.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/'
  }
];

const router = createRouter({
  history: createWebHistory(),
  routes
});

router.beforeEach((to, from, next) => {
  if (!store.getters['auth/isAuthenticated']) {
    store.dispatch('auth/initSession');
  }

  const isAuthenticated = store.getters['auth/isAuthenticated'];

  if (to.meta.requiresAuth && !isAuthenticated) {
    return next({ name: 'Login', query: { redirect: to.fullPath } });
  }

  if (to.meta.requiresGuest && isAuthenticated) {
    return next({ name: 'EventList' });
  }

  return next();
});

export default router;
