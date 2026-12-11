<script setup lang="ts">
import {computed, onMounted, ref, watch} from 'vue'
import type {ColorRequirement, MosaicGrid, StudShape} from '../types/mosaic'
import {exportCanvasWithLegend, renderStudTemplate} from '../utils/canvasRenderers'
import {usePdfExport} from '../composables/usePdfExport'

const props = defineProps<{
	grid: MosaicGrid;
	summary: ColorRequirement[];
}>()

const studShape = ref<StudShape>('round')
const canvasRef = ref<HTMLCanvasElement | null>(null)
const {isExportingPdf, triggerPdfExport} = usePdfExport()

const totalStuds = computed(() =>
	props.summary.reduce((acc, item) => acc + item.count, 0)
)

const shapeLabel = computed(() =>
	studShape.value === 'square' ? '1×1 Square Tiles' : '1×1 Round Tiles'
)

function draw() {
	if(canvasRef.value && props.grid.length) {
		renderStudTemplate(canvasRef.value, props.grid, 16, studShape.value)
	}
}

function downloadPng() {
	if(!canvasRef.value) return
	exportCanvasWithLegend(
		canvasRef.value,
		`tile-mosaic-${studShape.value}.png`,
		`${studShape.value === 'square' ? '1×1 Square' : '1×1 Round'} Tile Template`,
		props.summary,
		'studs'
	)
}

function downloadPdf() {
	const cols = props.grid[0]?.length ?? 0
	const rows = props.grid.length
	triggerPdfExport({
		mode: 'studs',
		title: `${studShape.value === 'square' ? '1×1 Square' : '1×1 Round'} Tile Template`,
		subtitle: `Grid: ${cols} × ${rows} tiles (${studShape.value})`,
		grid: props.grid,
		summary: props.summary,
		studShape: studShape.value,
	})
}

watch([() => props.grid, studShape], draw, {deep: true})
onMounted(draw)
</script>

<template>
	<div>
		<div class="toolbar">
			<div class="stud-controls">
				<label>
					<strong>Tile shape:</strong>
					<select v-model="studShape">
						<option value="round">Round</option>
						<option value="square">Square</option>
					</select>
				</label>
				<span class="meta">
          Grid: {{ grid[0]?.length ?? 0 }} × {{ grid.length }} ({{ totalStuds }} {{ shapeLabel }})
        </span>
			</div>

			<div class="btn-group">
				<button type="button" @click="downloadPng">Export PNG</button>
				<button :disabled="isExportingPdf" class="primary" type="button" @click="downloadPdf">
					{{ isExportingPdf ? 'Generating PDF...' : 'Export Vector PDF' }}
				</button>
			</div>
		</div>

		<canvas ref="canvasRef"></canvas>

		<h4>Parts Summary ({{ shapeLabel }})</h4>
		<table>
			<thead>
			<tr>
				<th>Colour</th>
				<th>Required Quantity</th>
			</tr>
			</thead>
			<tbody>
			<tr v-for="item in summary" :key="item.id">
				<td>
					<span class="color-swatch-box" :style="{ backgroundColor: item.hex }"></span>
					<strong v-if="item.code">[{{ item.code }}]</strong> {{ item.name }}
				</td>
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

.stud-controls {
	display: flex;
	align-items: center;
	flex-wrap: wrap;
	gap: 0.75rem;
}

select {
	margin-left: 0.4rem;
	padding: 0.35rem 0.5rem;
	border: 1px solid #d1d5db;
	border-radius: 6px;
}

.meta {
	font-size: 0.9rem;
	color: #4b5563;
}
</style>
