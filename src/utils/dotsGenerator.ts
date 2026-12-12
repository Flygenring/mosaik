import type {DotsEnabledShapes, DotsPartRequirement, DotsShape, DotsTilePlacement, MosaicGrid, PaletteColor,} from '../types/mosaic'
import {findClosestColor, hexToRgb} from './colorMath'
import {quarterCircleGeometry, squareTileBox, TILE_PROPORTIONS, type QuarterCircleShape, rectangleTileBox,} from './geometry'
import {t} from '../composables/useI18n'

export const DEFAULT_DOTS_SHAPES: DotsEnabledShapes = {
	round2x2: true,
	rectangle1x2: true,
	quarter1x1: true,
	square1x1: true,
	round1x1: true,
}

function primary1x1Shape(shapes: DotsEnabledShapes): '1x1-square' | '1x1-round' {
	if(shapes.square1x1) return '1x1-square'
	if(shapes.round1x1) return '1x1-round'
	return '1x1-square'
}

export function generateDotsLayout(
	grid: MosaicGrid,
	shapes: DotsEnabledShapes = DEFAULT_DOTS_SHAPES
): DotsTilePlacement[] {
	const rows = grid.length
	const columns = grid[0]?.length ?? 0
	if(!rows || !columns) return []

	const visited = Array.from({length: rows}, () => Array(columns).fill(false))
	const placements: DotsTilePlacement[] = []

	// Pass 1: 2×2 round tiles
	if(shapes.round2x2) {
		for(let y = 0; y < rows - 1; y++) {
			for(let x = 0; x < columns - 1; x++) {
				if(visited[y][x] || visited[y][x + 1] || visited[y + 1][x] || visited[y + 1][x + 1]) {
					continue
				}
				const c = grid[y][x]
				if(
					grid[y][x + 1].id === c.id &&
					grid[y + 1][x].id === c.id &&
					grid[y + 1][x + 1].id === c.id
				) {
					visited[y][x] = visited[y][x + 1] = visited[y + 1][x] = visited[y + 1][x + 1] = true
					placements.push({x, y, width: 2, height: 2, shape: '2x2-round', color: c})
				}
			}
		}
	}

	// Pass 2: 1×2 rectangle tiles (horizontal, then vertical)
	if(shapes.rectangle1x2) {
		for(let y = 0; y < rows; y++) {
			for(let x = 0; x < columns; x++) {
				if(visited[y][x]) continue
				const colour = grid[y][x]

				if(x + 1 < columns && !visited[y][x + 1] && grid[y][x + 1].id === colour.id) {
					visited[y][x] = visited[y][x + 1] = true
					placements.push({x, y, width: 2, height: 1, shape: '1x2-horizontal', color: colour})
				} else if(y + 1 < rows && !visited[y + 1][x] && grid[y + 1][x].id === colour.id) {
					visited[y][x] = visited[y + 1][x] = true
					placements.push({x, y, width: 1, height: 2, shape: '1x2-vertical', color: colour})
				}
			}
		}
	}

	// Pass 3: 1×1 tiles respecting allowed shapes
	const same = (x: number, y: number, id: number) =>
		y >= 0 && y < rows && x >= 0 && x < columns && grid[y][x].id === id

	const fallback1x1 = primary1x1Shape(shapes)

	for(let y = 0; y < rows; y++) {
		for(let x = 0; x < columns; x++) {
			if(visited[y][x]) continue
			visited[y][x] = true

			const c = grid[y][x]
			const up = same(x, y - 1, c.id)
			const down = same(x, y + 1, c.id)
			const left = same(x - 1, y, c.id)
			const right = same(x + 1, y, c.id)

			let shape: DotsShape = fallback1x1

			if(shapes.quarter1x1) {
				if(!up && !left && down && right) shape = '1x1-quarter-bottom-right'
				else if(!up && !right && down && left) shape = '1x1-quarter-bottom-left'
				else if(!down && !left && up && right) shape = '1x1-quarter-top-right'
				else if(!down && !right && up && left) shape = '1x1-quarter-top-left'
			}

			if(shape === fallback1x1 && !up && !down && !left && !right && shapes.round1x1) {
				shape = '1x1-round'
			}

			placements.push({x, y, width: 1, height: 1, shape, color: c})
		}
	}

	return placements
}

type ShapeFamily = '1x1-round' | '1x1-square' | '1x1-quarter' | '1x2-rectangle' | '2x2-round';

function shapeFamilyOf(shape: DotsShape): ShapeFamily {
	if(shape.startsWith('1x1-quarter-')) return '1x1-quarter'
	if(shape.startsWith('1x2-')) return '1x2-rectangle'
	return shape as ShapeFamily
}

