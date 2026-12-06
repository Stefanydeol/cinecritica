<script setup>
// Abas: tabs = [{ id, label }]; v-model = id da aba ativa
defineProps({ tabs: { type: Array, required: true }, modelValue: { type: String, required: true } });
defineEmits(['update:modelValue']);
</script>

<template>
  <div class="tabs" role="tablist">
    <button
      v-for="t in tabs"
      :key="t.id"
      type="button"
      role="tab"
      :aria-selected="modelValue === t.id"
      :class="{ on: modelValue === t.id }"
      @click="$emit('update:modelValue', t.id)"
    >
      {{ t.label }}
    </button>
  </div>
</template>
