<script setup>
import Cover from './Cover.vue';

// caption: texto pequeno sob o nome (personagem, ou quantidade de filmes)
defineProps({ person: { type: Object, required: true }, caption: { type: String, default: null } });
</script>

<template>
  <router-link class="card" :to="{ name: 'person', params: { id: person.id } }">
    <Cover :src="person.photo_url" :text="person.name" />
    <h3>{{ person.name }}</h3>
    <div class="meta">{{ caption }}</div>
  </router-link>
</template>
