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
		for(let dy = 0; dy < tile.size; dy++) {
			for(let dx = 0; dx < tile.size; dx++) {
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

	it('uses quarter-circle tiles on outer corners and round tiles for isolated dots', () => {
		const grid: MosaicGrid = [
			[B, B, B, B],
			[B, A, A, B],
			[B, A, B, B],
			[B, B, B, A],
		]

		const layout = generateDotsLayout(grid, shapes({round2x2: false}))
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
			shapes({round2x2: false, quarter1x1: false, square1x1: false, round1x1: true})
		)
		assertExactCoverage(grid, layout)
		expect(layout.every((t) => t.shape === '1x1-round')).toBe(true)
	})

	it('still covers every cell if the user unchecks all four shape boxes', () => {
		const grid: MosaicGrid = [
			[A, A],
			[B, A],
		]

		const layout = generateDotsLayout(grid, {
			round2x2: false,
			quarter1x1: false,
			square1x1: false,
			round1x1: false,
		})
		assertExactCoverage(grid, layout)
		expect(layout).toHaveLength(4)
	})

	it('groups summary counts by color and shape', () => {
		const grid: MosaicGrid = [
			[A, A, B],
			[A, A, B],
		]

		const layout = generateDotsLayout(grid)
		assertExactCoverage(grid, layout)

		const parts = summarizeDotsParts(layout)
		const total = parts.reduce((sum, p) => sum + p.count, 0)
		expect(total).toBe(layout.length)
		expect(parts.find((p) => p.shapeLabel === '2×2 Round Tile')?.count).toBe(1)
	})

	it('splits a lone 2x2 tile into 1x1 squares when that colour already uses squares', () => {
		// 2×2 block at (0,0)-(1,1) plus three 1×1 squares along row 2
		const grid: MosaicGrid = [
			[A, A, B],
			[A, A, B],
			[A, A, A],
		]

		const layout = optimiseDotsLayout(grid, shapes({quarter1x1: false}), 2)
		assertExactCoverage(grid, layout)

		const aParts = summarizeDotsParts(layout).filter((p) => p.color.id === A.id)
		expect(aParts).toHaveLength(1)
		expect(aParts[0].shapeLabel).toBe('1×1 Square Tile')
		expect(aParts[0].count).toBe(7)
	})

	it('drops a colour when its only tile is a single 2x2 below the tile threshold', () => {
		// B has 4 cells (survives cell pruning at 3), but only 1 tile
		const grid: MosaicGrid = [
			[A, A, A, A],
			[A, A, A, A],
			[A, A, B, B],
			[A, A, B, B],
		]

		const layout = optimiseDotsLayout(grid, shapes({quarter1x1: false}), 3)
		assertExactCoverage(grid, layout, false)

		expect(layout.every((t) => t.color.id === A.id)).toBe(true)
	})

	it('re-runs tiling after dropping a colour so newly adjacent cells merge into 2x2 tiles', () => {
		const paleAzure: PaletteColor = {
			id: 3,
			name: 'Pale Azure',
			hex: '#72C9E6',
			symbol: '◇',
		}

		// Pale Azure sits inside a 2×2 corner so A cannot form a 2×2 at (2,2)-(3,3) until it is dropped
		const grid: MosaicGrid = [
			[A, A, A, A],
			[A, A, A, A],
			[A, A, A, A],
			[A, A, A, paleAzure],
		]

		const layout = optimiseDotsLayout(grid, shapes({quarter1x1: false}), 2)
		assertExactCoverage(grid, layout, false)

		expect(layout).toHaveLength(4)
		expect(layout.every((t) => t.color.id === A.id && t.shape === '2x2-round')).toBe(true)
	})

	it('remaps a dropped colour to the nearest surviving colour rather than the most common one', () => {
		const paleAzure: PaletteColor = {
			id: 3,
			name: 'Pale Azure',
			hex: '#72C9E6',
			symbol: '◇',
		}

		// B (Coral) is the most common colour, but paleAzure is much closer to A (Azure)
		const grid: MosaicGrid = [
			[B, B, B, B],
			[B, B, B, B],
			[A, A, B, B],
			[A, paleAzure, B, B],
		]

		const layout = optimiseDotsLayout(grid, shapes({quarter1x1: false}), 2)
		assertExactCoverage(grid, layout, false)

		// Once paleAzure remaps to A, (0,2)-(1,3) forms a 2×2-round tile in A
		const bottomLeft = layout.find((t) => t.x === 0 && t.y === 2)
		expect(bottomLeft).toMatchObject({size: 2, shape: '2x2-round', color: A})
		expect(layout.some((t) => t.color.id === paleAzure.id)).toBe(false)
	})

	it('assigns all four quarter-circle orientations around an isolated rectangle', () => {
		const grid: MosaicGrid = [
			[B, B, B, B, B],
			[B, A, A, A, B],
			[B, A, A, A, B],
			[B, A, A, A, B],
			[B, B, B, B, B],
		]

		const layout = generateDotsLayout(grid, shapes({round2x2: false}))
		assertExactCoverage(grid, layout)

		const shapeAt = (x: number, y: number) =>
			layout.find((t) => t.x === x && t.y === y)?.shape

		expect(shapeAt(1, 1)).toBe('1x1-quarter-bottom-right')
		expect(shapeAt(3, 1)).toBe('1x1-quarter-bottom-left')
		expect(shapeAt(1, 3)).toBe('1x1-quarter-top-right')
		expect(shapeAt(3, 3)).toBe('1x1-quarter-top-left')
		expect(shapeAt(2, 2)).toBe('1x1-square')
	})

	it('keeps quarter-circle tiles once they meet the threshold, and folds them below it', () => {
		const grid: MosaicGrid = [
			[B, B, B, B, B],
			[B, A, A, A, B],
			[B, A, A, A, B],
			[B, A, A, A, B],
			[B, B, B, B, B],
		]

		// All four quarter-circles share one part bucket (count = 4)
		const kept = optimiseDotsLayout(grid, shapes({round2x2: false}), 4)
		assertExactCoverage(grid, kept)
		expect(kept.filter((t) => t.color.id === A.id && t.shape.startsWith('1x1-quarter-'))).toHaveLength(4)

		// At threshold 5, those 4 quarter-circles fold into A's existing 1×1 squares
		const folded = optimiseDotsLayout(grid, shapes({round2x2: false}), 5)
		assertExactCoverage(grid, folded)
		const aParts = summarizeDotsParts(folded).filter((p) => p.color.id === A.id)
		expect(aParts).toEqual([
			expect.objectContaining({shapeLabel: '1×1 Square Tile', count: 9}),
		])
	})

	it('folds a rare 1x1 square into 1x1-round when round dots dominate that colour', () => {
		// A forms two isolated dots plus one orthogonal pair (two squares)
		const grid: MosaicGrid = [
			[A, B, A, B, B],
			[B, B, B, B, B],
			[A, A, B, B, B],
			[B, B, B, B, B],
			[A, B, B, B, B],
		]

		// Before optimisation, A has 3 × 1x1-round and 2 × 1x1-square
		const layout = optimiseDotsLayout(grid, shapes({round2x2: false, quarter1x1: false}), 3)
		assertExactCoverage(grid, layout)

		const aParts = summarizeDotsParts(layout).filter((p) => p.color.id === A.id)
		expect(aParts).toEqual([
			expect.objectContaining({shapeLabel: '1×1 Round Tile', count: 5}),
		])
	})

	it('keeps the most frequent colour when every colour has fewer tiles than the threshold', () => {
		const grid: MosaicGrid = [
			[A, A, B],
			[A, A, B],
		]

		// A has 1 tile (2×2-round), B has 2 tiles (1×1-square); both fall below 5
		const layout = optimiseDotsLayout(grid, shapes({quarter1x1: false}), 5)
		assertExactCoverage(grid, layout, false)

		// Ranking counts tiles rather than cells, so B (2 tiles) beats A (1 tile)
		expect(layout.every((t) => t.color.id === B.id)).toBe(true)
	})

	it('claims overlapping 2x2 candidates in top-left scan order', () => {
		// A 3×2 strip has two overlapping 2×2 candidates: (0,0) and (1,0)
		const grid: MosaicGrid = [
			[A, A, A],
			[A, A, A],
		]

		const layout = generateDotsLayout(grid, shapes({quarter1x1: false}))
		assertExactCoverage(grid, layout)

		const bigTile = layout.find((t) => t.shape === '2x2-round')
		expect(bigTile).toMatchObject({x: 0, y: 0, size: 2})
		expect(layout.filter((t) => t.shape === '1x1-square')).toHaveLength(2)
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
