<script setup lang="ts">
import {onMounted, ref, watch} from 'vue'
import type {ColorRequirement, MosaicGrid} from '../types/mosaic'
import {exportCanvasWithLegend, renderStudTemplate} from '../utils/canvasRenderers'

const props = defineProps<{
	grid: MosaicGrid;
	summary: ColorRequirement[];
}>()

const canvasRef = ref<HTMLCanvasElement | null>(null)

function draw() {
	if(canvasRef.value && props.grid.length) {
		renderStudTemplate(canvasRef.value, props.grid)
	}
}

function downloadPng() {
	if(!canvasRef.value) return
	exportCanvasWithLegend(
		canvasRef.value,
		'round-tile-template.png',
		'1x1 Round Building Tile Template',
		props.summary,
		'studs'
	)
}

watch(() => props.grid, draw, {deep: true})
onMounted(draw)
</script>

<template>
	<div>
		<div class="toolbar">
			<p><em>Generic template compatible with standard 1×1 round building tiles on a dark baseplate.</em></p>
			<button type="button" class="primary" @click="downloadPng">Export Template + Parts List</button>
		</div>

		<canvas ref="canvasRef"></canvas>

		<h4>Required 1×1 Round Tile Summary</h4>
		<table>
			<thead>
			<tr>
				<th>Color</th>
				<th>Required Tiles</th>
			</tr>
			</thead>
			<tbody>
			<tr v-for="item in summary" :key="item.id">
				<td>
					<span class="color-swatch-box" :style="{ backgroundColor: item.hex }"></span>
					{{ item.name }}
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
	gap: 0.5rem;
}
</style>
