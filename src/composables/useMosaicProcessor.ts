import {computed, ref} from 'vue'
import {CRAFT_ESTIMATES, GRID_LIMITS} from '../data/appConfig'
import {MEASUREMENT_STANDARDS} from '../data/standards'
import type {ColorRequirement, MosaicGrid, PaletteColor, PresetPalette} from '../types/mosaic'
import {PRESET_PALETTES} from '../data/presetPalettes'
import {clampByte, extractDominantPalette, findClosestColor, hexToRgb} from '../utils/colorMath'
import {pruneRareColours} from '../utils/pruneRareColours'

export function useMosaicProcessor() {
	const imageSrc = ref<string | null>(null)
	const loadedImageElement = ref<HTMLImageElement | null>(null)
	const gridWidth = ref<number>(GRID_LIMITS.defaultWidth)
	const useDithering = ref<boolean>(false)
	const minColorCount = ref<number>(1) // 1 keeps every colour used at least once
	const fabricCount = ref<number>(14)
	const strandCount = ref<number>(2)

	// Initialise with the first preset (DMC Essential)
	const palette = ref<PaletteColor[]>(
		PRESET_PALETTES[0].colors.map((c, i) => ({...c, id: i + 1}))
	)

	const rawGridData = ref<MosaicGrid>([])
	const gridData = computed<MosaicGrid>({
		get: () => pruneRareColours(rawGridData.value, Math.max(1, Number(minColorCount.value) || 1)),
		set: (next) => {
			rawGridData.value = next
		},
	})

	function loadPresetPalette(preset: PresetPalette): void {
		palette.value = preset.colors.map((c, idx) => ({
			...c,
			id: Date.now() + idx,
		}))
		processImage()
	}

	function autoExtractPalette(colorCount: number): void {
		if(!loadedImageElement.value) return
		const extracted = extractDominantPalette(loadedImageElement.value, colorCount)
		if(extracted.length > 0) {
			palette.value = extracted
			processImage()
		}
	}

	function addColor(name: string, hex: string, symbol: string, code?: string): void {
		if(!name.trim()) return
		palette.value.push({
			id: Date.now(),
			code: code?.trim() || undefined,
			name: name.trim(),
			hex,
			symbol: symbol.trim() || '•',
		})
		processImage()
	}

	function removeColor(id: number): void {
		if(palette.value.length <= 1) return
		palette.value = palette.value.filter((c) => c.id !== id)
		processImage()
	}

	function setImageFile(file: File): void {
		const reader = new FileReader()
		reader.onload = (e) => {
			const result = (e.target?.result as string) ?? null
			imageSrc.value = result
			if(!result) return

			const img = new Image()
			img.onload = () => {
				loadedImageElement.value = img
				processImage()
			}
			img.src = result
		}
		reader.readAsDataURL(file)
	}

	function processImage(): void {
		const img = loadedImageElement.value
		if(!img || palette.value.length === 0) return

		const aspectRatio = img.height / img.width
		const columns = Number(gridWidth.value)
		const rows = Math.max(1, Math.round(columns * aspectRatio))

		const offCanvas = document.createElement('canvas')
		offCanvas.width = columns
		offCanvas.height = rows
		const context = offCanvas.getContext('2d')
		if(!context) return

		context.drawImage(img, 0, 0, columns, rows)
		const imgData = context.getImageData(0, 0, columns, rows).data

		// Copy pixels into a mutable float buffer so Floyd-Steinberg error diffusion can modify neighbours
		const buffer = new Float32Array(columns * rows * 3)
		for(let i = 0; i < columns * rows; i++) {
			buffer[i * 3] = imgData[i * 4]
			buffer[i * 3 + 1] = imgData[i * 4 + 1]
			buffer[i * 3 + 2] = imgData[i * 4 + 2]
		}

		const newGrid: MosaicGrid = []

		for(let y = 0; y < rows; y++) {
			const row: PaletteColor[] = []
			for(let x = 0; x < columns; x++) {
				const idx = (y * columns + x) * 3
				const oldR = clampByte(buffer[idx])
				const oldG = clampByte(buffer[idx + 1])
				const oldB = clampByte(buffer[idx + 2])

				const matched = findClosestColor(oldR, oldG, oldB, palette.value)
				row.push(matched)

				if(useDithering.value) {
					const matchedRgb = hexToRgb(matched.hex)
					const errR = oldR - matchedRgb.r
					const errG = oldG - matchedRgb.g
					const errB = oldB - matchedRgb.b

					distributeError(buffer, columns, rows, x + 1, y, errR, errG, errB, 7 / 16)
					distributeError(buffer, columns, rows, x - 1, y + 1, errR, errG, errB, 3 / 16)
					distributeError(buffer, columns, rows, x, y + 1, errR, errG, errB, 5 / 16)
					distributeError(buffer, columns, rows, x + 1, y + 1, errR, errG, errB, 1 / 16)
				}
			}
			newGrid.push(row)
		}

		gridData.value = newGrid
	}

	function distributeError(
		buffer: Float32Array,
		columns: number,
		rows: number,
		x: number,
		y: number,
		errR: number,
		errG: number,
		errB: number,
		weight: number
	): void {
		if(x < 0 || x >= columns || y < 0 || y >= rows) return
		const idx = (y * columns + x) * 3
		buffer[idx] += errR * weight
		buffer[idx + 1] += errG * weight
		buffer[idx + 2] += errB * weight
	}

	const colorSummary = computed<ColorRequirement[]>(() => {
		const counts = new Map<number, ColorRequirement>()
		for(const c of palette.value) {
			counts.set(c.id, {...c, count: 0, meters: '0.00', skeins: 0})
		}

		for(const row of gridData.value) {
			for(const cell of row) {
				const entry = counts.get(cell.id)
				if(entry) entry.count++
			}
		}

		return Array.from(counts.values())
			.filter((item) => item.count > 0)
			.map((item) => {
				// Formula: (4 / Aida count) inches per stitch * (strands / 2) * 1.15 (15% anchoring waste buffer)
				const inchesPerStitch = CRAFT_ESTIMATES.crossStitchInchesPerStitchAt1Count / Math.max(1, fabricCount.value);
				const strandFactor = strandCount.value / CRAFT_ESTIMATES.crossStitchBaseStrands;
				const metersPerStitch = inchesPerStitch * MEASUREMENT_STANDARDS.metresPerInch * strandFactor * CRAFT_ESTIMATES.crossStitchWasteMultiplier;
				const totalMeters = item.count * metersPerStitch;
				return {
					...item,
					meters: totalMeters.toFixed(2),
					skeins: Math.max(1, Math.ceil(totalMeters	/ MEASUREMENT_STANDARDS.standardFlossSkeinMetres)),
				}
			})
			.sort((a, b) => b.count - a.count)
	})

	return {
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
	}
}
