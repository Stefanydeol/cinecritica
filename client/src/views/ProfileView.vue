<script setup>
import { api } from '../api.js';
import { useLoad } from '../composables.js';
import { formatDateTime } from '../utils.js';
import Cover from '../components/Cover.vue';
import Status from '../components/Status.vue';

const profile = useLoad(() => api('/profile'));
</script>

<template>
  <Status :state="profile">
    <div class="profile-head">
      <span class="avatar">{{ profile.data.user.name.charAt(0).toUpperCase() }}</span>
      <div>
        <h1>{{ profile.data.user.name }}</h1>
        <p class="muted">{{ profile.data.user.email }}</p>
      </div>
    </div>

    <div class="actions" style="margin-top: 14px">
      <router-link class="btn primary small" to="/biblioteca">Minha biblioteca</router-link>
      <router-link class="btn small" to="/conta">Editar conta</router-link>
    </div>

    <div class="stat-row">
      <div class="stat"><b>{{ profile.data.stats.total }}</b>filmes avaliados</div>
      <div class="stat"><b>{{ profile.data.stats.avg_rating ?? '—' }}</b>nota média que você dá</div>
      <div class="stat"><b>{{ profile.data.stats.watched }}</b>assistidos</div>
      <div class="stat"><b>{{ profile.data.stats.watchlist }}</b>quero assistir</div>
    </div>

    <h2>Minhas avaliações</h2>
    <div class="panel">
      <div v-if="!profile.data.reviews.length" class="empty">
        Você ainda não avaliou nenhum filme.<br />
        <router-link class="btn primary" style="margin-top: 12px" to="/catalogo">Explorar catálogo</router-link>
      </div>

      <div v-for="r in profile.data.reviews" :key="r.id" class="profile-review">
        <router-link :to="{ name: 'movie', params: { id: r.movie_id } }">
          <Cover :src="r.poster_url" :text="r.title" :sub="r.release_date?.slice(0, 4)" />
        </router-link>
        <div>
          <router-link :to="{ name: 'movie', params: { id: r.movie_id } }"><b>{{ r.title }}</b></router-link>
          <div>
            <span class="stars">★ {{ r.rating }}/10</span>
            <span class="muted"> · {{ formatDateTime(r.updated_at) }}</span>
          </div>
          <p v-if="r.text">{{ r.text }}</p>
        </div>
      </div>
    </div>
  </Status>
</template>
