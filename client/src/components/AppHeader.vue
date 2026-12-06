<script setup>
import { ref, watch } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { api } from '../api.js';
import { session, toast } from '../store.js';

const router = useRouter();
const route = useRoute();
const search = ref('');

// Mantém o campo de busca em sincronia com a URL do catálogo
watch(() => route.query.q, (q) => (search.value = q || ''), { immediate: true });

const submitSearch = () => router.push({ path: '/catalogo', query: { q: search.value.trim() || undefined } });

async function logout() {
  await api('/auth/logout', { method: 'POST' });
  session.user = null;
  toast('Você saiu da conta.');
  router.push('/');
}
</script>

<template>
  <header class="topbar">
    <router-link to="/" class="logo">Cine<span>Crítica</span></router-link>
    <form class="search" role="search" @submit.prevent="submitSearch">
      <input v-model="search" type="search" placeholder="Buscar filme, diretor ou ator…" aria-label="Buscar" />
    </form>
    <nav id="nav">
      <router-link to="/catalogo">Catálogo</router-link>
      <router-link to="/atores">Atores</router-link>
      <template v-if="session.user">
        <router-link to="/biblioteca">Biblioteca</router-link>
        <router-link to="/perfil">{{ session.user.name.split(' ')[0] }}</router-link>
        <button type="button" @click="logout">Sair</button>
      </template>
      <template v-else>
        <router-link to="/login">Entrar</router-link>
        <router-link class="btn primary small" to="/cadastro">Criar conta</router-link>
      </template>
    </nav>
  </header>
</template>
