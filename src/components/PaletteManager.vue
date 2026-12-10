<script setup lang="ts">
import {computed, reactive, ref} from 'vue'
import type {PaletteColor, PresetPalette} from '../types/mosaic'
import {PRESET_PALETTES} from '../data/presetPalettes'

const useDithering = defineModel<boolean>('useDithering', {required: true})
const minColourCount = defineModel<number>('minColourCount', {required: true})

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
const extractCount = ref<number>(8)

const groupedPresets = computed(() => {
	const groups = new Map<string, PresetPalette[]>()
	for(const preset of PRESET_PALETTES) {
		const list = groups.get(preset.category) ?? []
		list.push(preset)
		groups.set(preset.category, list)
	}
	return Array.from(groups.entries())
})

const selectedPresetDescription = computed(
	() => PRESET_PALETTES.find((p) => p.id === selectedPresetId.value)?.description ?? ''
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
		<h3>Colour Palette & Presets</h3>

		<!-- Preset & Auto-Extract Toolbar -->
		<div class="preset-bar">
			<div class="tool-group">
				<label><strong>Preset Palette:</strong></label>
				<select v-model="selectedPresetId">
					<optgroup v-for="[category, presets] in groupedPresets" :key="category" :label="category">
						<option v-for="p in presets" :key="p.id" :value="p.id">
							{{ p.label }}
						</option>
					</optgroup>
				</select>
				<button type="button" @click="handlePresetApply">Load Preset</button>
			</div>

			<div class="tool-group">
				<label><strong>Number of colours to extract from image:</strong></label>
				<input type="number" v-model.number="extractCount" min="2" max="24" class="num-input"/>
				<button
					type="button"
					class="primary"
					:disabled="!hasImage"
					@click="emit('extract-palette', extractCount)"
				>
					Extract colours
				</button>

				<label class="checkbox-label">
					<input
						type="checkbox"
						v-model="useDithering"
						@change="emit('update-settings')"
					/>
					<span>Use Floyd-Steinberg Dithering for smoother gradients</span>
				</label>

				<label>
					<strong>Drop colours used fewer than:</strong>
					<input v-model.number="minColourCount" type="number" min="1" max="50" class="num-input"/>
					<span>{{ minColourCount === 1 ? 'time (off)' : 'times' }}</span>
				</label>
			</div>
		</div>

		<p v-if="selectedPresetDescription" class="preset-hint">
			<em>{{ selectedPresetDescription }}</em>
		</p>

		<!-- Active Swatches -->
		<div class="swatch-grid">
			<div v-for="c in palette" :key="c.id" class="swatch-chip">
				<span class="color-swatch-box" :style="{ backgroundColor: c.hex }"></span>
				<span>
          <strong v-if="c.code">[{{ c.code }}]</strong> {{ c.name }} ({{ c.symbol }})
        </span>
				<button type="button" class="remove-btn" @click="emit('remove-color', c.id)" title="Remove">
					×
				</button>
			</div>
		</div>

		<!-- Add custom colour -->
		<form class="add-form" @submit.prevent="submitColor">
			<input v-model="form.code" placeholder="Code (e.g. DMC 310)" class="code-input"/>
			<input v-model="form.name" placeholder="Colour name" required/>
			<input v-model="form.hex" title="Choose colour" type="color"/>
			<input v-model="form.symbol" maxlength="1" placeholder="Sym" class="symbol-input"/>
			<button type="submit">Add custom colour</button>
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
