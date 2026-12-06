<script setup>
import { api } from '../api.js';
import { useLoad } from '../composables.js';
import { plural } from '../utils.js';
import Cover from '../components/Cover.vue';
import MovieCard from '../components/MovieCard.vue';
import Status from '../components/Status.vue';

const props = defineProps({ id: { type: String, required: true } });
const person = useLoad(() => api('/people/' + props.id));
</script>

<template>
  <Status :state="person">
    <div class="person-head">
      <div class="person-head-photo"><Cover :src="person.data.person.photo_url" :text="person.data.person.name" /></div>
      <div>
        <h1>{{ person.data.person.name }}</h1>
        <p class="muted">
          {{ plural(person.data.movies.length, 'filme', 'filmes') }} no catálogo ·
          <router-link to="/atores"><b>Todos os atores</b></router-link>
        </p>
      </div>
    </div>

    <h2>Filmografia</h2>
    <div class="grid">
      <div v-for="m in person.data.movies" :key="m.id">
        <MovieCard :movie="m" />
        <div v-if="m.character" class="meta muted" style="font-size: 0.8rem">como {{ m.character }}</div>
      </div>
    </div>
  </Status>
</template>
