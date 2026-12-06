<script setup>
import { ref, computed } from 'vue';
import { api } from '../api.js';
import { toast } from '../store.js';
import { useAction, useLoad } from '../composables.js';
import MovieCard from '../components/MovieCard.vue';
import Status from '../components/Status.vue';
import Tabs from '../components/Tabs.vue';

const library = useLoad(() => api('/library'));
const action = useAction(toast);
const tab = ref('watchlist');

const tabs = computed(() => [
  { id: 'watchlist', label: `Quero assistir (${library.data.counts.watchlist})` },
  { id: 'watched', label: `Assistidos (${library.data.counts.watched})` },
]);
const movies = computed(() => library.data.movies.filter((m) => m.status === tab.value));

// O que o botão principal de cada aba faz com o filme
const MOVES = {
  watchlist: { status: 'watched', label: 'Já assisti', message: 'Marcado como assistido.' },
  watched: { status: 'watchlist', label: 'Quero rever', message: 'Movido para Quero assistir.' },
};

const setStatus = (movie, status, message) =>
  action.run(async () => {
    await api(`/movies/${movie.id}/library`, { method: 'PUT', body: { status } });
    toast(message);
    await library.load();
  });
</script>

<template>
  <h1>Minha biblioteca</h1>
  <p class="muted">Os filmes que você quer ver e os que já assistiu.</p>

  <Status :state="library">
    <Tabs v-model="tab" :tabs="tabs" />

    <div v-if="!movies.length" class="empty">
      {{ tab === 'watchlist' ? 'Sua lista "Quero assistir" está vazia.' : 'Você ainda não marcou nenhum filme como assistido.' }}<br />
      <router-link class="btn primary" style="margin-top: 12px" to="/catalogo">Explorar catálogo</router-link>
    </div>

    <div v-else class="grid">
      <div v-for="m in movies" :key="m.id" class="lib-item">
        <MovieCard :movie="m" />

        <div v-if="tab === 'watched'" class="meta" style="margin-top: 4px">
          <span v-if="m.my_rating" class="stars">Sua nota: ★ {{ m.my_rating }}/10</span>
          <router-link v-else class="muted" :to="{ name: 'movie', params: { id: m.id } }">Ainda sem nota. Avaliar →</router-link>
        </div>

        <div class="lib-item-actions">
          <button
            type="button"
            class="btn small"
            :class="{ primary: tab === 'watchlist' }"
            @click="setStatus(m, MOVES[tab].status, MOVES[tab].message)"
          >
            {{ MOVES[tab].label }}
          </button>
          <button type="button" class="btn small danger" @click="setStatus(m, null, 'Removido da biblioteca.')">Remover</button>
        </div>
      </div>
    </div>
  </Status>
</template>
