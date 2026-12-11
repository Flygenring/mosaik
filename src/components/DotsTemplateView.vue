<script setup lang="ts">
import {computed, onMounted, reactive, ref, watch} from 'vue'
import type {DotsEnabledShapes, MosaicGrid} from '../types/mosaic'
import {DEFAULT_DOTS_SHAPES, optimiseDotsLayout, renderDotsCanvas, summarizeDotsParts,} from '../utils/dotsGenerator'
import {usePdfExport} from '../composables/usePdfExport'

const props = withDefaults(
	defineProps<{
		grid: MosaicGrid;
		minColorCount?: number;
	}>(),
	{minColorCount: 1}
)

const enabledShapes = reactive<DotsEnabledShapes>({...DEFAULT_DOTS_SHAPES})
const canvasRef = ref<HTMLCanvasElement | null>(null)
const {isExportingPdf, triggerPdfExport} = usePdfExport()

const placements = computed(() =>
	optimiseDotsLayout(props.grid, enabledShapes, props.minColorCount)
)

const partsList = computed(() => summarizeDotsParts(placements.value))

const totalTiles = computed(() =>
	partsList.value.reduce((sum, item) => sum + item.count, 0)
)

function draw() {
	if(canvasRef.value && props.grid.length) {
		renderDotsCanvas(canvasRef.value, props.grid, placements.value, 22)
	}
}

function downloadPng() {
	if(!canvasRef.value) return
	const link = document.createElement('a')
	link.download = 'lego-dots-mosaic.png'
	link.href = canvasRef.value.toDataURL('image/png')
	link.click()
}

function downloadPdf() {
	triggerPdfExport({
		mode: 'dots',
		title: 'LEGO DOTS Multi-Shape Pattern',
		subtitle: `Grid: ${props.grid[0]?.length ?? 0} × ${props.grid.length} (${totalTiles.value} tiles)`,
		grid: props.grid,
		summary: [],
		dotsPlacements: placements.value,
		dotsParts: partsList.value,
	})
}

watch([() => props.grid, enabledShapes, () => props.minColorCount], draw, {deep: true})
onMounted(draw)
</script>

<template>
	<div>
		<div class="toolbar">
			<div class="dots-options">
				<span class="options-label"><strong>Allowed shapes:</strong></span>
				<label>
					<input v-model="enabledShapes.round2x2" type="checkbox"/>
					2×2 Round
				</label>
				<label>
					<input v-model="enabledShapes.quarter1x1" type="checkbox"/>
					1×1 Quarter-Circle
				</label>
				<label>
					<input v-model="enabledShapes.square1x1" type="checkbox"/>
					1×1 Square
				</label>
				<label>
					<input v-model="enabledShapes.round1x1" type="checkbox"/>
					1×1 Round
				</label>
			</div>

			<p><em>Export DOTS Sheet ({{ totalTiles }} tiles)</em></p>
			<div class="btn-group">
				<button type="button" @click="downloadPng">Export PNG</button>
				<button type="button" class="primary" :disabled="isExportingPdf" @click="downloadPdf">
					{{ isExportingPdf ? 'Generating PDF...' : 'Export Vector PDF' }}
				</button>
			</div>
		</div>

		<canvas ref="canvasRef"></canvas>

		<h4>LEGO DOTS Parts Summary ({{ totalTiles }} Tiles Total)</h4>
		<table>
			<thead>
			<tr>
				<th>Colour</th>
				<th>Tile shape</th>
				<th>Quantity</th>
			</tr>
			</thead>
			<tbody>
			<tr v-for="(item, idx) in partsList" :key="`${item.color.id}-${item.shapeLabel}-${idx}`">
				<td>
					<span class="color-swatch-box" :style="{ backgroundColor: item.color.hex }"></span>
					<strong v-if="item.color.code">[{{ item.color.code }}]</strong> {{ item.color.name }}
				</td>
				<td>{{ item.shapeLabel }}</td>
				<td>{{ item.count }}</td>
			</tr>
			</tbody>
		</table>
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

.dots-options {
	display: flex;
	flex-wrap: wrap;
	gap: 0.9rem;
	align-items: center;
	font-size: 0.9rem;
}

.options-label {
	color: #374151;
}
</style>
