<script setup lang="ts">
import {computed, onMounted, ref, watch} from 'vue'
import type {KnittingConstruction, KnittingTechnique, MosaicGrid} from '../types/mosaic'
import {
	YARN_WEIGHT_PRESETS,
	buildKnittingRows,
	buildYarnCodes,
	estimateYarnRequirements,
	findDuplicateStitchCandidates,
	finishedSizeCm,
	renderKnittingChart,
} from '../utils/knittingGenerator'
import {usePdfExport} from '../composables/usePdfExport'

const props = defineProps<{
	grid: MosaicGrid;
}>()

const selectedWeightId = ref<string>('dk')
const stsPer10Cm = ref(22)
const rowsPer10Cm = ref(28)
const ballMetres = ref(100)
const technique = ref<KnittingTechnique>('stranded')
const construction = ref<KnittingConstruction>('flat')
const canvasRef = ref<HTMLCanvasElement | null>(null)

const {isExportingPdf, triggerPdfExport} = usePdfExport()

const yarnCodes = computed(() => buildYarnCodes(props.grid))

const yarnList = computed(() =>
	estimateYarnRequirements(props.grid, yarnCodes.value, {
		stsPer10Cm: stsPer10Cm.value,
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
	writtenRows.value.filter((row) => row.maxFloat > 5).length
)

const dimensions = computed(() =>
	finishedSizeCm(props.grid, stsPer10Cm.value, rowsPer10Cm.value)
)

function draw() {
	if(canvasRef.value && props.grid.length) {
		renderKnittingChart(
			canvasRef.value,
			props.grid,
			yarnCodes.value,
			stsPer10Cm.value,
			rowsPer10Cm.value,
			construction.value
		)
	}
}

function applyYarnWeight() {
	const preset = YARN_WEIGHT_PRESETS.find((p) => p.id === selectedWeightId.value)
	if(!preset) return
	stsPer10Cm.value = preset.stsPer10Cm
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
		title: 'Knitting Colourwork Pattern',
		subtitle: `${props.grid[0]?.length ?? 0} sts × ${props.grid.length} rows | ${dimensions.value.widthCm} × ${dimensions.value.heightCm} cm | ${technique.value}, ${construction.value}`,
		grid: props.grid,
		summary: [],
		knitting: {
			stsPer10Cm: stsPer10Cm.value,
			yarn: yarnList.value,
			rows: writtenRows.value,
			construction: construction.value,
			codes: Object.fromEntries(yarnCodes.value.entries()),
			rowsPer10Cm: rowsPer10Cm.value,
			duplicateStitchIds: Array.from(duplicateStitchIds.value)
		},
	})
}

watch([() => props.grid, stsPer10Cm, rowsPer10Cm, construction], draw, {deep: true})
onMounted(draw)
</script>

<template>
	<div>
		<div class="toolbar">
			<div class="knit-controls">
				<label>
					Sts / 10 cm:
					<input v-model.number="stsPer10Cm" type="number" min="6" max="50" class="num"/>
				</label>
				<label>
					Rows / 10 cm:
					<input v-model.number="rowsPer10Cm" type="number" min="6" max="60" class="num"/>
				</label>
				<label>
					Ball (m):
					<input v-model.number="ballMetres" type="number" min="20" max="1000" class="num"/>
				</label>
				<label>
					Technique:
					<select v-model="technique">
						<option value="stranded">Stranded</option>
						<option value="intarsia">Intarsia</option>
					</select>
				</label>
				<label>
					Worked:
					<select v-model="construction">
						<option value="flat">Flat (RS/WS)</option>
						<option value="round">In the round</option>
					</select>
				</label>
				<label>
					Yarn weight:
					<select v-model="selectedWeightId" @change="applyYarnWeight">
						<option v-for="preset in YARN_WEIGHT_PRESETS" :key="preset.id" :value="preset.id">
							{{ preset.label }}
						</option>
					</select>
				</label>
			</div>

			<div class="btn-group">
				<button type="button" @click="downloadPng">Export PNG</button>
				<button type="button" class="primary" :disabled="isExportingPdf" @click="downloadPdf">
					{{ isExportingPdf ? 'Generating PDF...' : 'Export Vector PDF' }}
				</button>
			</div>
		</div>

		<p class="meta">
			Cast on <strong>{{ grid[0]?.length ?? 0 }}</strong> stitches. Finished size at gauge:
			<strong>{{ dimensions.widthCm }} × {{ dimensions.heightCm }} cm</strong>.
			<span v-if="longFloatRows > 0">
        {{ longFloatRows }} row(s) have floats over 5 stitches—trap floats or switch to intarsia.
      </span>
		</p>

		<canvas ref="canvasRef"></canvas>

		<h4>Yarn key & estimates</h4>
		<table>
			<thead>
			<tr>
				<th>Code</th>
				<th>Shade</th>
				<th>Stitches</th>
				<th>Est. yarn</th>
				<th>Balls</th>
			</tr>
			</thead>
			<tbody>
			<tr v-for="item in yarnList" :key="item.colour.id">
				<td><strong>{{ item.code }}</strong></td>
				<td>
					<span class="color-swatch-box" :style="{ backgroundColor: item.colour.hex }"></span>
					<strong v-if="item.colour.code">[{{ item.colour.code }}]</strong> {{ item.colour.name }}
					<span v-if="duplicateStitchIds.has(item.colour.id)" class="hint">
					  — consider duplicate stitch
					</span>
				</td>
				<td>{{ item.stitches }}</td>
				<td>{{ item.metres.toFixed(1) }} m</td>
				<td>{{ item.balls }}</td>
			</tr>
			</tbody>
		</table>

		<h4>Row-by-row instructions (from cast-on)</h4>
		<ol class="row-list">
			<li v-for="row in writtenRows" :key="row.rowNumber">
				<strong>Row {{ row.rowNumber }} ({{ row.side }}):</strong> {{ row.summary }}
				<span v-if="row.maxFloat > 5" class="float-note"> — max float {{ row.maxFloat }} sts</span>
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
