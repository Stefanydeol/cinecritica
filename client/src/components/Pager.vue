<script setup>
defineProps({ page: { type: Number, required: true }, pages: { type: Number, required: true } });
defineEmits(['go']);
</script>

<template>
  <div v-if="pages > 1" class="pager">
    <button v-if="page > 1" type="button" class="btn small" @click="$emit('go', page - 1)">← Anterior</button>
    <span class="muted">Página {{ page }} de {{ pages }}</span>
    <button v-if="page < pages" type="button" class="btn small" @click="$emit('go', page + 1)">Próxima →</button>
  </div>
</template>
