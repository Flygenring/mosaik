<script setup lang="ts">
import {computed, onMounted, ref, watch} from 'vue'
import type {KnittingConstruction, KnittingTechnique, MosaicGrid} from '../../types/mosaic.ts'
import {YARN_WEIGHT_PRESETS, buildKnittingRows, buildYarnCodes, estimateYarnRequirements, findDuplicateStitchCandidates, finishedSizeCm, renderKnittingChart,} from '../../utils/knittingGenerator.ts'
import {usePdfExport} from '../../composables/usePdfExport.ts'

import {useI18n} from '../../composables/useI18n.ts'
import {CANVAS_CELL_PX, CRAFT_ESTIMATES} from '../../data/appConfig.ts'
const {t} = useI18n()

const props = defineProps<{
	grid: MosaicGrid;
}>()

const selectedWeightId = ref<string>('dk')
const stitchesPer10Cm = ref(22)
const rowsPer10Cm = ref(28)
const ballMetres = ref(100)
const technique = ref<KnittingTechnique>('stranded')
const construction = ref<KnittingConstruction>('flat')
const canvasRef = ref<HTMLCanvasElement | null>(null)

const {isExportingPdf, triggerPdfExport} = usePdfExport()

const yarnCodes = computed(() => buildYarnCodes(props.grid))

const yarnList = computed(() =>
	estimateYarnRequirements(props.grid, yarnCodes.value, {
		stitchesPer10Cm: stitchesPer10Cm.value,
		rowsPer10Cm: rowsPer10Cm.value,
		ballMetres: ballMetres.value,
		technique: technique.value,
		construction: construction.value,
	})
)

const writtenRows = computed(() =>
	buildKnittingRows(props.grid, yarnCodes.value, construction.value, technique.value)
)

const longFloatRows = computed(() =>
	writtenRows.value.filter((row) => row.maxFloat > CRAFT_ESTIMATES.knittingMaxSafeFloatStitches).length
)

const dimensions = computed(() =>
	finishedSizeCm(props.grid, stitchesPer10Cm.value, rowsPer10Cm.value)
)

function draw() {
	if(canvasRef.value && props.grid.length) {
		renderKnittingChart(
			canvasRef.value,
			props.grid,
			yarnCodes.value,
			stitchesPer10Cm.value,
			rowsPer10Cm.value,
			construction.value,
			CANVAS_CELL_PX.knitting
		)
	}
}

function applyYarnWeight() {
	const preset = YARN_WEIGHT_PRESETS.find((p) => p.id === selectedWeightId.value)
	if(!preset) return
	stitchesPer10Cm.value = preset.stitchesPer10Cm
	rowsPer10Cm.value = preset.rowsPer10Cm
	ballMetres.value = preset.ballMetres
}

const duplicateStitchIds = computed(() => findDuplicateStitchCandidates(props.grid))

function downloadPng() {
	if(!canvasRef.value) return
	const link = document.createElement('a')
	link.download = 'knitting-chart.png'
	link.href = canvasRef.value.toDataURL('image/png')
	link.click()
}

function downloadPdf() {
	triggerPdfExport({
		mode: 'knitting',
		title: t('knitting.pdfTitle'),
		subtitle: t('knitting.pdfSubtitle', {
			columns: props.grid[0]?.length ?? 0,
			rows: props.grid.length,
			w: dimensions.value.widthCm,
			h: dimensions.value.heightCm,
			technique: t(`knitting.technique.${technique.value}`),
			construction: t(`knitting.worked.${construction.value}`),
		}),
		grid: props.grid,
		summary: [],
		knitting: {
			stitchesPer10Cm: stitchesPer10Cm.value,
			yarn: yarnList.value,
			rows: writtenRows.value,
			construction: construction.value,
			codes: Object.fromEntries(yarnCodes.value.entries()),
			rowsPer10Cm: rowsPer10Cm.value,
			duplicateStitchIds: Array.from(duplicateStitchIds.value)
		},
	})
}

watch([() => props.grid, stitchesPer10Cm, rowsPer10Cm, construction], draw, {deep: true})
onMounted(draw)
</script>

