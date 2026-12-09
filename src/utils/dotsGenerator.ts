import type {DotsPartRequirement, DotsShape, DotsTilePlacement, MosaicGrid, PaletteColor,} from '../types/mosaic'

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
