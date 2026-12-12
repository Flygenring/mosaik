<script setup lang="ts">
import {useI18n} from '../../composables/useI18n.ts'

withDefaults(
	defineProps<{
		isExportingPdf: boolean;
		hasLegendExport?: boolean;
	}>(),
	{
		hasLegendExport: false,
	}
)

const emit = defineEmits<{
	(e: 'export-png'): void;
	(e: 'export-pdf'): void;
}>()

const {t} = useI18n()
</script>

<template>
	<div class="toolbar">
		<div class="toolbar-controls">
			<slot/>
		</div>

		<div class="button-group">
			<button type="button" @click="emit('export-png')">
				{{ t(hasLegendExport ? 'export.pngLegend' : 'export.png') }}
			</button>
			<button type="button" class="primary" :disabled="isExportingPdf" @click="emit('export-pdf')">
				{{ isExportingPdf ? t('export.pdfGenerating') : t('export.pdf') }}
			</button>
		</div>
	</div>
</template>

<style scoped>
.toolbar {
	display: flex;
	justify-content: space-between;
	align-items: center;
	flex-wrap: wrap;
	gap: 0.75rem;
}

.toolbar-controls {
	display: flex;
	align-items: center;
	flex-wrap: wrap;
	gap: 0.85rem;
}
</style>
