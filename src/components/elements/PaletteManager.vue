<script setup lang="ts">
import {computed, reactive, ref} from 'vue'
import {GRID_LIMITS} from '../../data/appConfig'
import type {PaletteColor, PresetPalette} from '../../types/mosaic.ts'
import {PRESET_PALETTES} from '../../data/presetPalettes.ts'
import ColorSwatch from '../controls/ColorSwatch.vue'

import {useI18n} from '../../composables/useI18n.ts'

const {t} = useI18n()

const useDithering = defineModel<boolean>('useDithering', {required: true})
const minColorCount = defineModel<number>('minColorCount', {required: true})

defineProps<{
	palette: PaletteColor[];
	hasImage: boolean;
}>()

const emit = defineEmits<{
	(e: 'load-preset', preset: PresetPalette): void;
	(e: 'extract-palette', count: number): void;
	(e: 'add-color', name: string, hex: string, symbol: string, code?: string): void;
	(e: 'remove-color', id: number): void;
	(e: 'update-settings'): void;
}>()

const selectedPresetId = ref<string>(PRESET_PALETTES[0].id)
const extractCount = ref<number>(GRID_LIMITS.defaultExtractColours)

const groupedPresets = computed(() => {
	const groups = new Map<string, PresetPalette[]>()
	for(const preset of PRESET_PALETTES) {
		const category = t(preset.categoryKey)
		const list = groups.get(category) ?? []
		list.push(preset)
		groups.set(category, list)
	}
	return Array.from(groups.entries())
})

const selectedPresetDescription = computed(
	() => {
		const preset = PRESET_PALETTES.find((p) => p.id === selectedPresetId.value)
		return preset ? t(preset.descriptionKey) : ''
	}
)

const form = reactive({
	code: '',
	name: '',
	hex: '#FF6600',
	symbol: '✚',
})

function handlePresetApply() {
	const found = PRESET_PALETTES.find((p) => p.id === selectedPresetId.value)
	if(found) emit('load-preset', found)
}

function submitColor() {
	if(!form.name.trim()) return
	emit('add-color', form.name, form.hex, form.symbol, form.code)
	form.name = ''
	form.code = ''
}
</script>

<template>
	<section class="card">
		<h3>{{ t('palette.title') }}</h3>

		<!-- Preset & Auto-Extract Toolbar -->
		<div class="preset-bar">
			<div class="tool-group">
				<label><strong>{{ t('palette.preset') }}</strong></label>
				<select v-model="selectedPresetId">
					<optgroup v-for="[category, presets] in groupedPresets" :key="category" :label="category">
						<option v-for="p in presets" :key="p.id" :value="p.id">
							{{ t(p.labelKey) }}
						</option>
					</optgroup>
				</select>
				<button type="button" @click="handlePresetApply">{{ t('palette.loadPreset') }}</button>
			</div>

			<div class="tool-group">
				<label><strong>{{ t('palette.extractLabel') }}</strong></label>
				<input type="number" v-model.number="extractCount" :min="GRID_LIMITS.minExtractColours" :max="GRID_LIMITS.maxExtractColours" class="num-input"/>
				<button
					:disabled="!hasImage"
					class="primary"
					type="button"
					@click="emit('extract-palette', extractCount)"
				>
					{{ t('palette.extractBtn') }}
				</button>

				<label class="checkbox-label">
					<input
						v-model="useDithering"
						type="checkbox"
						@change="emit('update-settings')"
					/>
					<span>{{ t('palette.dithering') }}</span>
				</label>

				<label>
					<strong>{{ t('palette.pruneLabel') }}</strong>
					<input type="number" v-model.number="minColorCount" :min="GRID_LIMITS.minPruneThreshold" :max="GRID_LIMITS.maxPruneThreshold" class="num-input"/>
					<span>{{ minColorCount === 1 ? t('palette.pruneOff') : t('palette.pruneTimes') }}</span>
				</label>
			</div>
		</div>

		<p v-if="selectedPresetDescription" class="preset-hint">
			<em>{{ selectedPresetDescription }}</em>
		</p>

		<!-- Active Swatches -->
		<div class="swatch-grid">
			<div v-for="c in palette" :key="c.id" class="swatch-chip">
				<ColorSwatch :hex="c.hex" :code="c.code" :name="`${c.name} (${c.symbol})`"/>
				<button :title="t('palette.removeTitle')" class="remove-btn" type="button"
						@click="emit('remove-color', c.id)">
					×
				</button>
			</div>
		</div>

		<!-- Add custom colour -->
		<form class="add-form" @submit.prevent="submitColor">
			<input v-model="form.code" :placeholder="t('palette.codePlaceholder')" class="code-input" type="text"/>
			<input v-model="form.name" :placeholder="t('palette.namePlaceholder')" required type="text"/>
			<input v-model="form.hex" :title="t('palette.hexTitle')" type="color"/>
			<input v-model="form.symbol" :placeholder="t('palette.symbolPlaceholder')" class="symbol-input"
				   maxlength="1"
				   type="text"/>
			<button type="submit">{{ t('palette.addColour') }}</button>
		</form>
	</section>
</template>

<style scoped>
.card {
	background: #fff;
	border: 1px solid #e5e7eb;
	border-radius: 8px;
	padding: 1rem 1.25rem;
	margin-bottom: 1rem;
}

.preset-bar {
	display: flex;
	flex-wrap: wrap;
	gap: 1.25rem;
	padding-bottom: 0.65rem;
	margin-bottom: 0.65rem;
	border-bottom: 1px solid #f3f4f6;
}

.preset-hint {
	margin: 0 0 0.85rem;
	font-size: 0.85rem;
	color: #6b7280;
}

.tool-group {
	display: flex;
	align-items: center;
	gap: 0.5rem;
	flex-wrap: wrap;
}

.checkbox-label {
	display: inline-flex;
	align-items: center;
	gap: 0.4rem;
	cursor: pointer;
}

select, input {
	padding: 0.4rem 0.6rem;
	border: 1px solid #d1d5db;
	border-radius: 6px;
}

.num-input {
	width: 60px;
}

.code-input {
	width: 135px;
}

.symbol-input {
	width: 55px;
	text-align: center;
}

.swatch-grid {
	display: flex;
	flex-wrap: wrap;
	gap: 0.45rem;
	margin-bottom: 1rem;
}

.swatch-chip {
	display: inline-flex;
	align-items: center;
	gap: 0.35rem;
	padding: 0.25rem 0.55rem;
	border: 1px solid #d1d5db;
	border-radius: 6px;
	background: #f9fafb;
	font-size: 0.85rem;
}

.remove-btn {
	border: none;
	background: transparent;
	padding: 0 0.2rem;
	font-weight: bold;
	color: #6b7280;
}

.remove-btn:hover {
	color: #dc2626;
}

.add-form {
	display: flex;
	flex-wrap: wrap;
	gap: 0.5rem;
	align-items: center;
}

button:disabled {
	opacity: 0.5;
	cursor: not-allowed;
}
</style>