function splitTo1x1(
	tile: DotsTilePlacement,
	targetShape: '1x1-square' | '1x1-round'
): DotsTilePlacement[] {
	const cells: DotsTilePlacement[] = []
	for(let dy = 0; dy < tile.height; dy++) {
		for(let dx = 0; dx < tile.width; dx++) {
			cells.push({x: tile.x + dx, y: tile.y + dy, width: 1, height: 1, shape: targetShape, color: tile.color,})
		}
	}
	return cells
}

function bucketCountsByColor(placements: DotsTilePlacement[]) {
	const byColor = new Map<number, Map<ShapeFamily, number>>()
	for(const tile of placements) {
		let buckets = byColor.get(tile.color.id)
		if(!buckets) {
			buckets = new Map<ShapeFamily, number>()
			byColor.set(tile.color.id, buckets)
		}
		const family = shapeFamilyOf(tile.shape)
		buckets.set(family, (buckets.get(family) ?? 0) + 1)
	}
	return byColor
}

/**
 * Trims sparse DOTS parts in order:
 * 1. Fold rare shapes into the primary enabled 1×1 shape when that colour already uses it
 * 2. Drop remaining rare shape buckets into that colour's dominant shape
 * 3. Drop colours whose total tile count stays below `minCount`
 */
export function optimiseDotsLayout(
	grid: MosaicGrid,
	shapes: DotsEnabledShapes = DEFAULT_DOTS_SHAPES,
	minCount = 1
): DotsTilePlacement[] {
	const threshold = Math.max(1, Math.floor(minCount))
	let placements = generateDotsLayout(grid, shapes)
	if(threshold <= 1 || placements.length === 0) return placements

	placements = consolidateShapes(placements, threshold, shapes)

	const tileTotals = new Map<number, {color: PaletteColor; count: number}>()
	for(const tile of placements) {
		const entry = tileTotals.get(tile.color.id)
		if(entry) {
			entry.count += 1
		} else {
			tileTotals.set(tile.color.id, {color: tile.color, count: 1})
		}
	}

	const ranked = Array.from(tileTotals.values()).sort((a, b) => b.count - a.count)
	if(ranked.length <= 1) return placements

	let kept = ranked.filter((entry) => entry.count >= threshold).map((entry) => entry.color)
	if(kept.length === 0) kept = [ranked[0].color]
	if(kept.length === ranked.length) return placements

	const keptIds = new Set(kept.map((c) => c.id))
	const remap = new Map<number, PaletteColor>()
	for(const {color} of ranked) {
		if(keptIds.has(color.id)) continue
		const {r, g, b} = hexToRgb(color.hex)
		remap.set(color.id, findClosestColor(r, g, b, kept))
	}

	const prunedGrid = grid.map((row) => row.map((cell) => remap.get(cell.id) ?? cell))
	return consolidateShapes(generateDotsLayout(prunedGrid, shapes), threshold, shapes)
}

function consolidateShapes(
	initial: DotsTilePlacement[],
	threshold: number,
	shapes: DotsEnabledShapes
): DotsTilePlacement[] {
	const base1x1 = primary1x1Shape(shapes)
	const baseFamily: ShapeFamily = base1x1

	// Stage 1: fold rare shapes into the primary 1×1 shape when that colour already uses it
	const stage1Counts = bucketCountsByColor(initial)
	const next: DotsTilePlacement[] = []

	for(const tile of initial) {
		const buckets = stage1Counts.get(tile.color.id)!
		const family = shapeFamilyOf(tile.shape)
		const count = buckets.get(family) ?? 0
		const hasBase1x1 = (buckets.get(baseFamily) ?? 0) > 0

		if(family !== baseFamily && count < threshold && hasBase1x1) {
			next.push(...splitTo1x1(tile, base1x1))
		} else {
			next.push(tile)
		}
	}

	// Stage 2: drop remaining rare shape buckets into that colour's dominant shape
	const stage2Counts = bucketCountsByColor(next)
	const dominantByColor = new Map<number, ShapeFamily>()

	for(const [colorId, buckets] of stage2Counts.entries()) {
		const sorted = Array.from(buckets.entries()).sort((a, b) => b[1] - a[1])
		dominantByColor.set(colorId, sorted[0][0])
	}

	const finalPlacements: DotsTilePlacement[] = []
	for(const tile of next) {
		const buckets = stage2Counts.get(tile.color.id)!
		const family = shapeFamilyOf(tile.shape)
		const count = buckets.get(family) ?? 0
		const dominant = dominantByColor.get(tile.color.id)!

		if(family === dominant || count >= threshold) {
			finalPlacements.push(tile)
			continue
		}

		if(dominant === '1x1-round' && shapes.round1x1) {
			finalPlacements.push(...splitTo1x1(tile, '1x1-round'))
		} else {
			finalPlacements.push(...splitTo1x1(tile, base1x1))
		}
	}

	return finalPlacements
}

