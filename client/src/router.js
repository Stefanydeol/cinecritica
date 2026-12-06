import { createRouter, createWebHistory } from 'vue-router';
import { session } from './store.js';

// Páginas carregadas sob demanda. meta.auth = só logado; meta.guest = só visitante.
const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: () => import('./views/HomeView.vue') },
    { path: '/catalogo', name: 'catalog', component: () => import('./views/CatalogView.vue') },
    { path: '/filme/:id(\\d+)', name: 'movie', component: () => import('./views/MovieView.vue'), props: true },
    { path: '/atores', name: 'people', component: () => import('./views/PeopleView.vue') },
    { path: '/ator/:id(\\d+)', name: 'person', component: () => import('./views/PersonView.vue'), props: true },
    { path: '/login', component: () => import('./views/AuthView.vue'), props: { mode: 'login' }, meta: { guest: true } },
    { path: '/cadastro', component: () => import('./views/AuthView.vue'), props: { mode: 'register' }, meta: { guest: true } },
    { path: '/perfil', component: () => import('./views/ProfileView.vue'), meta: { auth: true } },
    { path: '/biblioteca', component: () => import('./views/LibraryView.vue'), meta: { auth: true } },
    { path: '/conta', component: () => import('./views/AccountView.vue'), meta: { auth: true } },
    { path: '/esqueci-senha', component: () => import('./views/ForgotView.vue') },
    { path: '/redefinir-senha', component: () => import('./views/ResetView.vue') },
    { path: '/:pathMatch(.*)*', component: () => import('./views/NotFoundView.vue') },
  ],
  scrollBehavior: () => ({ top: 0 }),
});

router.beforeEach((to) => {
  if (to.meta.auth && !session.user) return '/login';
  if (to.meta.guest && session.user) return '/perfil';
});

export default router;
