<script setup lang="ts">
import {onMounted, ref, watch} from 'vue'
import type {ColorRequirement, MosaicGrid} from '../types/mosaic'
import {exportCanvasWithLegend, renderNormalMosaic} from '../utils/canvasRenderers'
import {usePdfExport} from '../composables/usePdfExport'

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
		title: 'Mosaic Artwork Pattern',
		subtitle: `Dimensions: ${props.grid[0]?.length ?? 0} × ${props.grid.length} tiles`,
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
			<span><strong>Dimensions:</strong> {{ grid[0]?.length ?? 0 }} × {{ grid.length }} tiles</span>

			<div class="btn-group">
				<button type="button" @click="downloadPng">Export PNG</button>
				<button :disabled="isExportingPdf" class="primary" type="button" @click="downloadPdf">
					{{ isExportingPdf ? 'Generating PDF...' : 'Export Vector PDF' }}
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
