import type {DotsPartRequirement, DotsShape, DotsTilePlacement, MosaicGrid, PaletteColor,} from '../types/mosaic'
import {findClosestColor, hexToRgb} from './colorMath'

type ShapeFamily = '1x1-round' | '1x1-square' | '1x1-quarter' | '2x2-round';

function shapeFamilyOf(shape: DotsShape): ShapeFamily {
	if(shape.startsWith('1x1-quarter-')) return '1x1-quarter'
	return shape as ShapeFamily
}

function splitToSquares(tile: DotsTilePlacement): DotsTilePlacement[] {
	if(tile.size === 1) {
		return [{...tile, shape: '1x1-square'}]
	}
	return [
		{x: tile.x, y: tile.y, size: 1, shape: '1x1-square', color: tile.color},
		{x: tile.x + 1, y: tile.y, size: 1, shape: '1x1-square', color: tile.color},
		{x: tile.x, y: tile.y + 1, size: 1, shape: '1x1-square', color: tile.color},
		{x: tile.x + 1, y: tile.y + 1, size: 1, shape: '1x1-square', color: tile.color},
	]
}

function bucketCountsByColour(placements: DotsTilePlacement[]) {
	const byColour = new Map<number, Map<ShapeFamily, number>>()
	for(const tile of placements) {
		let buckets = byColour.get(tile.color.id)
		if(!buckets) {
			buckets = new Map<ShapeFamily, number>()
			byColour.set(tile.color.id, buckets)
		}
		const family = shapeFamilyOf(tile.shape)
		buckets.set(family, (buckets.get(family) ?? 0) + 1)
	}
	return byColour
}

/**
 * Converts a 2D colour grid into an optimised layout of LEGO DOTS tile shapes:
 * - 2x2 Round tiles for uniform 2x2 colour blocks
 * - 1x1 Quarter-Circle tiles for diagonal anti-aliased edges
 * - 1x1 Square tiles for orthogonal solid areas
 * - 1x1 Round tiles for isolated accents
 */
export function generateDotsLayout(
	grid: MosaicGrid,
	useQuarterTiles = true,
	use2x2Tiles = true
): DotsTilePlacement[] {
	const rows = grid.length
	const cols = grid[0]?.length ?? 0
	if(!rows || !cols) return []

	const visited: boolean[][] = Array.from({length: rows}, () => Array(cols).fill(false))
	const placements: DotsTilePlacement[] = []

	const sameColor = (r: number, c: number, target: PaletteColor): boolean => {
		if(r < 0 || r >= rows || c < 0 || c >= cols) return false
		return grid[r][c].id === target.id
	}

	// Pass 1: Merge uniform 2x2 blocks into 2x2 Round Tiles
	if(use2x2Tiles) {
		for(let y = 0; y < rows - 1; y++) {
			for(let x = 0; x < cols - 1; x++) {
				if(visited[y][x] || visited[y][x + 1] || visited[y + 1][x] || visited[y + 1][x + 1]) {
					continue
				}
				const c = grid[y][x]
				if(
					sameColor(y, x + 1, c) &&
					sameColor(y + 1, x, c) &&
					sameColor(y + 1, x + 1, c)
				) {
					visited[y][x] = visited[y][x + 1] = visited[y + 1][x] = visited[y + 1][x + 1] = true
					placements.push({x, y, size: 2, shape: '2x2-round', color: c})
				}
			}
		}
	}

	// Pass 2: Assign 1x1 Quarter-Circles, 1x1 Squares, and 1x1 Rounds
	for(let y = 0; y < rows; y++) {
		for(let x = 0; x < cols; x++) {
			if(visited[y][x]) continue
			visited[y][x] = true

			const c = grid[y][x]
			const top = sameColor(y - 1, x, c)
			const bottom = sameColor(y + 1, x, c)
			const left = sameColor(y, x - 1, c)
			const right = sameColor(y, x + 1, c)

			let shape: DotsShape = '1x1-square'

			if(useQuarterTiles) {
				// Detect outer corners where exactly two perpendicular neighbours match
				if(!top && !left && bottom && right) {
					shape = '1x1-quarter-br' // Curve faces top-left, connects bottom & right
				} else if(!top && !right && bottom && left) {
					shape = '1x1-quarter-bl' // Curve faces top-right, connects bottom & left
				} else if(!bottom && !left && top && right) {
					shape = '1x1-quarter-tr' // Curve faces bottom-left, connects top & right
				} else if(!bottom && !right && top && left) {
					shape = '1x1-quarter-tl' // Curve faces bottom-right, connects top & left
				} else if(!top && !bottom && !left && !right) {
					shape = '1x1-round' // Isolated single dot
				}
			} else if(!top && !bottom && !left && !right) {
				shape = '1x1-round'
			}

			placements.push({x, y, size: 1, shape, color: c})
		}
	}

	return placements
}

