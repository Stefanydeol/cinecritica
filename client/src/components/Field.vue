<script setup>
import { useId } from 'vue';

// Rótulo + campo de texto ligados por id. Atributos extras (type, autocomplete…) vão para o <input>.
defineOptions({ inheritAttrs: false });
defineProps({ label: { type: String, required: true }, modelValue: { type: String, default: '' } });
defineEmits(['update:modelValue']);
const id = useId();
</script>

<template>
  <label :for="id">{{ label }}</label>
  <input :id="id" v-bind="$attrs" :value="modelValue" @input="$emit('update:modelValue', $event.target.value)" />
</template>
