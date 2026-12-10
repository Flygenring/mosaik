<script setup lang="ts">
import {defineAsyncComponent, onMounted, ref} from 'vue'

import type {OutputMode, PresetPalette} from './types/mosaic'

import logoUrl from './assets/logo-m.png'

import {useMosaicProcessor} from './composables/useMosaicProcessor'
import {preloadPdfExporter} from './composables/usePdfExport'

import ImageControls from './components/ImageControls.vue'
import PaletteManager from './components/PaletteManager.vue'
import MosaicView from './components/MosaicView.vue'

const StudTemplateView = defineAsyncComponent(() => import('./components/StudTemplateView.vue'))
const DotsTemplateView = defineAsyncComponent(() => import('./components/DotsTemplateView.vue'))
const CrossStitchView = defineAsyncComponent(() => import('./components/CrossStitchView.vue'))

onMounted(() => {
	const schedulePreload = () => {
		preloadPdfExporter()
	}

	if('requestIdleCallback' in window) {
		window.requestIdleCallback(schedulePreload, {timeout: 2500})
	} else {
		setTimeout(schedulePreload, 1500)
	}
})

const activeTab = ref<OutputMode>('mosaic')

const {
	imageSrc,
	gridWidth,
	useDithering,
	minColorCount,
	fabricCount,
	strandCount,
	palette,
	gridData,
	colorSummary,
	loadPresetPalette,
	autoExtractPalette,
	addColor,
	removeColor,
	setImageFile,
	processImage,
} = useMosaicProcessor()

function handleLoadPreset(preset: PresetPalette): void {
	loadPresetPalette(preset)
	if(preset.defaultMode) {
		activeTab.value = preset.defaultMode
	}
}
</script>

<template>
	<main class="container">
		<header>
			<div class="logo-frame">
				<img :src="logoUrl" alt="Cross-Stitch M Logo" class="brand-logo"/>
			</div>
			<div>
				<h1>mosaik</h1>
				<p>Turn digital images into patterns for regular mosaics, needlepoint, bead weaving, and other, grid and
					dot-based crafting.</p>
			</div>
		</header>

		<ImageControls
			v-model:grid-width="gridWidth"
			@file-selected="setImageFile"
			@update-settings="processImage"
		/>

		<PaletteManager
			v-model:use-dithering="useDithering"
			v-model:min-color-count="minColorCount"
			:palette="palette"
			:has-image="Boolean(imageSrc)"
			@load-preset="handleLoadPreset"
			@extract-palette="autoExtractPalette"
			@add-color="addColor"
			@remove-color="removeColor"
		/>

		<section v-if="gridData.length" class="workspace">
			<nav class="tabs">
				<button
					type="button"
					:class="{ primary: activeTab === 'mosaic' }"
					@click="activeTab = 'mosaic'"
				>
					Normal Mosaic
				</button>
				<button
					type="button"
					:class="{ primary: activeTab === 'studs' }"
					@click="activeTab = 'studs'"
				>
					1×1 Round Tile Template
				</button>
				<button
					type="button"
					:class="{ primary: activeTab === 'dots' }"
					@click="activeTab = 'dots'"
				>
					LEGO DOTS (Multi-Shape)
				</button>
				<button
					type="button"
					:class="{ primary: activeTab === 'cross-stitch' }"
					@click="activeTab = 'cross-stitch'"
				>
					Cross-Stitch Instructions
				</button>
			</nav>

			<div class="tab-content">
				<MosaicView
					v-if="activeTab === 'mosaic'"
					:grid="gridData"
					:summary="colorSummary"
				/>

				<StudTemplateView
					v-else-if="activeTab === 'studs'"
					:grid="gridData"
					:summary="colorSummary"
				/>

				<DotsTemplateView
					v-else-if="activeTab === 'dots'"
					:grid="gridData"
					:min-color-count="minColorCount"
				/>

				<CrossStitchView
					v-else-if="activeTab === 'cross-stitch'"
					v-model:fabric-count="fabricCount"
					v-model:strand-count="strandCount"
					:grid="gridData"
					:summary="colorSummary"
				/>
			</div>
		</section>
	</main>
</template>

<style scoped>
.container {
	max-width: 960px;
	margin: 0 auto;
}

header {
	display: flex;
	align-items: center;
	gap: 1rem;
	margin-bottom: 1.5rem;
}

.logo-frame {
	width: 64px;
	height: 64px;
	border-radius: 10px;
	padding: 3px;
	background: #ffffff;
	border: 2px solid #c72b3b; /* Matches the stitched red thread */
	box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08);
	flex-shrink: 0;
}

.brand-logo {
	width: 100%;
	height: 100%;
	object-fit: cover;
	border-radius: 6px;
	image-rendering: auto;
	filter: contrast(1.12) saturate(1.1); /* Cleans up softness in the low-res source */
}

header h1 {
	margin: -.75rem 0 .25rem;
}

header p {
	margin: 0;
	color: #4b5563;
}

.workspace {
	background: #fff;
	border: 1px solid #e5e7eb;
	border-radius: 8px;
	padding: 1.25rem;
}

.tabs {
	display: flex;
	gap: 0.5rem;
	border-bottom: 1px solid #e5e7eb;
	padding-bottom: 1rem;
	margin-bottom: 1rem;
}
</style>
