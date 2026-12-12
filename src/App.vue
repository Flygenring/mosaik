<script setup lang="ts">
import {defineAsyncComponent, onMounted, ref} from 'vue'

import type {OutputMode, PresetPalette} from './types/mosaic'

import logoUrl from './assets/logo-m.png'

import {LOCALES} from './data/locales'
import {useI18n} from './composables/useI18n'

const {locale, locales, t} = useI18n()

import {useMosaicProcessor} from './composables/useMosaicProcessor'
import {preloadPdfExporter} from './composables/usePdfExport'

import ImageControls from './components/ImageControls.vue'
import PaletteManager from './components/PaletteManager.vue'
import MosaicView from './components/MosaicView.vue'

const StudTemplateView = defineAsyncComponent(() => import('./components/StudTemplateView.vue'))
const DotsTemplateView = defineAsyncComponent(() => import('./components/DotsTemplateView.vue'))
const CrossStitchView = defineAsyncComponent(() => import('./components/CrossStitchView.vue'))
const KnittingView = defineAsyncComponent(() => import('./components/KnittingView.vue'))

const AboutView = defineAsyncComponent(() => import('./components/AboutView.vue'))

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
const showAbout = ref(false)

const GITHUB_REPO_URL = 'https://github.com/Flygenring/mosaik'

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
				<img :src="logoUrl" alt="Mosaik cross-stitch M logo" class="brand-logo"/>
			</div>

			<h1>mosaik</h1>

			<div class="header-actions">
				<div aria-label="Language" class="pill-group" role="group">
					<button
						v-for="code in locales"
						:key="code"
						:aria-pressed="locale === code"
						:class="['pill', { active: locale === code }]"
						type="button"
						@click="locale = code"
					>
						{{ LOCALES[code].name }}
					</button>
				</div>

				<button
					:aria-pressed="showAbout"
					:class="{ primary: showAbout }"
					type="button"
					@click="showAbout = !showAbout"
				>
					{{ showAbout ? t('nav.editor') : t('nav.about') }}
				</button>
				<a
					:href="GITHUB_REPO_URL"
					class="header-link"
					rel="noopener noreferrer"
					target="_blank"
				>
					<svg
						aria-hidden="true"
						class="github-icon"
						fill="currentColor"
						height="16"
						viewBox="0 0 16 16"
						width="16"
					>
						<path
							d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38
							0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13
							-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66
							.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15
							-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09
							2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82
							2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01
							2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z"
						/>
					</svg>
					GitHub
				</a>
			</div>

			<p class="subtitle">{{ t('app.subtitle') }}</p>
		</header>

		<AboutView v-if="showAbout" @close="showAbout = false"/>

		<div v-show="!showAbout">
			<ImageControls
				v-model:grid-width="gridWidth"
				@file-selected="setImageFile"
				@update-settings="processImage"
			/>

			<PaletteManager
				v-model:min-color-count="minColorCount"
				v-model:use-dithering="useDithering"
				:has-image="Boolean(imageSrc)"
				:palette="palette"
				@load-preset="handleLoadPreset"
				@extract-palette="autoExtractPalette"
				@add-color="addColor"
				@remove-color="removeColor"
			/>
		</div>

		<section v-if="gridData.length" class="workspace">
			<nav class="tabs">
				<button
					:class="{ primary: activeTab === 'mosaic' }"
					type="button"
					@click="activeTab = 'mosaic'"
				>
					{{ t('tab.mosaic') }}
				</button>
				<button
					:class="{ primary: activeTab === 'studs' }"
					type="button"
					@click="activeTab = 'studs'"
				>
					{{ t('tab.studs') }}
				</button>
				<button
					:class="{ primary: activeTab === 'dots' }"
					type="button"
					@click="activeTab = 'dots'"
				>
					{{ t('tab.dots') }}
				</button>
				<button
					:class="{ primary: activeTab === 'knitting' }"
					type="button"
					@click="activeTab = 'cross-stitch'"
				>
					{{ t('tab.crossStitch') }}
				</button>
				<button
					:class="{ primary: activeTab === 'cross-stitch' }"
					type="button"
					@click="activeTab = 'knitting'"
				>
					{{ t('tab.knitting') }}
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

				<KnittingView v-else-if="activeTab === 'knitting'" :grid="gridData"/>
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
	display: grid;
	grid-template-columns: auto minmax(0, 1fr) auto;
	grid-template-areas:
		'logo title actions'
		'logo subtitle subtitle';
	align-items: center;
	column-gap: 1rem;
	row-gap: 0.25rem;
	margin-bottom: 1.5rem;
}

.logo-frame {
	grid-area: logo;
	align-self: start;
}

header h1 {
	grid-area: title;
	margin: 0;
}

.subtitle {
	grid-area: subtitle;
	margin: 0;
	color: #4b5563;
}

.header-actions {
	grid-area: actions;
	display: flex;
	align-items: center;
	gap: 0.5rem;
}

.header-link {
	display: inline-flex;
	align-items: center;
	gap: 0.4rem;
	border: 1px solid #d1d5db;
	background: #ffffff;
	color: #1f2937;
	padding: 0.45rem 0.9rem;
	border-radius: 6px;
	font-size: 0.9rem;
	text-decoration: none;
	transition: background 0.15s;
}

.header-link:hover {
	background: #f3f4f6;
}

.github-icon {
	flex-shrink: 0;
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
