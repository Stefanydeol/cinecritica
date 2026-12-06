<script setup>
import { ref, watch } from 'vue';
import { api } from '../api.js';
import { toast } from '../store.js';
import { useAction } from '../composables.js';

const props = defineProps({
  movieId: { type: [String, Number], required: true },
  initial: { type: Object, default: null }, // { rating, text } da avaliação já feita, se existir
});
const emit = defineEmits(['changed']);

const rating = ref(0);
const text = ref('');
const action = useAction();

// Preenche o formulário quando a avaliação existente chega (ou muda)
watch(
  () => props.initial,
  (review) => {
    rating.value = review?.rating ?? 0;
    text.value = review?.text ?? '';
    action.error = '';
  },
  { immediate: true }
);

const save = () =>
  action.run(async () => {
    await api(`/movies/${props.movieId}/review`, { method: 'PUT', body: { rating: rating.value, text: text.value } });
    toast('Avaliação salva!');
    emit('changed');
  });

const remove = () =>
  confirm('Excluir sua avaliação deste filme?') &&
  action.run(async () => {
    await api(`/movies/${props.movieId}/review`, { method: 'DELETE' });
    toast('Avaliação excluída.');
    emit('changed');
  });
</script>

<template>
  <div>
    <label>Sua nota (1 a 10)</label>
    <div class="rate-row" role="radiogroup" aria-label="Nota">
      <button
        v-for="n in 10"
        :key="n"
        type="button"
        role="radio"
        :aria-checked="rating === n"
        :class="{ on: rating === n }"
        @click="rating = n"
      >
        {{ n }}
      </button>
    </div>

    <label for="review-text">Sua crítica (opcional)</label>
    <textarea id="review-text" v-model="text" maxlength="3000" placeholder="O que você achou do filme?"></textarea>

    <div class="actions">
      <button type="button" class="btn primary" :disabled="action.busy" @click="save">
        {{ initial ? 'Atualizar avaliação' : 'Publicar avaliação' }}
      </button>
      <button v-if="initial" type="button" class="btn danger" @click="remove">Excluir</button>
    </div>
    <p class="error">{{ action.error }}</p>
  </div>
</template>