/**
 * Summarises required LEGO DOTS pieces grouped by Colour + Shape.
 */
export function summarizeDotsParts(placements: DotsTilePlacement[]): DotsPartRequirement[] {
	const map = new Map<string, DotsPartRequirement>()

	const shapeNames: Record<DotsShape, string> = {
		'1x1-round': '1×1 Round Tile',
		'1x1-square': '1×1 Square Tile',
		'1x1-quarter-tl': '1×1 Quarter-Circle Tile',
		'1x1-quarter-tr': '1×1 Quarter-Circle Tile',
		'1x1-quarter-br': '1×1 Quarter-Circle Tile',
		'1x1-quarter-bl': '1×1 Quarter-Circle Tile',
		'2x2-round': '2×2 Round Tile',
	}

	for(const p of placements) {
		const label = shapeNames[p.shape]
		const key = `${p.color.id}-${label}`
		const existing = map.get(key)
		if(existing) {
			existing.count++
		} else {
			map.set(key, {
				key,
				color: p.color,
				shapeLabel: label,
				count: 1,
			})
		}
	}

	return Array.from(map.values()).sort((a, b) => b.count - a.count)
}

/**
 * Renders the LEGO DOTS baseplate and shaped tiles onto an HTML5 Canvas.
 */
export function renderDotsCanvas(
	canvas: HTMLCanvasElement,
	grid: MosaicGrid,
	placements: DotsTilePlacement[],
	cellSize = 24
): void {
	const rows = grid.length
	const cols = grid[0]?.length ?? 0
	if(!rows || !cols) return

	canvas.width = cols * cellSize
	canvas.height = rows * cellSize
	const ctx = canvas.getContext('2d')
	if(!ctx) return

	// Dark DOTS baseplate + subtle stud grid
	ctx.fillStyle = '#181A1F'
	ctx.fillRect(0, 0, canvas.width, canvas.height)

	for(let y = 0; y < rows; y++) {
		for(let x = 0; x < cols; x++) {
			ctx.beginPath()
			ctx.arc(x * cellSize + cellSize / 2, y * cellSize + cellSize / 2, cellSize * 0.25, 0, Math.PI * 2)
			ctx.fillStyle = '#262930'
			ctx.fill()
		}
	}

	// Draw each shaped DOTS tile
	for(const tile of placements) {
		const px = tile.x * cellSize
		const py = tile.y * cellSize
		const pad = 1.2

		ctx.fillStyle = tile.color.hex
		ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)'
		ctx.lineWidth = 1

		ctx.beginPath()
		if(tile.shape === '2x2-round') {
			const span = cellSize * 2
			ctx.arc(px + span / 2, py + span / 2, span / 2 - pad, 0, Math.PI * 2)
		} else if(tile.shape === '1x1-round') {
			ctx.arc(px + cellSize / 2, py + cellSize / 2, cellSize / 2 - pad, 0, Math.PI * 2)
		} else if(tile.shape === '1x1-square') {
			ctx.roundRect(px + pad, py + pad, cellSize - pad * 2, cellSize - pad * 2, 3)
		} else if(tile.shape === '1x1-quarter-br') {
			// Corner at bottom-right, arc sweeps top-right to bottom-left
			const cx = px + cellSize - pad
			const cy = py + cellSize - pad
			const r = cellSize - pad * 2
			ctx.moveTo(cx, cy)
			ctx.arc(cx, cy, r, Math.PI, Math.PI * 1.5)
			ctx.closePath()
		} else if(tile.shape === '1x1-quarter-bl') {
			const cx = px + pad
			const cy = py + cellSize - pad
			const r = cellSize - pad * 2
			ctx.moveTo(cx, cy)
			ctx.arc(cx, cy, r, Math.PI * 1.5, 0)
			ctx.closePath()
		} else if(tile.shape === '1x1-quarter-tr') {
			const cx = px + cellSize - pad
			const cy = py + pad
			const r = cellSize - pad * 2
			ctx.moveTo(cx, cy)
			ctx.arc(cx, cy, r, Math.PI * 0.5, Math.PI)
			ctx.closePath()
		} else if(tile.shape === '1x1-quarter-tl') {
			const cx = px + pad
			const cy = py + pad
			const r = cellSize - pad * 2
			ctx.moveTo(cx, cy)
			ctx.arc(cx, cy, r, 0, Math.PI * 0.5)
			ctx.closePath()
		}

		ctx.fill()
		ctx.stroke()

		// Subtle glossy tile sheen
		ctx.fillStyle = 'rgba(255, 255, 255, 0.16)'
		ctx.fill()
	}
}

