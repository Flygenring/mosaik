<script setup lang="ts">
import {computed, onMounted, ref, watch} from 'vue'
import type {MosaicGrid} from '../types/mosaic'
import {optimiseDotsLayout, renderDotsCanvas, summarizeDotsParts,} from '../utils/dotsGenerator'
import {usePdfExport} from '../composables/usePdfExport'


const props = withDefaults(
	defineProps<{
		grid: MosaicGrid;
		minColorCount?: number;
	}>(),
	{minColorCount: 1}
)

const useQuarterTiles = ref(true)
const use2x2Tiles = ref(true)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const {isExportingPdf, triggerPdfExport} = usePdfExport()

const placements = computed(() =>
	optimiseDotsLayout(props.grid, useQuarterTiles.value, use2x2Tiles.value, props.minColorCount)
)

const partsList = computed(() => summarizeDotsParts(placements.value))

const totalTilesCount = computed(() =>
	partsList.value.reduce((sum, item) => sum + item.count, 0)
)

function draw() {
	if(canvasRef.value && props.grid.length) {
		renderDotsCanvas(canvasRef.value, props.grid, placements.value)
	}
}

function downloadDotsPng() {
	if(!canvasRef.value) return
	const padding = 24
	const lineHeight = 22
	const headerHeight = 40
	const legendHeight = partsList.value.length * lineHeight + 50

	const exportCanvas = document.createElement('canvas')
	exportCanvas.width = Math.max(canvasRef.value.width + padding * 2, 560)
	exportCanvas.height = canvasRef.value.height + headerHeight + legendHeight + padding * 2

	const ctx = exportCanvas.getContext('2d')
	if(!ctx) return

	ctx.fillStyle = '#ffffff'
	ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height)

	ctx.fillStyle = '#111827'
	ctx.font = 'bold 18px system-ui, sans-serif'
	ctx.fillText(`LEGO DOTS Multi-Shape Template (${totalTilesCount.value} total tiles)`, padding, padding + 18)

	ctx.drawImage(canvasRef.value, padding, padding + headerHeight)

	let cursorY = padding + headerHeight + canvasRef.value.height + 30
	ctx.font = 'bold 14px system-ui, sans-serif'
	ctx.fillText('Required DOTS Tiles by Colour & Shape:', padding, cursorY)
	cursorY += 16

	ctx.font = '13px monospace'
	for(const item of partsList.value) {
		cursorY += lineHeight
		ctx.fillStyle = item.color.hex
		ctx.fillRect(padding, cursorY - 12, 14, 14)
		ctx.strokeStyle = '#333'
		ctx.strokeRect(padding, cursorY - 12, 14, 14)

		ctx.fillStyle = '#111827'
		const codePrefix = item.color.code ? `[${item.color.code}] ` : ''
		const line = `${(codePrefix + item.color.name).padEnd(28)} | ${item.shapeLabel.padEnd(24)} | Qty: ${item.count}`
		ctx.fillText(line, padding + 24, cursorY)
	}

	const link = document.createElement('a')
	link.download = 'lego-dots-template.png'
	link.href = exportCanvas.toDataURL('image/png')
	link.click()
}

function downloadDotsPdf() {
	triggerPdfExport({
		mode: 'dots',
		title: 'LEGO DOTS Multi-Shape Template',
		subtitle: `Grid: ${props.grid[0]?.length ?? 0} × ${props.grid.length} | Total Tiles: ${totalTilesCount.value}`,
		grid: props.grid,
		summary: [],
		dotsPlacements: placements.value,
		dotsParts: partsList.value,
	})
}

watch([() => props.grid, useQuarterTiles, use2x2Tiles], draw, {deep: true})
onMounted(draw)
</script>

<template>
	<div>
		<div class="toolbar">
			<div class="dots-options">
				<label class="checkbox-label">
					<input type="checkbox" v-model="useQuarterTiles"/>
					<span>Smooth diagonal edges with <strong>1×1 Quarter-Circles</strong></span>
				</label>

				<label class="checkbox-label">
					<input type="checkbox" v-model="use2x2Tiles"/>
					<span>Merge solid blocks into <strong>2×2 Round Tiles</strong></span>
				</label>
			</div>

			<p><em>Export DOTS Sheet ({{ totalTilesCount }} tiles)</em></p>
			<div class="btn-group">
				<button type="button" @click="downloadDotsPng">Export PNG</button>
				<button :disabled="isExportingPdf" class="primary" type="button" @click="downloadDotsPdf">
					{{ isExportingPdf ? 'Generating PDF...' : `Export Vector PDF (${totalTilesCount} tiles)` }}
				</button>
			</div>
		</div>

		<canvas ref="canvasRef"></canvas>

		<h4>LEGO DOTS Parts Summary ({{ totalTilesCount }} Tiles Total)</h4>
		<table>
			<thead>
			<tr>
				<th>Color</th>
				<th>Tile Shape</th>
				<th>Quantity</th>
			</tr>
			</thead>
			<tbody>
			<tr v-for="item in partsList" :key="item.key">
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
	gap: 1rem;
}

.dots-options {
	display: flex;
	flex-wrap: wrap;
	gap: 1.25rem;
}

.checkbox-label {
	display: inline-flex;
	align-items: center;
	gap: 0.4rem;
	cursor: pointer;
	font-size: 0.9rem;
}
</style>

