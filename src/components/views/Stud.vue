<script setup lang="ts">
import {computed, onMounted, ref, watch} from 'vue'
import type {ColorRequirement, MosaicGrid, StudShape} from '../../types/mosaic.ts'
import {exportCanvasWithLegend, renderStudTemplate} from '../../utils/canvasRenderers.ts'
import {usePdfExport} from '../../composables/usePdfExport.ts'

import {useI18n} from '../../composables/useI18n.ts'
const {t} = useI18n()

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
	t(studShape.value === 'square' ? 'studs.summarySquare' : 'studs.summaryRound')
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
			shape: shapeLabel.value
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
		<div class="toolbar">
			<div class="stud-controls">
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
			</div>

			<div class="btn-group">
				<button type="button" @click="downloadPng">{{ t('export.pngLegend') }}</button>
				<button :disabled="isExportingPdf" class="primary" type="button" @click="downloadPdf">
					{{ isExportingPdf ? t('export.pdfGenerating') : t('export.pdf') }}
				</button>
			</div>
		</div>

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
					<span :style="{ backgroundColor: item.hex }" class="color-swatch-box"></span>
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