/**
 * Trims sparse DOTS parts in order:
 * 1. Change shapes into existing 1×1 squares
 * 2. Drop rare shape buckets into that colour's dominant shape
 * 3. Drop colours whose total tile count stays below `minCount`
 */
export function optimiseDotsLayout(
	grid: MosaicGrid,
	useQuarterTiles = true,
	use2x2Tiles = true,
	minCount = 1
): DotsTilePlacement[] {
	const threshold = Math.max(1, Math.floor(minCount))
	let placements = generateDotsLayout(grid, useQuarterTiles, use2x2Tiles)
	if(threshold <= 1 || placements.length === 0) return placements

	placements = consolidateShapes(placements, threshold)

	// Stage 3: drop colours whose total tile count is still below threshold
	const tileTotals = new Map<number, {colour: PaletteColor; count: number}>()
	for(const tile of placements) {
		const entry = tileTotals.get(tile.color.id)
		if(entry) {
			entry.count += 1
		} else {
			tileTotals.set(tile.color.id, {colour: tile.color, count: 1})
		}
	}

	const ranked = Array.from(tileTotals.values()).sort((a, b) => b.count - a.count)
	if(ranked.length <= 1) return placements

	let kept = ranked.filter((entry) => entry.count >= threshold).map((entry) => entry.colour)
	if(kept.length === 0) kept = [ranked[0].colour]
	if(kept.length === ranked.length) return placements

	const keptIds = new Set(kept.map((c) => c.id))
	const remap = new Map<number, PaletteColor>()
	for(const {colour} of ranked) {
		if(keptIds.has(colour.id)) continue
		const {r, g, b} = hexToRgb(colour.hex)
		remap.set(colour.id, findClosestColor(r, g, b, kept))
	}

	const prunedGrid = grid.map((row) => row.map((cell) => remap.get(cell.id) ?? cell))
	return consolidateShapes(
		generateDotsLayout(prunedGrid, useQuarterTiles, use2x2Tiles),
		threshold
	)
}

function consolidateShapes(
	initial: DotsTilePlacement[],
	threshold: number
): DotsTilePlacement[] {
	// Stage 1: fold rare shapes into 1×1 squares when that colour already uses squares
	const stage1Counts = bucketCountsByColour(initial)
	let next: DotsTilePlacement[] = []

	for(const tile of initial) {
		const buckets = stage1Counts.get(tile.color.id)!
		const family = shapeFamilyOf(tile.shape)
		const count = buckets.get(family) ?? 0
		const hasSquares = (buckets.get('1x1-square') ?? 0) > 0

		if(family !== '1x1-square' && count < threshold && hasSquares) {
			next.push(...splitToSquares(tile))
		} else {
			next.push(tile)
		}
	}

	// Stage 2: drop any remaining rare shape bucket into that colour's dominant shape
	const stage2Counts = bucketCountsByColour(next)
	const dominantByColour = new Map<number, ShapeFamily>()

	for(const [colourId, buckets] of stage2Counts.entries()) {
		const sorted = Array.from(buckets.entries()).sort((a, b) => b[1] - a[1])
		dominantByColour.set(colourId, sorted[0][0])
	}

	const finalPlacements: DotsTilePlacement[] = []
	for(const tile of next) {
		const buckets = stage2Counts.get(tile.color.id)!
		const family = shapeFamilyOf(tile.shape)
		const count = buckets.get(family) ?? 0
		const dominant = dominantByColour.get(tile.color.id)!

		if(family === dominant || count >= threshold) {
			finalPlacements.push(tile)
			continue
		}

		if(dominant === '1x1-round' && tile.size === 1) {
			finalPlacements.push({...tile, shape: '1x1-round'})
		} else {
			// A 2×2 tile cannot become a single 1×1 round, and a 1×1 cannot become 2×2
			finalPlacements.push(...splitToSquares(tile))
		}
	}

	return finalPlacements
}
