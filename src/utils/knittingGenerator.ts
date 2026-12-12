import type {KnittingConstruction, KnittingRowInstruction, KnittingTechnique, MosaicGrid, PaletteColor, YarnRequirement,} from '../types/mosaic'
import {t} from '../composables/useI18n'
import {CRAFT_ESTIMATES} from '../data/appConfig'
import {MEASUREMENT_STANDARDS} from '../data/standards'
import {tintHexToCss} from './geometry.ts'

export interface KnittingSettings {
	stitchesPer10Cm: number;
	rowsPer10Cm: number;
	ballMetres: number;
	technique: KnittingTechnique;
	construction: KnittingConstruction;
}

export interface YarnWeightPreset {
	id: 'fingering' | 'dk' | 'worsted' | 'chunky';
	label: string;
	stitchesPer10Cm: number;
	rowsPer10Cm: number;
	ballMetres: number;
}

export const YARN_WEIGHT_PRESETS: YarnWeightPreset[] = [
	{id: 'fingering', label: 'Fingering / 4-ply', stitchesPer10Cm: 28, rowsPer10Cm: 36, ballMetres: 200},
	{id: 'dk', label: 'DK / 8-ply', stitchesPer10Cm: 22, rowsPer10Cm: 28, ballMetres: 100},
	{id: 'worsted', label: 'Worsted / Aran', stitchesPer10Cm: 18, rowsPer10Cm: 24, ballMetres: 100},
	{id: 'chunky', label: 'Chunky / Bulky', stitchesPer10Cm: 14, rowsPer10Cm: 18, ballMetres: 60},
]

/** Assigns short yarn codes (A, B, ..., Z, AA...) ordered by stitch count. */
export function buildYarnCodes(grid: MosaicGrid): Map<number, string> {
	const counts = new Map<number, number>()
	for(const row of grid) {
		for(const cell of row) {
			counts.set(cell.id, (counts.get(cell.id) ?? 0) + 1)
		}
	}

	const orderedIds = Array.from(counts.entries())
		.sort((a, b) => b[1] - a[1])
		.map(([id]) => id)

	const codes = new Map<number, string>()
	orderedIds.forEach((id, index) => {
		codes.set(id, indexToCode(index))
	})
	return codes
}

function indexToCode(index: number): string {
	let n = index
	let code = ''
	do {
		code = String.fromCharCode(65 + (n % 26)) + code
		n = Math.floor(n / 26) - 1
	} while(n >= 0)
	return code
}

/**
 * Generates written rows from cast-on (bottom) upwards.
 * Flat knitting alternates RS (right-to-left) and WS (left-to-right);
 * knitting in the round reads every row RS (right-to-left).
 */
export function buildKnittingRows(
	grid: MosaicGrid,
	codes: Map<number, string>,
	construction: KnittingConstruction,
	technique: KnittingTechnique
): KnittingRowInstruction[] {
	const totalRows = grid.length
	if(totalRows === 0) return []

	const instructions: KnittingRowInstruction[] = []

	for(let rowNumber = 1; rowNumber <= totalRows; rowNumber++) {
		const sourceRow = grid[totalRows - rowNumber]
		const isRs = construction === 'round' || rowNumber % 2 === 1
		const side = t(isRs ? 'knitting.side.right' : 'knitting.side.wrong')
		const direction: 'rtl' | 'ltr' = side === 'RS' ? 'rtl' : 'ltr'

		const ordered = direction === 'rtl' ? [...sourceRow].reverse() : sourceRow
		const runs: Array<{code: string; count: number}> = []

		for(const cell of ordered) {
			const code = codes.get(cell.id) ?? '?'
			const last = runs[runs.length - 1]
			if(last && last.code === code) {
				last.count += 1
			} else {
				runs.push({code, count: 1})
			}
		}

		// Only interior runs create floats; edge runs do not carry behind another colour
		let maxFloat = 0
		if(technique === 'stranded' && runs.length > 2) {
			for(let i = 1; i < runs.length - 1; i++) {
				if(runs[i].count > maxFloat) maxFloat = runs[i].count
			}
		}

		instructions.push({
			rowNumber,
			side,
			direction,
			summary: runs.map((r) => `${r.count}${r.code}`).join(', '),
			maxFloat,
		})
	}

	return instructions
}

/**
 * Estimates yarn per colour from gauge.
 * One stockinette loop uses roughly 2× stitch width + 2× row height;
 * stranded adds ~25% for floats, intarsia ~15% for bobbin ends.
 */
export function estimateYarnRequirements(
	grid: MosaicGrid,
	codes: Map<number, string>,
	settings: KnittingSettings
): YarnRequirement[] {
	const counts = new Map<number, {colour: PaletteColor; stitches: number}>()
	for(const row of grid) {
		for(const cell of row) {
			const entry = counts.get(cell.id)
			if(entry) {
				entry.stitches += 1
			} else {
				counts.set(cell.id, {colour: cell, stitches: 1})
			}
		}
	}

	const stitchWidthMm = MEASUREMENT_STANDARDS.millimetresPer10Cm / Math.max(1, settings.stitchesPer10Cm)
	const rowHeightMm = MEASUREMENT_STANDARDS.millimetresPer10Cm / Math.max(1, settings.rowsPer10Cm)
	const overhead =
		settings.technique === 'stranded'
			? CRAFT_ESTIMATES.knittingStrandedOverhead
			: CRAFT_ESTIMATES.knittingIntarsiaOverhead
	const mmPerStitch = (2 * stitchWidthMm + 2 * rowHeightMm) * overhead
	const ballMetres = Math.max(1, settings.ballMetres)

	return Array.from(counts.values())
		.sort((a, b) => b.stitches - a.stitches)
		.map(({colour, stitches}) => {
			const metres = Number(((stitches * mmPerStitch) / 1000).toFixed(1))
			return {
				colour,
				code: codes.get(colour.id) ?? '?',
				stitches,
				metres,
				balls: Math.max(1, Math.ceil(metres / ballMetres)),
			}
		})
}

