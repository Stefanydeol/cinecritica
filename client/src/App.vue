<script setup>
import AppHeader from './components/AppHeader.vue';
import { toastState } from './store.js';
</script>

<template>
  <AppHeader />
  <main>
    <!-- A chave recria a página ao trocar de rota (ex.: de um filme para outro), mas não ao mudar só filtros -->
    <router-view :key="$route.path" />
  </main>
  <footer class="footer">CineCrítica · avalie, comente e descubra filmes</footer>
  <div class="toast" :class="{ show: toastState.show }" role="status" aria-live="polite">{{ toastState.message }}</div>
</template>
