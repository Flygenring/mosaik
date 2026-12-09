<script setup lang="ts">
import {onMounted, ref, watch} from 'vue'
import type {ColorRequirement, MosaicGrid} from '../types/mosaic'
import {exportCanvasWithLegend, renderNormalMosaic} from '../utils/canvasRenderers'

const props = defineProps<{
	grid: MosaicGrid;
	summary: ColorRequirement[];
}>()

const canvasRef = ref<HTMLCanvasElement | null>(null)

function draw() {
	if(canvasRef.value && props.grid.length) {
		renderNormalMosaic(canvasRef.value, props.grid)
	}
}

function downloadPng() {
	if(!canvasRef.value) return
	exportCanvasWithLegend(canvasRef.value, 'mosaic-artwork.png', 'Mosaic Preview', props.summary, 'mosaic')
}

watch(() => props.grid, draw, {deep: true})
onMounted(draw)
</script>

<template>
	<div>
		<div class="toolbar">
			<span><strong>Dimensions:</strong> {{ grid[0]?.length ?? 0 }} × {{ grid.length }} tiles</span>
			<button type="button" class="primary" @click="downloadPng">Export Mosaic PNG</button>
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
