<script setup>
import { ref, computed } from 'vue';
import { api } from '../api.js';
import { session } from '../store.js';
import { useLoad } from '../composables.js';
import { formatDate, formatDateTime, plural, runtimeText } from '../utils.js';
import Cover from '../components/Cover.vue';
import LibraryButtons from '../components/LibraryButtons.vue';
import PersonCard from '../components/PersonCard.vue';
import ReviewForm from '../components/ReviewForm.vue';
import Status from '../components/Status.vue';
import Tabs from '../components/Tabs.vue';

const props = defineProps({ id: { type: String, required: true } });

// Recarrega ao fazer login/logout (a nota e a biblioteca mudam)
const detail = useLoad(() => api('/movies/' + props.id), () => session.user?.id);
const tab = ref('elenco');

const movie = computed(() => detail.data.movie);
const tabs = computed(() => [
  { id: 'elenco', label: 'Elenco' },
  { id: 'avaliacoes', label: `Avaliações (${detail.data.reviews.length})` },
  { id: 'avaliar', label: detail.data.myReview ? 'Sua avaliação' : 'Avaliar' },
]);
</script>

<template>
  <Status :state="detail">
    <article class="detail">
      <div><Cover :src="movie.poster_url" :text="movie.title" :sub="movie.year" /></div>
      <div>
        <h1>{{ movie.title }}</h1>
        <p v-if="movie.original_title && movie.original_title !== movie.title" class="muted">
          Título original: {{ movie.original_title }}
        </p>
        <div class="chips">
          <span v-for="g in movie.genres" :key="g" class="badge">{{ g }}</span>
        </div>

        <p style="margin-top: 16px">
          <span v-if="movie.review_count" class="score">
            ★ {{ movie.avg_rating }}<small>/10 · {{ plural(movie.review_count, 'avaliação', 'avaliações') }}</small>
          </span>
          <span v-else class="muted">Ainda sem avaliações. Seja o primeiro!</span>
        </p>

        <LibraryButtons v-model:status="detail.data.libraryStatus" :movie-id="id" />

        <p>{{ movie.synopsis || 'Sinopse não disponível.' }}</p>

        <dl class="facts">
          <dt>Lançamento</dt>
          <dd>{{ formatDate(movie.release_date) }}</dd>
          <dt>Duração</dt>
          <dd>{{ runtimeText(movie.runtime) }}</dd>
          <template v-if="movie.director">
            <dt>Direção</dt>
            <dd>{{ movie.director }}</dd>
          </template>
        </dl>
      </div>
    </article>

    <Tabs v-model="tab" :tabs="tabs" />

    <div v-if="tab === 'elenco'" role="tabpanel">
      <p v-if="!movie.cast_members.length" class="muted">Elenco não disponível.</p>
      <div v-else class="grid">
        <PersonCard v-for="p in movie.cast_members" :key="p.id" :person="p" :caption="p.character" />
      </div>
    </div>

    <div v-else-if="tab === 'avaliar'" class="panel" role="tabpanel">
      <ReviewForm v-if="session.user" :movie-id="id" :initial="detail.data.myReview" @changed="detail.load" />
      <p v-else>
        Para avaliar, <router-link to="/login"><b>entre na sua conta</b></router-link> ou
        <router-link to="/cadastro"><b>crie uma</b></router-link>.
      </p>
    </div>

    <div v-else class="panel" role="tabpanel">
      <p v-if="!detail.data.reviews.length" class="muted">Nenhuma avaliação ainda.</p>
      <div v-for="r in detail.data.reviews" :key="r.id" class="review">
        <header>
          <span class="avatar">{{ r.user_name.charAt(0).toUpperCase() }}</span>
          <b>{{ r.user_name }}{{ r.mine ? ' (você)' : '' }}</b>
          <span class="stars">★ {{ r.rating }}/10</span>
          <span class="muted">{{ formatDateTime(r.updated_at) }}</span>
        </header>
        <p v-if="r.text">{{ r.text }}</p>
      </div>
    </div>
  </Status>
</template>
