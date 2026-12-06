<script setup>
// Mostra "Carregando…" ou o erro de um useLoad; só renderiza o conteúdo (slot) quando os dados chegaram
defineProps({ state: { type: Object, required: true } });
</script>

<template>
  <p v-if="state.loading" class="muted">Carregando…</p>
  <div v-else-if="state.error" class="empty">{{ state.error }}</div>
  <slot v-else />
</template>
