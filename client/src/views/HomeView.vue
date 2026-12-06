<script setup>
import { api } from '../api.js';
import { useLoad } from '../composables.js';
import MovieCard from '../components/MovieCard.vue';
import Status from '../components/Status.vue';

const home = useLoad(async () => {
  const [trending, top] = await Promise.all([api('/movies/trending'), api('/movies?sort=rating&limit=6')]);
  return { trending: trending.movies, top: top.movies };
});
</script>

<template>
  <Status :state="home">
    <section class="hero">
      <h1>Descubra, avalie e comente filmes</h1>
      <p>Veja o que está em alta, explore o catálogo completo e guarde suas avaliações no seu perfil.</p>
    </section>

    <div class="section-head"><h2>🔥 Em alta agora</h2></div>
    <div class="rail">
      <MovieCard v-for="(m, i) in home.data.trending" :key="m.id" :movie="m" :rank="i + 1" />
    </div>

    <div class="section-head">
      <h2>⭐ Mais bem avaliados</h2>
      <router-link class="muted" :to="{ path: '/catalogo', query: { sort: 'rating' } }">Ver todos →</router-link>
    </div>
    <div class="grid">
      <MovieCard v-for="m in home.data.top" :key="m.id" :movie="m" />
    </div>
  </Status>
</template>
