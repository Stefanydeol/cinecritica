<script setup>
import { computed } from 'vue';

// Pôster ou foto; sem imagem, mostra um fundo colorido (sempre a mesma cor para o mesmo texto) com o texto
const props = defineProps({
  src: { type: String, default: null },
  text: { type: String, required: true },
  sub: { type: String, default: null },
});

const background = computed(() => {
  const hue = [...props.text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 0);
  return `linear-gradient(160deg, hsl(${hue} 50% 34%), hsl(${(hue + 50) % 360} 55% 18%))`;
});
</script>

<template>
  <img v-if="src" class="cover" :src="src" :alt="text" loading="lazy" />
  <div v-else class="cover ph" :style="{ background }" role="img" :aria-label="text">
    {{ text }}<small v-if="sub">{{ sub }}</small>
  </div>
</template>
