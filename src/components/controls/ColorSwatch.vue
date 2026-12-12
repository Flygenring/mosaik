<script setup lang="ts">
defineProps<{
	hex: string;
	name: string;
	code?: string;
}>()
</script>

<template>
  <span class="swatch-label">
    <span class="color-swatch-box" :style="{ backgroundColor: hex }"></span>
    <strong v-if="code">[{{ code }}]</strong>
    {{ name }}
  </span>
</template>

<style scoped>
.swatch-label {
	display: inline-flex;
	align-items: center;
	gap: 0.35rem;
}
</style>
