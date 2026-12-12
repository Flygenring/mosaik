<script setup lang="ts">
import {onMounted, ref, watch} from 'vue'
import type {ColorRequirement, MosaicGrid} from '../../types/mosaic.ts'
import {exportCanvasWithLegend, renderNormalMosaic} from '../../utils/canvasRenderers.ts'
import {usePdfExport} from '../../composables/usePdfExport.ts'

import {useI18n} from '../../composables/useI18n.ts'
const {t} = useI18n()

const props = defineProps<{
	grid: MosaicGrid;
	summary: ColorRequirement[];
}>()

const canvasRef = ref<HTMLCanvasElement | null>(null)
const {isExportingPdf, triggerPdfExport} = usePdfExport()

function draw() {
	if(canvasRef.value && props.grid.length) {
		renderNormalMosaic(canvasRef.value, props.grid)
	}
}

function downloadPng() {
	if(!canvasRef.value) return
	exportCanvasWithLegend(canvasRef.value, 'mosaic-artwork.png', 'Mosaic Preview', props.summary, 'mosaic')
}

function downloadPdf() {
	triggerPdfExport({
		mode: 'mosaic',
		title: t('tab.mosaic'),
		subtitle: t('mosaic.dimensions', {columns: props.grid[0]?.length ?? 0, rows: props.grid.length}),
		grid: props.grid,
		summary: props.summary,
	})
}

watch(() => props.grid, draw, {deep: true})
onMounted(draw)
</script>

<template>
	<div>
		<div class="toolbar">
			<span class="meta">{{ t('mosaic.dimensions', {columns: grid[0]?.length ?? 0, rows: grid.length}) }}</span>

			<div class="btn-group">
				<button type="button" @click="downloadPng">{{ t('export.png') }}</button>
				<button :disabled="isExportingPdf" class="primary" type="button" @click="downloadPdf">
					{{ isExportingPdf ? t('export.pdfGenerating') : t('export.pdf') }}
				</button>
			</div>
		</div>
		<canvas ref="canvasRef"></canvas>
	</div>
</template>

<style scoped>
.toolbar {
	display: flex;
	justify-content: space-between;
	align-items: center;
}
</style>
