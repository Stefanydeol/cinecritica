<script setup>
import { api } from '../api.js';
import { session, toast } from '../store.js';
import { useAction } from '../composables.js';

// Botões "Quero assistir" e "Marcar como assistido"; clicar de novo no botão ativo remove da biblioteca
const props = defineProps({
  movieId: { type: [String, Number], required: true },
  status: { type: String, default: null }, // 'watchlist' | 'watched' | null
});
const emit = defineEmits(['update:status']);

const OPTIONS = [
  { id: 'watchlist', off: '＋ Quero assistir', on: '✓ Na lista Quero assistir', message: 'Adicionado a "Quero assistir".' },
  { id: 'watched', off: 'Marcar como assistido', on: '✓ Já assisti', message: 'Marcado como assistido.' },
];

const action = useAction(toast);

const toggle = (option) =>
  action.run(async () => {
    const status = props.status === option.id ? null : option.id;
    await api(`/movies/${props.movieId}/library`, { method: 'PUT', body: { status } });
    emit('update:status', status);
    toast(status ? option.message : 'Removido da biblioteca.');
  });
</script>

<template>
  <div v-if="session.user" class="lib-actions">
    <button
      v-for="o in OPTIONS"
      :key="o.id"
      type="button"
      class="btn toggle"
      :class="{ on: status === o.id }"
      :aria-pressed="status === o.id"
      :disabled="action.busy"
      @click="toggle(o)"
    >
      {{ status === o.id ? o.on : o.off }}
    </button>
  </div>
  <div v-else class="lib-actions">
    <router-link class="btn small" to="/login">Entre para salvar na sua biblioteca</router-link>
  </div>
</template>
