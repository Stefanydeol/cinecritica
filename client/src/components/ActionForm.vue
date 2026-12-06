<script setup>
// Formulário com mensagem de erro e botão de envio, ligado a um useAction
defineProps({ action: { type: Object, required: true }, label: { type: String, required: true } });
defineEmits(['submit']);
</script>

<template>
  <form novalidate @submit.prevent="$emit('submit')">
    <slot />
    <p class="error">{{ action.error }}</p>
    <div class="actions">
      <button class="btn primary" :disabled="action.busy">{{ label }}</button>
    </div>
  </form>
</template>
