<script setup lang="ts">
import {computed, onMounted, ref, watch} from 'vue'
import type {DotsEnabledShapes, MosaicGrid} from '../../types/mosaic.ts'
import {optimiseDotsLayout, renderDotsCanvas, summarizeDotsParts,} from '../../utils/dotsGenerator.ts'
import {usePdfExport} from '../../composables/usePdfExport.ts'

import {useI18n} from '../../composables/useI18n.ts'
const {t} = useI18n()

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
		<div class="toolbar">
			<div class="dots-options">
				<div aria-label="1×1 base tile shape" class="pill-group" role="group">
					<button
						:aria-pressed="baseTileMode === 'round'"
						:class="['pill', { active: baseTileMode === 'round' }]"
						type="button"
						@click="baseTileMode = 'round'"
					>
						{{ t('dots.pillRound') }}
					</button>
					<button
						:aria-pressed="baseTileMode === 'both'"
						:class="['pill', { active: baseTileMode === 'both' }]"
						type="button"
						@click="baseTileMode = 'both'"
					>
						{{ t('dots.pillBoth') }}
					</button>
					<button
						:aria-pressed="baseTileMode === 'square'"
						:class="['pill', { active: baseTileMode === 'square' }]"
						type="button"
						@click="baseTileMode = 'square'"
					>
						{{ t('dots.pillSquare') }}
					</button>
				</div>

				<label>
					<input v-model="use2x2Round" type="checkbox"/>
					{{ t('dots.option2x2') }}
				</label>
				<label>
					<input v-model="useQuarter1x1" type="checkbox"/>
					{{ t('dots.optionQuarter') }}
				</label>
			</div>

			<p><em>Export DOTS Sheet ({{ totalTiles }} tiles)</em></p>
			<div class="btn-group">
				<button type="button" @click="downloadPng">{{ t('export.png') }}</button>
				<button :disabled="isExportingPdf" class="primary" type="button" @click="downloadPdf">
					{{ isExportingPdf ? t('export.pdfGenerating') : t('export.pdf') }}
				</button>
			</div>
		</div>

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
			<tr v-for="(item, idx) in partsList" :key="`${item.color.id}-${item.shapeLabel}-${idx}`">
				<td>
					<span :style="{ backgroundColor: item.color.hex }" class="color-swatch-box"></span>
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
</style>