export function finishedSizeCm(
	grid: MosaicGrid,
	stitchesPer10Cm: number,
	rowsPer10Cm: number
): {widthCm: string; heightCm: string} {
	const rows = grid.length
	const columns = grid[0]?.length ?? 0
	return {
		widthCm: ((columns / Math.max(1, stitchesPer10Cm)) * 10).toFixed(1),
		heightCm: ((rows / Math.max(1, rowsPer10Cm)) * 10).toFixed(1),
	}
}

export function renderKnittingChart(
	canvas: HTMLCanvasElement,
	grid: MosaicGrid,
	codes: Map<number, string>,
	stitchesPer10Cm: number,
	rowsPer10Cm: number,
	construction: KnittingConstruction = 'flat',
	cellWidth = 24
): void {
	const rows = grid.length
	const columns = grid[0]?.length ?? 0
	if(!rows || !columns) return

	const cellHeight = Math.max(12, Math.round(cellWidth * (stitchesPer10Cm / rowsPer10Cm)))
	const leftRulerW = construction === 'flat' ? 20 : 0
	const rightRulerW = 44
	const rulerH = 24

	canvas.width = leftRulerW + columns * cellWidth + rightRulerW
	canvas.height = rows * cellHeight + rulerH

	const ctx = canvas.getContext('2d')
	if(!ctx) return

	ctx.fillStyle = '#ffffff'
	ctx.fillRect(0, 0, canvas.width, canvas.height)
	ctx.textAlign = 'center'
	ctx.textBaseline = 'middle'
	ctx.font = 'bold 11px monospace'

	for(let y = 0; y < rows; y++) {
		for(let x = 0; x < columns; x++) {
			const cell = grid[y][x]
			const px = leftRulerW + x * cellWidth
			const py = y * cellHeight

			ctx.fillStyle = tintHexToCss(cell.hex)
			ctx.fillRect(px, py, cellWidth, cellHeight)

			ctx.fillStyle = '#111827'
			ctx.fillText(codes.get(cell.id) ?? '?', px + cellWidth / 2, py + cellHeight / 2)

			ctx.strokeStyle = '#cbd5e1'
			ctx.lineWidth = 0.5
			ctx.strokeRect(px, py, cellWidth, cellHeight)
		}

		// Knitter's row numbers on the right edge: bottom = 1
		const knitRow = rows - y
		const isRs = construction === 'round' || knitRow % 2 === 1
		const rowMidY = y * cellHeight + cellHeight / 2

		ctx.fillStyle = '#374151'
		if(isRs) {
			ctx.fillText('←', leftRulerW + columns * cellWidth + 32, rowMidY)
		} else {
			ctx.fillText('→', leftRulerW / 2, rowMidY)
		}
		if(knitRow === 1 || knitRow % 5 === 0 || knitRow === rows) {
			ctx.fillText(String(knitRow), leftRulerW + columns * cellWidth + 14, rowMidY)
		}
	}

	// Column numbers along the bottom edge, right-to-left
	for(let x = 0; x < columns; x++) {
		const knitCol = columns - x
		if(knitCol === 1 || knitCol % 5 === 0 || knitCol === columns) {
			ctx.fillStyle = '#374151'
			ctx.fillText(String(knitCol), leftRulerW + x * cellWidth + cellWidth / 2, rows * cellHeight + rulerH / 2)
		}
	}
}

/**
 * Finds colours where every stitch is isolated (no orthogonal neighbour of the same colour)
 * and total stitches stay small enough that duplicate stitch beats carrying yarn.
 */
export function findDuplicateStitchCandidates(
	grid: MosaicGrid,
	maximumStitches: number = CRAFT_ESTIMATES.knittingDuplicateStitchMaxCells
): Set<number> {
	const rows = grid.length
	const columns = grid[0]?.length ?? 0
	const counts = new Map<number, number>()
	const hasAdjacentSame = new Set<number>()

	for(let y = 0; y < rows; y++) {
		for(let x = 0; x < columns; x++) {
			const id = grid[y][x].id
			counts.set(id, (counts.get(id) ?? 0) + 1)

			if(
				(y > 0 && grid[y - 1][x].id === id) ||
				(y + 1 < rows && grid[y + 1][x].id === id) ||
				(x > 0 && grid[y][x - 1].id === id) ||
				(x + 1 < columns && grid[y][x + 1].id === id)
			) {
				hasAdjacentSame.add(id)
			}
		}
	}

	const candidates = new Set<number>()
	for(const [id, count] of counts.entries()) {
		if(count <= maximumStitches && !hasAdjacentSame.has(id)) {
			candidates.add(id)
		}
	}
	return candidates
}