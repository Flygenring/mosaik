import type {jsPDF} from 'jspdf'
import type {DotsPartRequirement, DotsTilePlacement, MosaicGrid} from '../../../types/mosaic'
import {hexToRgbTuple, renderPaginatedTable, type PortraitSectionContext,} from '../pagination'
import {t} from '../../../composables/useI18n'

export function renderDotsChart(
	doc: jsPDF,
	grid: MosaicGrid,
	placements: DotsTilePlacement[],
	startX: number,
	startY: number,
	cellMm: number
): void {
	const rows = grid.length
	const columns = grid[0].length

	doc.setFillColor(24, 26, 31)
	doc.rect(startX, startY, columns * cellMm, rows * cellMm, 'F')

	doc.setFillColor(42, 46, 54)
	for(let y = 0; y < rows; y++) {
		for(let x = 0; x < columns; x++) {
			doc.circle(startX + (x + 0.5) * cellMm, startY + (y + 0.5) * cellMm, cellMm * 0.22, 'F')
		}
	}

	const pad = cellMm * 0.05
	doc.setDrawColor(20, 20, 20)
	doc.setLineWidth(0.15)

	for(const tile of placements) {
		const [r, g, b] = hexToRgbTuple(tile.color.hex)
		doc.setFillColor(r, g, b)

		const px = startX + tile.x * cellMm
		const py = startY + tile.y * cellMm

		if(tile.shape === '2x2-round') {
			doc.circle(px + cellMm, py + cellMm, cellMm - pad, 'FD')
		} else if(tile.shape === '1x1-round') {
			doc.circle(px + cellMm / 2, py + cellMm / 2, cellMm / 2 - pad, 'FD')
		} else if(tile.shape === '1x1-square') {
			doc.roundedRect(
				px + pad,
				py + pad,
				cellMm - pad * 2,
				cellMm - pad * 2,
				cellMm * 0.12,
				cellMm * 0.12,
				'FD'
			)
		} else {
			drawQuarterCircle(doc, px, py, cellMm, pad, tile.shape)
		}
	}
}

function drawQuarterCircle(
	doc: jsPDF,
	px: number,
	py: number,
	cellMm: number,
	pad: number,
	shape: DotsTilePlacement['shape']
): void {
	const r = cellMm - pad * 2
	const k = 0.5522847498 * r

	if(shape === '1x1-quarter-bottom-right') {
		const lines = [
			[0, -r],
			[-k, 0, -r, r - k, -r, r],
		]
		doc.lines(lines, px + cellMm - pad, py + cellMm - pad, [1, 1], 'FD', true)
	} else if(shape === '1x1-quarter-bottom-left') {
		const lines = [
			[r, 0],
			[0, -k, -(r - k), -r, -r, -r],
		]
		doc.lines(lines, px + pad, py + cellMm - pad, [1, 1], 'FD', true)
	} else if(shape === '1x1-quarter-top-right') {
		const lines = [
			[-r, 0],
			[0, k, r - k, r, r, r],
		]
		doc.lines(lines, px + cellMm - pad, py + pad, [1, 1], 'FD', true)
	} else if(shape === '1x1-quarter-top-left') {
		const lines = [
			[0, r],
			[k, 0, r, -(r - k), r, -r],
		]
		doc.lines(lines, px + pad, py + pad, [1, 1], 'FD', true)
	}
}

export function renderDotsMaterials(
	ctx: PortraitSectionContext,
	dotsParts: DotsPartRequirement[]
): void {
	const {doc, margin, textFont} = ctx

	renderPaginatedTable(ctx, {
		sectionTitle: t('dots.pdfListTitle'),
		columns: [
			{label: t('dots.columnColour'), offsetX: 10},
			{label: t('dots.columnShape'), offsetX: 95},
			{label: t('dots.columnQuantity'), offsetX: 155},
		],
		items: dotsParts,
		renderRow: (item, cursorY) => {
			const [r, g, b] = hexToRgbTuple(item.color.hex)
			doc.setFillColor(r, g, b)
			doc.setDrawColor(60, 60, 60)
			doc.rect(margin + 2, cursorY + 1.5, 4, 4, 'FD')

			doc.setFont(textFont, 'normal')
			doc.setTextColor(17, 24, 39)
			const label = item.color.code ? `[${item.color.code}] ${item.color.name}` : item.color.name
			doc.text(label, margin + 10, cursorY + 5)
			doc.text(item.shapeLabel, margin + 95, cursorY + 5)
			doc.text(String(item.count), margin + 155, cursorY + 5)
		},
	})
}
