<script setup lang="ts">
import {computed, onMounted, ref, watch} from 'vue'
import {useI18n} from '../../composables/useI18n'
import {usePdfExport} from '../../composables/usePdfExport'
import type {DotsEnabledShapes, MosaicGrid} from '../../types/mosaic'
import {
	optimiseDotsLayout,
	renderDotsCanvas,
	summarizeDotsParts,
} from '../../utils/dotsGenerator'
import ColorSwatch from '../controls/ColorSwatch.vue'
import PillGroup from '../controls/PillGroup.vue'
import OutputToolbar from '../elements/OutputToolbar.vue'
import {CANVAS_CELL_PX} from '../../data/appConfig.ts'

type BaseTileMode = 'round' | 'both' | 'square';

const props = withDefaults(
	defineProps<{
		grid: MosaicGrid;
		minColorCount?: number;
	}>(),
	{minColorCount: 1}
)

const {t} = useI18n()
const use2x2Round = ref(true)
const use1x2Rectangle = ref(true)
const useQuarter1x1 = ref(true)
const baseTileMode = ref<BaseTileMode>('both')

const baseTileOptions = computed(() => [
	{value: 'round' as const, label: t('dots.pillRound')},
	{value: 'both' as const, label: t('dots.pillBoth')},
	{value: 'square' as const, label: t('dots.pillSquare')},
])

const enabledShapes = computed<DotsEnabledShapes>(() => ({
	round2x2: use2x2Round.value,
	rectangle1x2: use1x2Rectangle.value,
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
		renderDotsCanvas(canvasRef.value, props.grid, placements.value, CANVAS_CELL_PX.dots)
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
		title: t('dots.pdfTitle'),
		subtitle: t('dots.summaryHeading', {total: totalTiles.value}),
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
		<OutputToolbar
			:is-exporting-pdf="isExportingPdf"
			@export-png="downloadPng"
			@export-pdf="downloadPdf"
		>
			<PillGroup
				v-model="baseTileMode"
				:options="baseTileOptions"
				:aria-label="t('dots.baseTileAriaLabel')"
			/>
			<label>
				<input v-model="use2x2Round" type="checkbox"/>
				{{ t('dots.option2x2') }}
			</label>
			<label>
				<input v-model="use1x2Rectangle" type="checkbox" />
				{{ t('dots.option1x2') }}
			</label>
			<label>
				<input v-model="useQuarter1x1" type="checkbox"/>
				{{ t('dots.optionQuarter') }}
			</label>
		</OutputToolbar>

		<canvas ref="canvasRef"></canvas>

		<h4>{{ t('dots.summaryHeading', {total: totalTiles}) }}</h4>
		<table>
			<thead>
			<tr>
				<th>{{ t('dots.columnColour') }}</th>
				<th>{{ t('dots.columnShape') }}</th>
				<th>{{ t('dots.columnQuantity') }}</th>
			</tr>
			</thead>
			<tbody>
			<tr v-for="(item, index) in partsList" :key="`${item.color.id}-${item.shapeLabel}-${index}`">
				<td>
					<ColorSwatch :hex="item.color.hex" :code="item.color.code" :name="item.color.name"/>
				</td>
				<td>{{ item.shapeLabel }}</td>
				<td>{{ item.count }}</td>
			</tr>
			</tbody>
		</table>
	</div>
</template>
