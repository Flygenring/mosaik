import {describe, expect, it} from 'vitest'
import type {MosaicGrid, PaletteColor} from '../types/mosaic'
import {generateDotsLayout, summarizeDotsParts} from './dotsGenerator'

const A: PaletteColor = {id: 1, name: 'Azure', hex: '#68C3E2', symbol: '●'}
const B: PaletteColor = {id: 2, name: 'Coral', hex: '#FF6D70', symbol: '♥'}

function assertExactCoverage(grid: MosaicGrid, placements: ReturnType<typeof generateDotsLayout>) {
	const rows = grid.length
	const cols = grid[0].length
	const covered = Array.from({length: rows}, () => Array(cols).fill(0))

	for(const tile of placements) {
		for(let dy = 0; dy < tile.size; dy++) {
			for(let dx = 0; dx < tile.size; dx++) {
				expect(tile.y + dy).toBeLessThan(rows)
				expect(tile.x + dx).toBeLessThan(cols)
				expect(grid[tile.y + dy][tile.x + dx].id).toBe(tile.color.id)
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

		const layout = generateDotsLayout(grid, true, true)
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

		const layout = generateDotsLayout(grid, true, false)
		assertExactCoverage(grid, layout)

		const aTiles = layout.filter((t) => t.color.id === A.id)
		expect(aTiles.find((t) => t.x === 1 && t.y === 1)?.shape).toBe('1x1-quarter-br')
		expect(aTiles.find((t) => t.x === 3 && t.y === 3)?.shape).toBe('1x1-round')
	})

	it('groups summary counts by colour and shape', () => {
		const grid: MosaicGrid = [
			[A, A, B],
			[A, A, B],
		]

		const layout = generateDotsLayout(grid, true, true)
		assertExactCoverage(grid, layout)

		const parts = summarizeDotsParts(layout)
		const total = parts.reduce((sum, p) => sum + p.count, 0)
		expect(total).toBe(layout.length)
		expect(parts.find((p) => p.shapeLabel === '2×2 Round Tile')?.count).toBe(1)
	})
})
