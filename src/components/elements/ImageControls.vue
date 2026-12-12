<script setup lang="ts">
import sampleUrl from '../../assets/nyan-cat.jpg'
import {GRID_LIMITS} from '../../data/appConfig'
import {useI18n} from '../../composables/useI18n.ts'

const {t} = useI18n()

const gridWidth = defineModel<number>('gridWidth', {required: true})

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
	const response = await fetch(sampleUrl)
	const blob = await response.blob()
	const file = new File([blob], 'nyan-cat.jpg', {type: blob.type || 'image/jpg'})
	emit('file-selected', file)
}
</script>

<template>
	<section class="card">
		<h3>{{ t('controls.title') }}</h3>
		<div class="control-row">
			<label>
				<strong>{{ t('controls.upload') }}</strong>
				<input accept="image/*" type="file" @change="onFileChange"/>
			</label>

			<button type="button" @click="loadSampleImage">
				{{ t('controls.sample') }}
			</button>

			<label>
				<strong>{{ t('controls.width', {width: gridWidth}) }}</strong>
				<input
					v-model.number="gridWidth"
					:min="GRID_LIMITS.minWidth"
					:max="GRID_LIMITS.maxWidth"
					type="range"
					@change="emit('update-settings')"
				/>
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
</style>
