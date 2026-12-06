<script setup>
import Cover from './Cover.vue';

defineProps({ movie: { type: Object, required: true }, rank: { type: Number, default: 0 } });
</script>

<template>
  <router-link class="card" :to="{ name: 'movie', params: { id: movie.id } }">
    <span v-if="rank" class="rank">{{ rank }}</span>
    <Cover :src="movie.poster_url" :text="movie.title" :sub="movie.year" />
    <h3>{{ movie.title }}</h3>
    <div class="meta">
      {{ movie.year }} ·
      <template v-if="movie.review_count">
        <span class="stars">★ {{ movie.avg_rating }}</span>
        <span class="muted"> ({{ movie.review_count }})</span>
      </template>
      <span v-else class="muted">Sem notas</span>
    </div>
  </router-link>
</template>
