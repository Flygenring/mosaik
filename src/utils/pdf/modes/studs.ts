import type {jsPDF} from 'jspdf'
import type {ColorRequirement, MosaicGrid, StudShape} from '../../../types/mosaic'
import {hexToRgbTuple, renderPaginatedTable, type PortraitSectionContext,} from '../pagination'
import {t} from '../../../composables/useI18n'

export function renderStudsChart(
	doc: jsPDF,
	grid: MosaicGrid,
	startX: number,
	startY: number,
	cellMm: number,
	studShape: StudShape = 'round'
): void {
	const rows = grid.length
	const columns = grid[0].length

	doc.setFillColor(30, 30, 30)
	doc.rect(startX, startY, columns * cellMm, rows * cellMm, 'F')

	for(let y = 0; y < rows; y++) {
		for(let x = 0; x < columns; x++) {
			const [r, g, b] = hexToRgbTuple(grid[y][x].hex)
			const cx = startX + x * cellMm + cellMm / 2
			const cy = startY + y * cellMm + cellMm / 2

			doc.setFillColor(r, g, b)
			if(studShape === 'square') {
				const pad = cellMm * 0.06
				const side = cellMm - pad * 2
				doc.roundedRect(
					startX + x * cellMm + pad,
					startY + y * cellMm + pad,
					side,
					side,
					cellMm * 0.12,
					cellMm * 0.12,
					'F'
				)
			} else {
				doc.circle(cx, cy, cellMm * 0.44, 'F')
			}

			doc.setDrawColor(255, 255, 255)
			doc.setLineWidth(0.12)
			doc.circle(cx, cy, cellMm * 0.28, 'S')
		}
	}
}

export function renderStudsMaterials(
	ctx: PortraitSectionContext,
	summary: ColorRequirement[],
	studShape: StudShape = 'round'
): void {
	const {doc, margin, textFont} = ctx

	renderPaginatedTable(ctx, {
		sectionTitle: t(studShape === 'square' ? 'studs.pdfListSquare' : 'studs.pdfListRound'),
		columns: [
			{label: t('studs.columnColour'), offsetX: 10},
			{label: t('studs.columnQuantity'), offsetX: 145},
		],
		items: summary,
		renderRow: (item, cursorY) => {
			const [r, g, b] = hexToRgbTuple(item.hex)
			doc.setFillColor(r, g, b)
			doc.setDrawColor(60, 60, 60)
			doc.rect(margin + 2, cursorY + 1.5, 4, 4, 'FD')

			doc.setFont(textFont, 'normal')
			doc.setTextColor(17, 24, 39)
			const label = item.code ? `[${item.code}] ${item.name}` : item.name
			doc.text(label, margin + 10, cursorY + 5)
			doc.text(String(item.count), margin + 145, cursorY + 5)
		},
	})
}
