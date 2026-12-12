import {CRAFT_ESTIMATES} from '../data/appConfig'
import type {ColorRequirement, MosaicGrid, StudShape} from '../types/mosaic'
import {squareTileBox, TILE_PROPORTIONS, tintHexToCss} from './geometry'

export function renderNormalMosaic(canvas: HTMLCanvasElement, grid: MosaicGrid, cellSize = 20): void {
	const rows = grid.length
	const columns = grid[0]?.length ?? 0
	if(!rows || !columns) return

	canvas.width = columns * cellSize
	canvas.height = rows * cellSize
	const ctx = canvas.getContext('2d')
	if(!ctx) return

	for(let y = 0; y < rows; y++) {
		for(let x = 0; x < columns; x++) {
			ctx.fillStyle = grid[y][x].hex
			ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize)
			ctx.strokeStyle = 'rgba(0, 0, 0, 0.08)'
			ctx.lineWidth = 1
			ctx.strokeRect(x * cellSize, y * cellSize, cellSize, cellSize)
		}
	}
}

export function renderStudTemplate(canvas: HTMLCanvasElement, grid: MosaicGrid, cellSize = 20, studShape: StudShape = 'round'): void {
	const rows = grid.length
	const columns = grid[0]?.length ?? 0
	if(!rows || !columns) return

	canvas.width = columns * cellSize
	canvas.height = rows * cellSize
	const ctx = canvas.getContext('2d')
	if(!ctx) return

	// Generic dark baseplate background
	ctx.fillStyle = '#1e1e1e'
	ctx.fillRect(0, 0, canvas.width, canvas.height)

	for(let y = 0; y < rows; y++) {
		for(let x = 0; x < columns; x++) {
			const cell = grid[y][x]
			const cx = x * cellSize + cellSize / 2
			const cy = y * cellSize + cellSize / 2

			// Outer 1x1 tile
			ctx.fillStyle = cell.hex
			if(studShape === 'square') {
				const box = squareTileBox(
					x * cellSize,
					y * cellSize,
					cellSize,
					TILE_PROPORTIONS.squarePaddingRatio
				)
				ctx.beginPath()
				ctx.roundRect(box.x, box.y, box.size, box.size, box.cornerRadius)
				ctx.fill()
			} else {
				ctx.beginPath()
				ctx.arc(cx, cy, cellSize * TILE_PROPORTIONS.studOuterRadiusRatio, 0, Math.PI * 2)
				ctx.fill()
			}

			// Inner stud ring
			ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)'
			ctx.lineWidth = 1.5
			ctx.beginPath()
			ctx.arc(cx, cy, cellSize * TILE_PROPORTIONS.studInnerRadiusRatio, 0, Math.PI * 2)
			ctx.stroke()
		}
	}
}

export function renderCrossStitchChart(canvas: HTMLCanvasElement, grid: MosaicGrid, cellSize = 24): void {
	const rows = grid.length
	const columns = grid[0]?.length ?? 0
	if(!rows || !columns) return

	canvas.width = columns * cellSize
	canvas.height = rows * cellSize
	const ctx = canvas.getContext('2d')
	if(!ctx) return

	ctx.fillStyle = '#ffffff'
	ctx.fillRect(0, 0, canvas.width, canvas.height)
	ctx.font = 'bold 13px monospace'
	ctx.textAlign = 'center'
	ctx.textBaseline = 'middle'

	for(let y = 0; y < rows; y++) {
		for(let x = 0; x < columns; x++) {
			const cell = grid[y][x]
			const px = x * cellSize
			const py = y * cellSize

			// Light tint wash
			ctx.fillStyle = tintHexToCss(cell.hex)
			ctx.fillRect(px, py, cellSize, cellSize)

			// High-contrast symbol
			ctx.fillStyle = '#111111'
			ctx.fillText(cell.symbol, px + cellSize / 2, py + cellSize / 2)

			// Stitch grid line
			ctx.strokeStyle = '#cccccc'
			ctx.lineWidth = 0.5
			ctx.strokeRect(px, py, cellSize, cellSize)
		}
	}

	// Bold counting lines
	ctx.strokeStyle = '#000000'
	ctx.lineWidth = 1.5
	for(let x = 0; x <= columns; x += CRAFT_ESTIMATES.majorGridGuideInterval) {
		ctx.beginPath()
		ctx.moveTo(x * cellSize, 0)
		ctx.lineTo(x * cellSize, canvas.height)
		ctx.stroke()
	}
	for(let y = 0; y <= rows; y += CRAFT_ESTIMATES.majorGridGuideInterval) {
		ctx.beginPath()
		ctx.moveTo(0, y * cellSize)
		ctx.lineTo(canvas.width, y * cellSize)
		ctx.stroke()
	}
}

/**
 * Generates a downloadable PNG combining the pattern canvas with a printed Bill of Materials / Legend footer.
 */
export function exportCanvasWithLegend(
	sourceCanvas: HTMLCanvasElement,
	filename: string,
	title: string,
	summary: ColorRequirement[],
	mode: 'mosaic' | 'studs' | 'cross-stitch'
): void {
	const padding = 24
	const lineHeight = 24
	const headerHeight = 40
	const legendHeight = mode === 'mosaic' ? 0 : summary.length * lineHeight + 50

	const exportCanvas = document.createElement('canvas')
	exportCanvas.width = Math.max(sourceCanvas.width + padding * 2, 540)
	exportCanvas.height = sourceCanvas.height + headerHeight + legendHeight + padding * 2

	const ctx = exportCanvas.getContext('2d')
	if(!ctx) return

	// White paper background
	ctx.fillStyle = '#ffffff'
	ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height)

	// Header Title
	ctx.fillStyle = '#111827'
	ctx.font = 'bold 18px system-ui, sans-serif'
	ctx.fillText(title, padding, padding + 18)

	// Pattern image
	ctx.drawImage(sourceCanvas, padding, padding + headerHeight)

	// Optional Bill of Materials Legend
	if(mode !== 'mosaic') {
		let cursorY = padding + headerHeight + sourceCanvas.height + 30
		ctx.font = 'bold 14px system-ui, sans-serif'
		ctx.fillText(
			mode === 'studs' ? '1x1 Round Tile Parts List:' : 'Cross-Stitch Floss Key & Estimates:',
			padding,
			cursorY
		)
		cursorY += 16

		ctx.font = '13px monospace'
		for(const item of summary) {
			cursorY += lineHeight
			ctx.fillStyle = item.hex
			ctx.fillRect(padding, cursorY - 12, 14, 14)
			ctx.strokeStyle = '#333'
			ctx.strokeRect(padding, cursorY - 12, 14, 14)

			ctx.fillStyle = '#111827'
			const label =
				mode === 'studs'
					? `${item.name.padEnd(18)} | Qty: ${item.count} tiles`
					: `[${item.symbol}] ${item.name.padEnd(16)} | ${item.count} stitches | ~${item.meters}m (${item.skeins} skein${item.skeins > 1 ? 's' : ''})`

			ctx.fillText(label, padding + 24, cursorY)
		}
	}

	const link = document.createElement('a')
	link.download = filename
	link.href = exportCanvas.toDataURL('image/png')
	link.click()
}
