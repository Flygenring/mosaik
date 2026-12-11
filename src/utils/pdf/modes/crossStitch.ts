import type {jsPDF} from 'jspdf'
import type {ColorRequirement, MosaicGrid} from '../../../types/mosaic'
import {hexToRgbTuple, renderPaginatedTable, type PortraitSectionContext,} from '../pagination'

export function renderCrossStitchChart(
	doc: jsPDF,
	grid: MosaicGrid,
	startX: number,
	startY: number,
	cellMm: number,
	symbolFont: string
): void {
	const rows = grid.length
	const cols = grid[0].length

	doc.setFont(symbolFont, 'normal')
	doc.setFontSize(Math.max(4, Math.min(11, cellMm * 2.1)))

	for(let y = 0; y < rows; y++) {
		for(let x = 0; x < cols; x++) {
			const cell = grid[y][x]
			const [r, g, b] = hexToRgbTuple(cell.hex)
			const px = startX + x * cellMm
			const py = startY + y * cellMm

			doc.setFillColor(
				Math.round(r * 0.25 + 255 * 0.75),
				Math.round(g * 0.25 + 255 * 0.75),
				Math.round(b * 0.25 + 255 * 0.75)
			)
			doc.setDrawColor(190, 190, 190)
			doc.setLineWidth(0.1)
			doc.rect(px, py, cellMm, cellMm, 'FD')

			doc.setTextColor(17, 17, 17)
			doc.text(cell.symbol, px + cellMm / 2, py + cellMm * 0.68, {align: 'center'})
		}
	}

	doc.setDrawColor(0, 0, 0)
	doc.setLineWidth(0.35)
	for(let x = 0; x <= cols; x += 10) {
		doc.line(startX + x * cellMm, startY, startX + x * cellMm, startY + rows * cellMm)
	}
	for(let y = 0; y <= rows; y += 10) {
		doc.line(startX, startY + y * cellMm, startX + cols * cellMm, startY + y * cellMm)
	}
}

export function renderCrossStitchMaterials(
	ctx: PortraitSectionContext,
	summary: ColorRequirement[]
): void {
	const {doc, margin, textFont, symbolFont} = ctx

	renderPaginatedTable(ctx, {
		sectionTitle: 'Cross-Stitch Floss Key & Thread Estimates',
		columns: [
			{label: 'Sym', offsetX: 2},
			{label: 'Colour code & name', offsetX: 18},
			{label: 'Stitches', offsetX: 105},
			{label: 'Est. thread', offsetX: 130},
			{label: 'Skeins (8m)', offsetX: 158},
		],
		items: summary,
		renderRow: (item, cursorY) => {
			const [r, g, b] = hexToRgbTuple(item.hex)

			doc.setFont(symbolFont, 'normal')
			doc.setTextColor(17, 24, 39)
			doc.text(item.symbol, margin + 4.5, cursorY + 5, {align: 'center'})

			doc.setFillColor(r, g, b)
			doc.setDrawColor(60, 60, 60)
			doc.rect(margin + 11, cursorY + 1.5, 4, 4, 'FD')

			doc.setFont(textFont, 'normal')
			const label = item.code ? `[${item.code}] ${item.name}` : item.name
			doc.text(label, margin + 18, cursorY + 5)
			doc.text(String(item.count), margin + 105, cursorY + 5)
			doc.text(`${item.meters} m`, margin + 130, cursorY + 5)
			doc.text(String(item.skeins), margin + 158, cursorY + 5)
		},
	})
}
