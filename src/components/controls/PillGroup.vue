<script setup lang="ts" generic="T extends string">
export interface PillOption<V extends string> {
	value: V;
	label: string;
}

defineProps<{
	options: readonly PillOption<T>[];
}>()

const modelValue = defineModel<T>({required: true})
</script>

<template>
	<div class="pill-group" role="group">
		<button
			v-for="option in options"
			:key="option.value"
			type="button"
			:class="['pill', { active: modelValue === option.value }]"
			:aria-pressed="modelValue === option.value"
			@click="modelValue = option.value"
		>
			{{ option.label }}
		</button>
	</div>
</template>

<style scoped>
.pill-group {
	display: inline-flex;
	background: #f3f4f6;
	border: 1px solid #d1d5db;
	border-radius: 9999px;
	padding: 2px;
}

.pill {
	border: none;
	background: transparent;
	color: #374151;
	padding: 0.25rem 0.7rem;
	border-radius: 9999px;
	font-size: 0.85rem;
	cursor: pointer;
	transition: background 0.15s,
	color 0.15s;
}

.pill:hover {
	color: #111827;
}

.pill.active {
	background: #ffffff;
	color: #111827;
	font-weight: 600;
	box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}
</style>
