import {describe, expect, it} from 'vitest'
import type {DotsEnabledShapes, MosaicGrid, PaletteColor} from '../types/mosaic'
import {DEFAULT_DOTS_SHAPES, generateDotsLayout, optimiseDotsLayout, summarizeDotsParts} from './dotsGenerator'

const A: PaletteColor = {id: 1, name: 'Azure', hex: '#68C3E2', symbol: '●'}
const B: PaletteColor = {id: 2, name: 'Coral', hex: '#FF6D70', symbol: '♥'}

function shapes(overrides: Partial<DotsEnabledShapes>): DotsEnabledShapes {
	return {...DEFAULT_DOTS_SHAPES, ...overrides}
}

function assertExactCoverage(grid: MosaicGrid, placements: ReturnType<typeof generateDotsLayout>, matchInputColors = true) {
	const rows = grid.length
	const columns = grid[0].length
	const covered = Array.from({length: rows}, () => Array(columns).fill(0))

	for(const tile of placements) {
		for(let dy = 0; dy < tile.height; dy++) {
			for(let dx = 0; dx < tile.width; dx++) {
				expect(tile.y + dy).toBeLessThan(rows)
				expect(tile.x + dx).toBeLessThan(columns)
				if(matchInputColors) {
					expect(grid[tile.y + dy][tile.x + dx].id).toBe(tile.color.id)
				}
				covered[tile.y + dy][tile.x + dx] += 1
			}
		}
	}

	for(const row of covered) {
		for(const hits of row) {
			expect(hits).toBe(1)
		}
	}
}

describe('dotsGenerator', () => {
	it('merges uniform 2x2 blocks into 2x2-round tiles', () => {
		const grid: MosaicGrid = [
			[A, A],
			[A, A],
		]

		const layout = generateDotsLayout(grid)
		assertExactCoverage(grid, layout)
		expect(layout).toHaveLength(1)
		expect(layout[0].shape).toBe('2x2-round')
	})

	it('merges 1x2 horizontal and vertical pairs and groups both under 1×2 Rectangle Tile', () => {
		const grid: MosaicGrid = [
			[A, A, B],
			[B, A, B],
		]

		const layout = generateDotsLayout(grid, shapes({round2x2: false, quarter1x1: false}))
		assertExactCoverage(grid, layout)

		expect(layout.find((t) => t.x === 0 && t.y === 0)).toMatchObject({
			width: 2,
			height: 1,
			shape: '1x2-horizontal',
			color: A,
		})
		expect(layout.find((t) => t.x === 2 && t.y === 0)).toMatchObject({
			width: 1,
			height: 2,
			shape: '1x2-vertical',
			color: B,
		})

		const parts = summarizeDotsParts(layout)
		expect(parts.find((p) => p.color.id === B.id)).toMatchObject({
			color: B,
			shapeLabel: '1×2 Rectangle Tile',
			count: 1,
		})
	})

	it('splits rare 1x2 rectangles into 1x1 tiles when below threshold', () => {
		const grid: MosaicGrid = [
			[A, A, B],
			[A, B, A],
		]

		const layout = optimiseDotsLayout(
			grid,
			shapes({round2x2: false, quarter1x1: false}),
			2
		)
		assertExactCoverage(grid, layout)

		const aParts = summarizeDotsParts(layout).filter((p) => p.color.id === A.id)
		expect(aParts).toEqual([
			expect.objectContaining({shapeLabel: '1×1 Square Tile', count: 4}),
		])
	})

	it('uses quarter-circle tiles on outer corners and round tiles for isolated dots', () => {
		const grid: MosaicGrid = [
			[B, B, B, B],
			[B, A, A, B],
			[B, A, B, B],
			[B, B, B, A],
		]

		const layout = generateDotsLayout(grid, shapes({round2x2: false, rectangle1x2: false}))
		assertExactCoverage(grid, layout)

		const aTiles = layout.filter((t) => t.color.id === A.id)
		expect(aTiles.find((t) => t.x === 1 && t.y === 1)?.shape).toBe('1x1-quarter-bottom-right')
		expect(aTiles.find((t) => t.x === 3 && t.y === 3)?.shape).toBe('1x1-round')
	})

	it('uses 1x1-round tiles across the grid when 1x1-square is disabled', () => {
		const grid: MosaicGrid = [
			[A, A, B],
			[A, A, B],
		]

		const layout = generateDotsLayout(
			grid,
			shapes({round2x2: false, rectangle1x2: false, quarter1x1: false, square1x1: false, round1x1: true})
		)
		assertExactCoverage(grid, layout)
		expect(layout.every((t) => t.shape === '1x1-round')).toBe(true)
	})

	it('still covers every cell if all shape checkboxes are disabled', () => {
		const grid: MosaicGrid = [
			[A, A],
			[B, A],
		]

		const layout = generateDotsLayout(grid, {
			round2x2: false,
			rectangle1x2: false,
			quarter1x1: false,
			square1x1: false,
			round1x1: false,
		})
		assertExactCoverage(grid, layout)
		expect(layout).toHaveLength(4)
	})

	it('splits a lone 2x2 tile into 1x1 squares when that colour already uses squares', () => {
		// 2×2 block at (0,0)-(1,1) plus three 1×1 squares along row 2
		const grid: MosaicGrid = [
			[A, A, B],
			[A, A, B],
			[A, A, A],
		]

		const layout = optimiseDotsLayout(grid, shapes({rectangle1x2: false, quarter1x1: false}), 2)
		assertExactCoverage(grid, layout)

		const aParts = summarizeDotsParts(layout).filter((p) => p.color.id === A.id)
		expect(aParts).toEqual([
			expect.objectContaining({shapeLabel: '1×1 Square Tile', count: 7}),
		])
	})

	it('assigns all four quarter-circle orientations around an isolated rectangle', () => {
		const grid: MosaicGrid = [
			[B, B, B, B, B],
			[B, A, A, A, B],
			[B, A, A, A, B],
			[B, A, A, A, B],
			[B, B, B, B, B],
		]

		const layout = generateDotsLayout(grid, shapes({round2x2: false, rectangle1x2: false}))
		assertExactCoverage(grid, layout)

		const shapeAt = (x: number, y: number) =>
			layout.find((t) => t.x === x && t.y === y)?.shape

		expect(shapeAt(1, 1)).toBe('1x1-quarter-bottom-right')
		expect(shapeAt(3, 1)).toBe('1x1-quarter-bottom-left')
		expect(shapeAt(1, 3)).toBe('1x1-quarter-top-right')
		expect(shapeAt(3, 3)).toBe('1x1-quarter-top-left')
		expect(shapeAt(2, 2)).toBe('1x1-square')
	})

	it('handles 1×1 and single-strip grids without out-of-bounds reads', () => {
		const grids: MosaicGrid[] = [
			[[A]],
			[[A, A, B, A, A]],
			[[A], [A], [B], [A], [A]],
		]

		for(const grid of grids) {
			const layout = optimiseDotsLayout(grid, DEFAULT_DOTS_SHAPES, 2)
			assertExactCoverage(grid, layout, false)
			expect(layout.some((t) => t.shape === '2x2-round')).toBe(false)
		}
	})
})
