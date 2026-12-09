<script setup lang="ts">
const gridWidth = defineModel<number>('gridWidth', {required: true})
const useDithering = defineModel<boolean>('useDithering', {required: true})

const emit = defineEmits<{
	(e: 'file-selected', file: File): void;
	(e: 'update-settings'): void;
}>()

function onFileChange(event: Event) {
	const input = event.target as HTMLInputElement
	const file = input.files?.[0]
	if(file) emit('file-selected', file)
}

async function loadSampleImage() {
	const response = await fetch('nyan-cat.jpg');
	const blob = await response.blob();
	const file = new File([blob], 'nyan-cat.jpg', { type: blob.type || 'image/jpg' });
	emit('file-selected', file);
}
</script>

<template>
	<section class="card">
		<h3>1. Image & Grid Settings</h3>
		<div class="control-row">
			<label>
				<strong>Upload Image:</strong>
				<input type="file" accept="image/*" @change="onFileChange"/>
			</label>

			<button type="button" @click="loadSampleImage">
				Try sample image
			</button>

			<label>
				<strong>Width ({{ gridWidth }} units):</strong>
				<input
					type="range"
					v-model.number="gridWidth"
					min="16"
					max="80"
					@change="emit('update-settings')"
				/>
			</label>

			<label class="checkbox-label">
				<input
					type="checkbox"
					v-model="useDithering"
					@change="emit('update-settings')"
				/>
				<span>Floyd-Steinberg Dithering (smoother gradients)</span>
			</label>
		</div>
	</section>
</template>

<style scoped>
.card {
	background: #fff;
	border: 1px solid #e5e7eb;
	border-radius: 8px;
	padding: 1rem 1.25rem;
	margin-bottom: 1rem;
}

.control-row {
	display: flex;
	flex-wrap: wrap;
	gap: 1.5rem;
	align-items: center;
}

.checkbox-label {
	display: inline-flex;
	align-items: center;
	gap: 0.4rem;
	cursor: pointer;
}
</style>
