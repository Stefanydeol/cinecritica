<script setup>
import { ref, computed, watch } from 'vue';
import { api } from '../api.js';
import { useLoad, useUrlQuery } from '../composables.js';
import { plural } from '../utils.js';
import MovieCard from '../components/MovieCard.vue';
import Pager from '../components/Pager.vue';
import Status from '../components/Status.vue';

const { route, page, set } = useUrlQuery('/catalogo', { sort: 'popular', page: 1 });

const FILTERS = ['q', 'genre', 'director', 'actor', 'year_from', 'year_to'];
const sort = computed(() => route.query.sort || 'popular');
const hasFilters = computed(() => FILTERS.some((k) => route.query[k]));

// A URL é a fonte da verdade: qualquer mudança nela recarrega a lista (e não busca nada ao sair da página)
const catalog = useLoad(
  () => api('/movies?' + new URLSearchParams({ limit: 12, ...route.query })),
  () => route.name === 'catalog' && route.query
);

const genres = ref([]);
const directors = ref([]);
api('/genres').then((r) => (genres.value = r.genres));
api('/directors').then((r) => (directors.value = r.directors));

// Campos de texto dos filtros, sempre preenchidos a partir da URL
const directorText = ref('');
const actorText = ref('');
const yearFrom = ref('');
const yearTo = ref('');
const actorOptions = ref([]);
const actorHint = ref('');

watch(
  () => route.query,
  (query) => {
    directorText.value = query.director || '';
    actorText.value = query.actor_name || '';
    yearFrom.value = query.year_from || '';
    yearTo.value = query.year_to || '';
    actorHint.value = '';
  },
  { immediate: true }
);

// Sugestões de atores enquanto digita
let timer;
function onActorInput() {
  actorHint.value = '';
  clearTimeout(timer);
  timer = setTimeout(async () => {
    const text = actorText.value.trim();
    actorOptions.value = text.length < 2 ? [] : (await api(`/people?q=${encodeURIComponent(text)}&limit=10`)).people;
  }, 250);
}

// O filtro de ator usa o id; por isso o texto precisa ser um nome da lista de sugestões
function applyActor() {
  const text = actorText.value.trim();
  const match = actorOptions.value.find((p) => p.name.toLowerCase() === text.toLowerCase());
  if (text && !match) actorHint.value = 'Escolha um ator da lista de sugestões.';
  else set({ actor: match?.id, actor_name: match?.name, page: 1 });
}

const applyYears = () => set({ year_from: yearFrom.value, year_to: yearTo.value, page: 1 });
const applyDirector = () => set({ director: directorText.value.trim(), page: 1 });
const clearFilters = () => set(Object.fromEntries([...FILTERS, 'actor_name', 'page'].map((k) => [k, ''])));
</script>

<template>
  <h1>Catálogo</h1>
  <p class="muted">
    {{ plural(catalog.data?.total ?? 0, 'filme', 'filmes') }}<template v-if="route.query.q"> para “{{ route.query.q }}”</template>
  </p>

  <div class="filters">
    <select :value="route.query.genre || ''" aria-label="Gênero" @change="set({ genre: $event.target.value, page: 1 })">
      <option value="">Todos os gêneros</option>
      <option v-for="g in genres" :key="g" :value="g">{{ g }}</option>
    </select>
    <select :value="sort" aria-label="Ordenar" @change="set({ sort: $event.target.value, page: 1 })">
      <option value="popular">Mais populares</option>
      <option value="rating">Melhor avaliados</option>
      <option value="recent">Lançamentos recentes</option>
      <option value="title">Ordem alfabética</option>
    </select>
  </div>

  <div class="filters filters-extra">
    <div class="filter-field">
      <label for="f-director">Diretor</label>
      <input
        id="f-director"
        v-model="directorText"
        list="directors-list"
        placeholder="Ex.: Christopher Nolan"
        autocomplete="off"
        @change="applyDirector"
        @keydown.enter.prevent="applyDirector"
      />
      <datalist id="directors-list">
        <option v-for="d in directors" :key="d.name" :value="d.name">{{ plural(d.count, 'filme', 'filmes') }}</option>
      </datalist>
    </div>

    <div class="filter-field">
      <label for="f-actor">Ator</label>
      <input
        id="f-actor"
        v-model="actorText"
        list="actors-list"
        placeholder="Digite o nome do ator"
        autocomplete="off"
        @input="onActorInput"
        @change="applyActor"
        @keydown.enter.prevent="applyActor"
      />
      <datalist id="actors-list">
        <option v-for="p in actorOptions" :key="p.id" :value="p.name"></option>
      </datalist>
      <span v-if="actorHint" class="hint">{{ actorHint }}</span>
    </div>

    <div class="filter-field filter-years">
      <label for="f-year-from">Ano de lançamento</label>
      <div class="years-row">
        <input id="f-year-from" v-model="yearFrom" type="number" min="1888" max="2100" placeholder="de" @change="applyYears" />
        <span class="muted">até</span>
        <input id="f-year-to" v-model="yearTo" type="number" min="1888" max="2100" placeholder="até" aria-label="Ano final" @change="applyYears" />
      </div>
    </div>

    <button v-if="hasFilters" type="button" class="btn small" @click="clearFilters">Limpar filtros</button>
  </div>

  <Status :state="catalog">
    <div v-if="!catalog.data.movies.length" class="empty">Nenhum filme encontrado com esses filtros.</div>
    <div v-else class="grid">
      <MovieCard v-for="m in catalog.data.movies" :key="m.id" :movie="m" />
    </div>
    <Pager :page="page" :pages="catalog.data.pages" @go="(p) => set({ page: p })" />
  </Status>
</template>
