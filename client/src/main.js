import { createApp } from 'vue';
import App from './App.vue';
import router from './router.js';
import { loadSession } from './store.js';
import './style.css';

// A sessão é carregada antes de montar, para as rotas protegidas já saberem se há usuário logado
loadSession().then(() => createApp(App).use(router).mount('#app'));
