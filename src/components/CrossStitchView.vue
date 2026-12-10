<script setup lang="ts">
import {onMounted, ref, watch} from 'vue'
import type {ColorRequirement, MosaicGrid} from '../types/mosaic'
import {exportCanvasWithLegend, renderCrossStitchChart} from '../utils/canvasRenderers'
import {usePdfExport} from '../composables/usePdfExport'

const props = defineProps<{
	grid: MosaicGrid;
	summary: ColorRequirement[];
}>()

const fabricCount = defineModel<number>('fabricCount', {required: true})
const strandCount = defineModel<number>('strandCount', {required: true})

const canvasRef = ref<HTMLCanvasElement | null>(null)
const {isExportingPdf, triggerPdfExport} = usePdfExport()

function draw() {
	if(canvasRef.value && props.grid.length) {
		renderCrossStitchChart(canvasRef.value, props.grid)
	}
}

function downloadPng() {
	if(!canvasRef.value) return
	exportCanvasWithLegend(
		canvasRef.value,
		'cross-stitch-pattern.png',
		`Cross-Stitch Pattern (${fabricCount.value}-Count Aida, ${strandCount.value} Strands)`,
		props.summary,
		'cross-stitch'
	)
}

function downloadPdf() {
	triggerPdfExport({
		mode: 'cross-stitch',
		title: 'Cross-Stitch Pattern Chart',
		subtitle: `${fabricCount.value}-Count Aida | ${strandCount.value} Strands | ${props.grid[0]?.length ?? 0} × ${props.grid.length} stitches`,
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
			<div class="stitch-options">
				<label>
					Fabric Count:
					<select v-model.number="fabricCount">
						<option :value="11">11-count Aida</option>
						<option :value="14">14-count Aida (Standard)</option>
						<option :value="16">16-count Aida</option>
						<option :value="18">18-count Aida</option>
					</select>
				</label>

				<label>
					Strands:
					<select v-model.number="strandCount">
						<option :value="2">2 Strands</option>
						<option :value="3">3 Strands</option>
					</select>
				</label>
			</div>

			<p><em>Export Printable Chart</em></p>
			<div class="btn-group">
				<button type="button" @click="downloadPng">Export PNG</button>
				<button :disabled="isExportingPdf" class="primary" type="button" @click="downloadPdf">
					{{ isExportingPdf ? 'Generating PDF...' : 'Export Vector PDF' }}
				</button>
			</div>
		</div>

		<canvas ref="canvasRef"></canvas>

		<h4>Embroidery Floss Key & Thread Estimates</h4>
		<table>
			<thead>
			<tr>
				<th>Symbol</th>
				<th>Color Name</th>
				<th>Stitches</th>
				<th>Est. Length (Meters)</th>
				<th>Est. 8m Skeins</th>
			</tr>
			</thead>
			<tbody>
			<tr v-for="item in summary" :key="item.id">
				<td><strong>{{ item.symbol }}</strong></td>
				<td>
					<span class="color-swatch-box" :style="{ backgroundColor: item.hex }"></span>
					{{ item.name }}
				</td>
				<td>{{ item.count }}</td>
				<td>{{ item.meters }} m</td>
				<td>{{ item.skeins }}</td>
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

.stitch-options {
	display: flex;
	gap: 1rem;
}

select {
	padding: 0.35rem 0.5rem;
	border-radius: 6px;
	border: 1px solid #d1d5db;
}
</style>
