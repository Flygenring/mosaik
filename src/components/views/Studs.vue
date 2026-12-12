<script setup lang="ts">
import {computed, onMounted, ref, watch} from 'vue'
import {useI18n} from '../../composables/useI18n'
import {usePdfExport} from '../../composables/usePdfExport'
import type {ColorRequirement, MosaicGrid, StudShape} from '../../types/mosaic'
import {exportCanvasWithLegend, renderStudTemplate} from '../../utils/canvasRenderers'
import ColorSwatch from '../controls/ColorSwatch.vue'
import OutputToolbar from '../elements/OutputToolbar.vue'
import {CANVAS_CELL_PX} from '../../data/appConfig.ts'

const props = defineProps<{
	grid: MosaicGrid;
	summary: ColorRequirement[];
}>()

const {t} = useI18n()
const studShape = ref<StudShape>('round')
const canvasRef = ref<HTMLCanvasElement | null>(null)
const {isExportingPdf, triggerPdfExport} = usePdfExport()

const totalStuds = computed(() =>
	props.summary.reduce((accumulator, item) => accumulator + item.count, 0)
)

const shapeLabel = computed(() =>
	t(studShape.value === 'square' ? 'studs.summarySquare' : 'studs.summaryRound')
)

function draw() {
	if(canvasRef.value && props.grid.length) {
		renderStudTemplate(canvasRef.value, props.grid, CANVAS_CELL_PX.studs, studShape.value)
	}
}

function downloadPng() {
	if(!canvasRef.value) return
	exportCanvasWithLegend(
		canvasRef.value,
		`tile-mosaic-${studShape.value}.png`,
		t(studShape.value === 'square' ? 'studs.exportTitleSquare' : 'studs.exportTitleRound'),
		props.summary,
		'studs'
	)
}

function downloadPdf() {
	triggerPdfExport({
		mode: 'studs',
		title: t(studShape.value === 'square' ? 'studs.exportTitleSquare' : 'studs.exportTitleRound'),
		subtitle: t('studs.gridMetadata', {
			columns: props.grid[0]?.length ?? 0,
			rows: props.grid.length,
			total: totalStuds.value,
			shape: shapeLabel.value,
		}),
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
		<OutputToolbar
			:is-exporting-pdf="isExportingPdf"
			has-legend-export
			@export-png="downloadPng"
			@export-pdf="downloadPdf"
		>
			<label>
				<strong>{{ t('studs.shapeLabel') }}</strong>
				<select v-model="studShape">
					<option value="round">{{ t('studs.round') }}</option>
					<option value="square">{{ t('studs.square') }}</option>
				</select>
			</label>
			<span class="meta">
				{{
					t('studs.gridMetadata', {
						columns: grid[0]?.length ?? 0,
						rows: grid.length,
						total: totalStuds,
						shape: shapeLabel,
					})
				}}
			</span>
		</OutputToolbar>

		<canvas ref="canvasRef"></canvas>

		<h4>{{ t('studs.partsHeading', {shape: shapeLabel}) }}</h4>
		<table>
			<thead>
			<tr>
				<th>{{ t('studs.columnColour') }}</th>
				<th>{{ t('studs.columnQuantity') }}</th>
			</tr>
			</thead>
			<tbody>
			<tr v-for="item in summary" :key="item.id">
				<td>
					<ColorSwatch :hex="item.hex" :code="item.code" :name="item.name"/>
				</td>
				<td>{{ item.count }}</td>
			</tr>
			</tbody>
		</table>
	</div>
</template>