export function summarizeDotsParts(placements: DotsTilePlacement[]): DotsPartRequirement[] {
	const map = new Map<string, DotsPartRequirement>()

	const shapeNames: Record<DotsShape, string> = {
		'1x1-round': t('dots.shape.1x1-round'),
		'1x1-square': t('dots.shape.1x1-square'),
		'1x1-quarter-top-left': t('dots.shape.1x1-quarter'),
		'1x1-quarter-top-right': t('dots.shape.1x1-quarter'),
		'1x1-quarter-bottom-left': t('dots.shape.1x1-quarter'),
		'1x1-quarter-bottom-right': t('dots.shape.1x1-quarter'),
		'1x2-horizontal': t('dots.shape.1x2-rectangle'),
		'1x2-vertical': t('dots.shape.1x2-rectangle'),
		'2x2-round': t('dots.shape.2x2-round'),
	}

	for(const p of placements) {
		const label = shapeNames[p.shape]
		const key = `${p.color.id}::${label}`
		const existing = map.get(key)
		if(existing) {
			existing.count += 1
		} else {
			map.set(key, {key: key, color: p.color, shapeLabel: label, count: 1})
		}
	}

	return Array.from(map.values()).sort((a, b) => b.count - a.count)
}

export function renderDotsCanvas(
	canvas: HTMLCanvasElement,
	grid: MosaicGrid,
	placements: DotsTilePlacement[],
	cellSize = 22
): void {
	const rows = grid.length
	const columns = grid[0]?.length ?? 0
	if(!rows || !columns) return

	canvas.width = columns * cellSize
	canvas.height = rows * cellSize

	const context = canvas.getContext('2d')
	if(!context) return

	context.fillStyle = '#181a1f'
	context.fillRect(0, 0, canvas.width, canvas.height)

	context.fillStyle = '#2a2e36'
	for(let y = 0; y < rows; y++) {
		for(let x = 0; x < columns; x++) {
			context.beginPath()
			context.arc((x + 0.5) * cellSize, (y + 0.5) * cellSize, cellSize * TILE_PROPORTIONS.dotsBasePegRadiusRatio, 0, Math.PI * 2)
			context.fill()
		}
	}

	const padding = cellSize * TILE_PROPORTIONS.dotsPaddingRatio
	for(const tile of placements) {
		const pixelX = tile.x * cellSize
		const pixelY = tile.y * cellSize

		context.fillStyle = tile.color.hex
		context.strokeStyle = 'rgba(0,0,0,0.45)'
		context.lineWidth = 1

		if(tile.shape === '2x2-round') {
			context.beginPath()
			context.arc(pixelX + cellSize, pixelY + cellSize, cellSize - padding, 0, Math.PI * 2)
			context.fill()
			context.stroke()
		} else if(tile.shape === '1x1-round') {
			context.beginPath()
			context.arc(pixelX + cellSize / 2, pixelY + cellSize / 2, cellSize / 2 - padding, 0, Math.PI * 2)
			context.fill()
			context.stroke()
		} else if(tile.shape === '1x1-square') {
			const box = squareTileBox(pixelX, pixelY, cellSize, TILE_PROPORTIONS.dotsPaddingRatio)
			context.beginPath()
			context.roundRect(box.x, box.y, box.size, box.size, box.cornerRadius)
			context.fill()
			context.stroke()
		} else if(tile.shape === '1x2-horizontal' || tile.shape === '1x2-vertical') {
			const box = rectangleTileBox(
				pixelX,
				pixelY,
				cellSize,
				tile.width,
				tile.height,
				TILE_PROPORTIONS.dotsPaddingRatio
			)
			context.beginPath()
			context.roundRect(box.x, box.y, box.width, box.height, box.cornerRadius)
			context.fill()
			context.stroke()
		} else {
			drawQuarterCircle(context, pixelX, pixelY, cellSize, padding, tile.shape)
		}
	}
}

function drawQuarterCircle(
	context: CanvasRenderingContext2D,
	pixelX: number,
	pixelY: number,
	cellSize: number,
	padding: number,
	shape: QuarterCircleShape
): void {
	const geo = quarterCircleGeometry(pixelX, pixelY, cellSize, padding, shape)
	context.beginPath()
	context.moveTo(geo.centreX, geo.centreY)
	context.arc(geo.centreX, geo.centreY, geo.radius, geo.startAngle, geo.endAngle)
	context.closePath()
	context.fill()
	context.stroke()
}