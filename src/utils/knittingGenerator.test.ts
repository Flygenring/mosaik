import {describe, expect, it} from 'vitest'
import type {MosaicGrid, PaletteColor} from '../types/mosaic'
import {
	buildKnittingRows,
	buildYarnCodes,
	estimateYarnRequirements,
	finishedSizeCm,
	findDuplicateStitchCandidates
} from './knittingGenerator'

const A: PaletteColor = {id: 1, name: 'Navy', hex: '#1B3B6F', symbol: '●'}
const B: PaletteColor = {id: 2, name: 'Cream', hex: '#F4F4F4', symbol: '○'}

describe('knittingGenerator', () => {
	it('reads flat rows bottom-up, alternating right-to-left and left-to-right', () => {
		const grid: MosaicGrid = [
			[A, B, B], // Row 2 (top)
			[A, A, B], // Row 1 (cast-on)
		]
		const codes = new Map([
			[A.id, 'A'],
			[B.id, 'B'],
		])

		const flatRows = buildKnittingRows(grid, codes, 'flat', 'stranded')
		expect(flatRows).toMatchObject([
			{rowNumber: 1, side: 'RS', direction: 'rtl', summary: '1B, 2A'},
			{rowNumber: 2, side: 'WS', direction: 'ltr', summary: '1A, 2B'},
		])

		const roundRows = buildKnittingRows(grid, codes, 'round', 'stranded')
		expect(roundRows).toMatchObject([
			{rowNumber: 1, side: 'RS', direction: 'rtl', summary: '1B, 2A'},
			{rowNumber: 2, side: 'RS', direction: 'rtl', summary: '2B, 1A'},
		])
	})

	it('measures interior floats only in stranded mode', () => {
		const grid: MosaicGrid = [[A, B, B, B, B, B, B, A]]
		const codes = buildYarnCodes(grid)

		const stranded = buildKnittingRows(grid, codes, 'flat', 'stranded')
		const intarsia = buildKnittingRows(grid, codes, 'flat', 'intarsia')

		expect(stranded[0].maxFloat).toBe(6)
		expect(intarsia[0].maxFloat).toBe(0)
	})

	it('estimates higher yarn usage for stranded floats than intarsia and computes gauge size', () => {
		const grid: MosaicGrid = Array.from({length: 28}, () => Array(22).fill(A))
		const codes = buildYarnCodes(grid)

		const stranded = estimateYarnRequirements(grid, codes, {
			stitchesPer10Cm: 22,
			rowsPer10Cm: 28,
			ballMetres: 100,
			technique: 'stranded',
			construction: 'flat',
		})
		const intarsia = estimateYarnRequirements(grid, codes, {
			stitchesPer10Cm: 22,
			rowsPer10Cm: 28,
			ballMetres: 100,
			technique: 'intarsia',
			construction: 'flat',
		})

		expect(stranded[0].metres).toBeGreaterThan(intarsia[0].metres)
		expect(finishedSizeCm(grid, 22, 28)).toEqual({widthCm: '10.0', heightCm: '10.0'})
	})

	it('flags isolated small-count accents for duplicate stitch, but not touching pairs', () => {
		const accent: PaletteColor = {id: 3, name: 'Gold', hex: '#AA7F2E', symbol: '★'}
		const touched: PaletteColor = {id: 4, name: 'Teal', hex: '#008F9B', symbol: '◈'}

		const grid: MosaicGrid = [
			[A, accent, A, A],
			[A, A, A, A],
			[A, touched, touched, A],
		]

		const candidates = findDuplicateStitchCandidates(grid)
		expect(candidates.has(accent.id)).toBe(true)
		expect(candidates.has(touched.id)).toBe(false)
		expect(candidates.has(A.id)).toBe(false)
	})
})
