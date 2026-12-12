<script setup lang="ts">
import {onMounted, ref, watch} from 'vue'
import {useI18n} from '../../composables/useI18n'
import {usePdfExport} from '../../composables/usePdfExport'
import {CANVAS_CELL_PX} from '../../data/appConfig'
import {MEASUREMENT_STANDARDS} from '../../data/standards'
import type {ColorRequirement, MosaicGrid} from '../../types/mosaic'
import {exportCanvasWithLegend, renderCrossStitchChart} from '../../utils/canvasRenderers'
import ColorSwatch from '../controls/ColorSwatch.vue'
import OutputToolbar from '../elements/OutputToolbar.vue'

const props = defineProps<{
	grid: MosaicGrid;
	summary: ColorRequirement[];
}>()

const fabricCount = defineModel<number>('fabricCount', {required: true})
const strandCount = defineModel<number>('strandCount', {required: true})

const {t} = useI18n()
const canvasRef = ref<HTMLCanvasElement | null>(null)
const {isExportingPdf, triggerPdfExport} = usePdfExport()

function draw() {
	if(canvasRef.value && props.grid.length) {
		renderCrossStitchChart(canvasRef.value, props.grid, CANVAS_CELL_PX.crossStitch)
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

watch([() => props.grid, fabricCount, strandCount], draw, {deep: true})
onMounted(draw)
</script>

<template>
	<div>
		<OutputToolbar :is-exporting-pdf="isExportingPdf" has-legend-export @export-png="downloadPng" @export-pdf="downloadPdf">
			<div class="stitch-options">
				<label>
					{{ t('stitch.fabric') }}
					<select v-model.number="fabricCount">
						<option v-for="count in MEASUREMENT_STANDARDS.aidaCounts" :key="count" :value="count">
							{{ t('stitch.fabricUnit', { count }) }}
						</option>
					</select>
				</label>

				<label>
					{{ t('stitch.strands') }}
					<select v-model.number="strandCount">
						<option :value="2">{{ t('stitch.strandsUnit', {count: 2}) }}</option>
						<option :value="3">{{ t('stitch.strandsUnit', {count: 3}) }}</option>
					</select>
				</label>
			</div>
		</OutputToolbar>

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
					<ColorSwatch :hex="item.hex" :code="item.code" :name="item.name"/>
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
.stitch-options {
	display: flex;
	gap: 1rem;
}

select {
	margin-left: 0.4rem;
	padding: 0.35rem 0.5rem;
	border: 1px solid #d1d5db;
	border-radius: 6px;
}
</style>
