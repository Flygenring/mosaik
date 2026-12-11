<script setup lang="ts">
import {computed, onMounted, ref, watch} from 'vue'
import type {DotsEnabledShapes, MosaicGrid} from '../types/mosaic'
import {optimiseDotsLayout, renderDotsCanvas, summarizeDotsParts,} from '../utils/dotsGenerator'
import {usePdfExport} from '../composables/usePdfExport'

type BaseTileMode = 'round' | 'both' | 'square';

const props = withDefaults(
	defineProps<{
		grid: MosaicGrid;
		minColorCount?: number;
	}>(),
	{minColorCount: 1}
)

const use2x2Round = ref(true)
const useQuarter1x1 = ref(true)
const baseTileMode = ref<BaseTileMode>('both')

const enabledShapes = computed<DotsEnabledShapes>(() => ({
	round2x2: use2x2Round.value,
	quarter1x1: useQuarter1x1.value,
	round1x1: baseTileMode.value === 'round' || baseTileMode.value === 'both',
	square1x1: baseTileMode.value === 'square' || baseTileMode.value === 'both',
}))

const canvasRef = ref<HTMLCanvasElement | null>(null)
const {isExportingPdf, triggerPdfExport} = usePdfExport()

const placements = computed(() =>
	optimiseDotsLayout(props.grid, enabledShapes.value, props.minColorCount)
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
				<div class="pill-group" role="group" aria-label="1×1 base tile shape">
					<button
						type="button"
						:class="['pill', { active: baseTileMode === 'round' }]"
						:aria-pressed="baseTileMode === 'round'"
						@click="baseTileMode = 'round'"
					>
						1×1 Round
					</button>
					<button
						type="button"
						:class="['pill', { active: baseTileMode === 'both' }]"
						:aria-pressed="baseTileMode === 'both'"
						@click="baseTileMode = 'both'"
					>
						Both
					</button>
					<button
						type="button"
						:class="['pill', { active: baseTileMode === 'square' }]"
						:aria-pressed="baseTileMode === 'square'"
						@click="baseTileMode = 'square'"
					>
						1×1 Square
					</button>
				</div>

				<label>
					<input v-model="use2x2Round" type="checkbox"/>
					2×2 Round
				</label>
				<label>
					<input v-model="useQuarter1x1" type="checkbox"/>
					1×1 Quarter-Circle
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
	gap: 0.85rem;
	align-items: center;
	font-size: 0.9rem;
}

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
	transition: background 0.15s, color 0.15s;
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
