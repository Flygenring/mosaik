import type {jsPDF} from 'jspdf'
import type {DotsPartRequirement, DotsTilePlacement, MosaicGrid} from '../../../types/mosaic'
import {hexToRgbTuple, renderPaginatedTable, type PortraitSectionContext,} from '../pagination'
import {quarterCircleGeometry, squareTileBox, TILE_PROPORTIONS, type QuarterCircleShape, rectangleTileBox,} from '../../geometry'
import {t} from '../../../composables/useI18n'

export function renderDotsChart(
	document: jsPDF,
	grid: MosaicGrid,
	placements: DotsTilePlacement[],
	startX: number,
	startY: number,
	cellMm: number
): void {
	const rows = grid.length
	const columns = grid[0].length

	document.setFillColor(24, 26, 31)
	document.rect(startX, startY, columns * cellMm, rows * cellMm, 'F')

	document.setFillColor(42, 46, 54)
	for(let y = 0; y < rows; y++) {
		for(let x = 0; x < columns; x++) {
			document.circle(startX + (x + 0.5) * cellMm, startY + (y + 0.5) * cellMm, cellMm * TILE_PROPORTIONS.dotsBasePegRadiusRatio, 'F')
		}
	}

	const padding = cellMm * TILE_PROPORTIONS.dotsPaddingRatio
	document.setDrawColor(20, 20, 20)
	document.setLineWidth(0.15)

	for(const tile of placements) {
		const [r, g, b] = hexToRgbTuple(tile.color.hex)
		document.setFillColor(r, g, b)

		const pixelX = startX + tile.x * cellMm
		const pixelY = startY + tile.y * cellMm

		if(tile.shape === '2x2-round') {
			document.circle(pixelX + cellMm, pixelY + cellMm, cellMm - padding, 'FD')
		} else if(tile.shape === '1x1-round') {
			document.circle(pixelX + cellMm / 2, pixelY + cellMm / 2, cellMm / 2 - padding, 'FD')
		} else if(tile.shape === '1x1-square') {
			const box = squareTileBox(pixelX, pixelY, cellMm, TILE_PROPORTIONS.dotsPaddingRatio)
			document.roundedRect(box.x, box.y, box.size, box.size, box.cornerRadius, box.cornerRadius, 'FD')
		} else if(tile.shape === '1x2-horizontal' || tile.shape === '1x2-vertical') {
			const box = rectangleTileBox(pixelX, pixelY, cellMm, tile.width, tile.height, TILE_PROPORTIONS.dotsPaddingRatio)
			document.roundedRect(box.x, box.y, box.width, box.height, box.cornerRadius, box.cornerRadius, 'FD')
		} else {
			drawQuarterCircle(document, pixelX, pixelY, cellMm, padding, tile.shape)
		}
	}
}

function drawQuarterCircle(
	document: jsPDF,
	pixelX: number,
	pixelY: number,
	cellMm: number,
	padding: number,
	shape: QuarterCircleShape
): void {
	const geometry = quarterCircleGeometry(pixelX, pixelY, cellMm, padding, shape)
	const {radius} = geometry
	const kappa = 0.5522847498 * radius
	const startX = pixelX + geometry.cornerOffsetX
	const startY = pixelY + geometry.cornerOffsetY

	if(shape === '1x1-quarter-bottom-right') {
		const lines = [
			[0, -radius],
			[-kappa, 0, -radius, radius - kappa, -radius, radius],
		]
		document.lines(lines, startX, startY, [1, 1], 'FD', true)
	} else if(shape === '1x1-quarter-bottom-left') {
		const lines = [
			[radius, 0],
			[0, -kappa, -(radius - kappa), -radius, -radius, -radius],
		]
		document.lines(lines, startX, startY, [1, 1], 'FD', true)
	} else if(shape === '1x1-quarter-top-right') {
		const lines = [
			[-radius, 0],
			[0, kappa, radius - kappa, radius, radius, radius],
		]
		document.lines(lines, startX, startY, [1, 1], 'FD', true)
	} else if(shape === '1x1-quarter-top-left') {
		const lines = [
			[0, radius],
			[kappa, 0, radius, -(radius - kappa), radius, -radius],
		]
		document.lines(lines, startX, startY, [1, 1], 'FD', true)
	}
}

export function renderDotsMaterials(
	context: PortraitSectionContext,
	dotsParts: DotsPartRequirement[]
): void {
	const {document, margin, textFont} = context

	renderPaginatedTable(context, {
		sectionTitle: t('dots.pdfListTitle'),
		columns: [
			{label: t('dots.columnColour'), offsetX: 10},
			{label: t('dots.columnShape'), offsetX: 95},
			{label: t('dots.columnQuantity'), offsetX: 155},
		],
		items: dotsParts,
		renderRow: (item, cursorY) => {
			const [r, g, b] = hexToRgbTuple(item.color.hex)
			document.setFillColor(r, g, b)
			document.setDrawColor(60, 60, 60)
			document.rect(margin + 2, cursorY + 1.5, 4, 4, 'FD')

			document.setFont(textFont, 'normal')
			document.setTextColor(17, 24, 39)
			const label = item.color.code ? `[${item.color.code}] ${item.color.name}` : item.color.name
			document.text(label, margin + 10, cursorY + 5)
			document.text(item.shapeLabel, margin + 95, cursorY + 5)
			document.text(String(item.count), margin + 155, cursorY + 5)
		},
	})
}
