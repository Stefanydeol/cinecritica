<script setup>
import { ref, watch } from 'vue';
import { api } from '../api.js';
import { useLoad, useUrlQuery } from '../composables.js';
import { plural } from '../utils.js';
import Pager from '../components/Pager.vue';
import PersonCard from '../components/PersonCard.vue';
import Status from '../components/Status.vue';

const { route, page, set } = useUrlQuery('/atores', { page: 1 });

const people = useLoad(
  () => api('/people?' + new URLSearchParams({ limit: 24, ...route.query })),
  () => route.name === 'people' && route.query
);

const search = ref('');
watch(() => route.query.q, (q) => (search.value = q || ''), { immediate: true });
</script>

<template>
  <h1>Atores</h1>
  <p class="muted">
    {{ plural(people.data?.total ?? 0, 'ator', 'atores') }}<template v-if="route.query.q"> para “{{ route.query.q }}”</template>
  </p>

  <form class="filters" role="search" @submit.prevent="set({ q: search.trim(), page: 1 })">
    <input v-model="search" type="search" placeholder="Buscar ator pelo nome…" aria-label="Buscar ator" style="max-width: 320px" />
    <button class="btn" type="submit">Buscar</button>
  </form>

  <Status :state="people">
    <div v-if="!people.data.people.length" class="empty">Nenhum ator encontrado.</div>
    <div v-else class="grid">
      <PersonCard v-for="p in people.data.people" :key="p.id" :person="p" :caption="plural(p.movie_count, 'filme', 'filmes') + ' no catálogo'" />
    </div>
    <Pager :page="page" :pages="people.data.pages" @go="(p) => set({ page: p })" />
  </Status>
</template>