<template>
	<div>
		<OutputToolbar :is-exporting-pdf="isExportingPdf" @export-png="downloadPng" @export-pdf="downloadPdf">
			<div class="knit-controls">
				<label>
					{{ t('knitting.stitches') }}
					<input v-model.number="stitchesPer10Cm" class="num" max="50" min="6" type="number"/>
				</label>
				<label>
					{{ t('knitting.rows') }}
					<input v-model.number="rowsPer10Cm" class="num" max="60" min="6" type="number"/>
				</label>
				<label>
					{{ t('knitting.ball') }}
					<input v-model.number="ballMetres" class="num" max="1000" min="20" type="number"/>
				</label>
				<label>
					{{ t('knitting.technique') }}
					<select v-model="technique">
						<option value="stranded">{{ t('knitting.technique.stranded') }}</option>
						<option value="intarsia">{{ t('knitting.technique.intarsia') }}</option>
					</select>
				</label>
				<label>
					{{ t('knitting.worked') }}
					<select v-model="construction">
						<option value="flat">{{ t('knitting.worked.flat') }}</option>
						<option value="round">{{ t('knitting.worked.round') }}</option>
					</select>
				</label>
				<label>
					{{ t('knitting.weight') }}
					<select v-model="selectedWeightId" @change="applyYarnWeight">
						<option v-for="preset in YARN_WEIGHT_PRESETS" :key="preset.id" :value="preset.id">
							{{ t(`knitting.weight.${preset.id}`) }}
						</option>
					</select>
				</label>
			</div>

			<div class="btn-group">
				<button type="button" @click="downloadPng">{{ t('export.png') }}</button>
				<button :disabled="isExportingPdf" class="primary" type="button" @click="downloadPdf">
					{{ isExportingPdf ? t('export.pdfGenerating') : t('export.pdf') }}
				</button>
			</div>
		</OutputToolbar>

		<p class="meta">
			{{ t('knitting.castOn', {columns: grid[0]?.length ?? 0, w: dimensions.widthCm, h: dimensions.heightCm,}) }}
			<span v-if="longFloatRows > 0">
				{{ t('knitting.floatWarning', {count: longFloatRows}) }}
			</span>
		</p>

		<canvas ref="canvasRef"></canvas>

		<h4>{{ t('knitting.yarnHeading') }}</h4>
		<table>
			<thead>
			<tr>
				<th>{{ t('knitting.columnCode') }}</th>
				<th>{{ t('knitting.columnShade') }}</th>
				<th>{{ t('knitting.columnStitches') }}</th>
				<th>{{ t('knitting.columnYarn') }}</th>
				<th>{{ t('knitting.columnBalls') }}</th>
			</tr>
			</thead>
			<tbody>
			<tr v-for="item in yarnList" :key="item.colour.id">
				<td><strong>{{ item.code }}</strong></td>
				<td>
					<ColorSwatch :hex="item.colour.hex" :code="item.colour.code" :name="item.colour.name" />
					<span v-if="duplicateStitchIds.has(item.colour.id)" class="hint">{{ t('knitting.duplicateStitchHint') }}</span>
				</td>
				<td>{{ item.stitches }}</td>
				<td>{{ item.metres.toFixed(1) }} m</td>
				<td>{{ item.balls }}</td>
			</tr>
			</tbody>
		</table>

		<h4>{{ t('knitting.rowsHeading') }}</h4>
		<ol class="row-list">
			<li v-for="row in writtenRows" :key="row.rowNumber">
				{{ t('knitting.rowLine', {row: row.rowNumber, side: row.side, summary: row.summary}) }}
				<span v-if="row.maxFloat > CRAFT_ESTIMATES.knittingMaxSafeFloatStitches" class="float-note">
					{{ t('knitting.rowFloat', {maximum: row.maxFloat}) }}
				</span>
			</li>
		</ol>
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

.knit-controls {
	display: flex;
	flex-wrap: wrap;
	gap: 0.75rem;
	align-items: center;
	font-size: 0.9rem;
}

.num {
	width: 64px;
	padding: 0.3rem 0.45rem;
	border: 1px solid #d1d5db;
	border-radius: 6px;
}

select {
	padding: 0.35rem 0.5rem;
	border: 1px solid #d1d5db;
	border-radius: 6px;
}

.meta {
	font-size: 0.9rem;
	color: #4b5563;
}

.row-list {
	list-style: none;
	padding: 0;
	margin: 0.5rem 0 0;
	max-height: 300px;
	overflow-y: auto;
	border: 1px solid #e5e7eb;
	border-radius: 6px;
}

.row-list li {
	padding: 0.4rem 0.75rem;
	border-bottom: 1px solid #f3f4f6;
	font-family: ui-monospace, monospace;
	font-size: 0.85rem;
}

.float-note {
	color: #b45309;
}
</style>
