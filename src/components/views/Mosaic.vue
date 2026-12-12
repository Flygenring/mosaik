<script setup lang="ts">
import {onMounted, ref, watch} from 'vue'
import {useI18n} from '../../composables/useI18n'
import {usePdfExport} from '../../composables/usePdfExport'
import type {ColorRequirement, MosaicGrid} from '../../types/mosaic'
import {exportCanvasWithLegend, renderNormalMosaic} from '../../utils/canvasRenderers'
import OutputToolbar from '../elements/OutputToolbar.vue'
import {CANVAS_CELL_PX} from '../../data/appConfig.ts'

const props = defineProps<{
	grid: MosaicGrid;
	summary: ColorRequirement[];
}>()

const {t} = useI18n()
const canvasRef = ref<HTMLCanvasElement | null>(null)
const {isExportingPdf, triggerPdfExport} = usePdfExport()

function draw() {
	if(canvasRef.value && props.grid.length) {
		renderNormalMosaic(canvasRef.value, props.grid, CANVAS_CELL_PX.mosaic)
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
		<OutputToolbar
			:is-exporting-pdf="isExportingPdf"
			@export-png="downloadPng"
			@export-pdf="downloadPdf"
		>
      <span class="meta">
        {{ t('mosaic.dimensions', {columns: grid[0]?.length ?? 0, rows: grid.length}) }}
      </span>
		</OutputToolbar>

		<canvas ref="canvasRef"></canvas>
	</div>
</template>
