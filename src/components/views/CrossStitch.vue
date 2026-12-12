<script setup lang="ts">
import {onMounted, ref, watch} from 'vue'
import type {ColorRequirement, MosaicGrid} from '../../types/mosaic.ts'
import {exportCanvasWithLegend, renderCrossStitchChart} from '../../utils/canvasRenderers.ts'
import {usePdfExport} from '../../composables/usePdfExport.ts'

import {useI18n} from '../../composables/useI18n.ts'
const {t} = useI18n()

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
		t('stitch.exportTitle') + t('stitch.exportSubtitle', {
			fabric: fabricCount.value,
			strand: strandCount.value,
			columns: props.grid[0]?.length ?? 0,
			rows: props.grid.length
		}),
		props.summary,
		'cross-stitch'
	)
}

function downloadPdf() {
	triggerPdfExport({
		mode: 'cross-stitch',
		title: t('stitch.exportTitle'),
		subtitle: t('stitch.exportSubtitle', {
			fabric: fabricCount.value,
			strand: strandCount.value,
			columns: props.grid[0]?.length ?? 0,
			rows: props.grid.length
		}),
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
					{{ t('stitch.fabric') }}
					<select v-model.number="fabricCount">
						<option :value="11">11-count Aida</option>
						<option :value="14">14-count Aida (Standard)</option>
						<option :value="16">16-count Aida</option>
						<option :value="18">18-count Aida</option>
					</select>
				</label>

				<label>
					{{ t('stitch.strands') }}
					<select v-model.number="strandCount">
						<option :value="2">{{ t('stitch.strandsUnit', {n: 2}) }}</option>
						<option :value="3">{{ t('stitch.strandsUnit', {n: 3}) }}</option>
					</select>
				</label>
			</div>

			<p><em>Export Printable Chart</em></p>
			<div class="btn-group">
				<button type="button" @click="downloadPng">{{ t('export.pngLegend') }}</button>
				<button :disabled="isExportingPdf" class="primary" type="button" @click="downloadPdf">
					{{ isExportingPdf ? t('export.pdfGenerating') : t('export.pdf') }}
				</button>
			</div>
		</div>

		<canvas ref="canvasRef"></canvas>

		<h4>{{ t('stitch.flossHeading') }}</h4>
		<table>
			<thead>
			<tr>
				<th>{{ t('stitch.columnSymbol') }}</th>
				<th>{{ t('stitch.columnName') }}</th>
				<th>{{ t('stitch.columnStitches') }}</th>
				<th>{{ t('stitch.columnThread') }}</th>
				<th>{{ t('stitch.columnSkeins') }}</th>
			</tr>
			</thead>
			<tbody>
			<tr v-for="item in summary" :key="item.id">
				<td><strong>{{ item.symbol }}</strong></td>
				<td>
					<span :style="{ backgroundColor: item.hex }" class="color-swatch-box"></span>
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
