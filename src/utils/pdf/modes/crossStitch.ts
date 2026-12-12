import type {jsPDF} from 'jspdf'
import {t} from '../../../composables/useI18n'
import {CRAFT_ESTIMATES} from '../../../data/appConfig'
import type {ColorRequirement, MosaicGrid} from '../../../types/mosaic'
import {tintHexToRgb} from '../../geometry'
import {hexToRgbTuple, renderPaginatedTable, type PortraitSectionContext,} from '../pagination'

export function renderCrossStitchChart(
	document: jsPDF,
	grid: MosaicGrid,
	startX: number,
	startY: number,
	cellMm: number,
	symbolFont: string
): void {
	const rows = grid.length
	const columns = grid[0].length

	document.setFont(symbolFont, 'normal')
	document.setFontSize(Math.max(4, Math.min(11, cellMm * 2.1)))

	for(let y = 0; y < rows; y++) {
		for(let x = 0; x < columns; x++) {
			const cell = grid[y][x]
			const {red, green, blue} = tintHexToRgb(cell.hex)
			const pixelX = startX + x * cellMm
			const pixelY = startY + y * cellMm

			document.setFillColor(red, green, blue)
			document.setDrawColor(190, 190, 190)
			document.setLineWidth(0.1)
			document.rect(pixelX, pixelY, cellMm, cellMm, 'FD')

			document.setTextColor(17, 17, 17)
			document.text(cell.symbol, pixelX + cellMm / 2, pixelY + cellMm * 0.68, {align: 'center'})
		}
	}

	document.setDrawColor(0, 0, 0)
	document.setLineWidth(0.35)
	for(let x = 0; x <= columns; x += CRAFT_ESTIMATES.majorGridGuideInterval) {
		document.line(startX + x * cellMm, startY, startX + x * cellMm, startY + rows * cellMm)
	}
	for(let y = 0; y <= rows; y += CRAFT_ESTIMATES.majorGridGuideInterval) {
		document.line(startX, startY + y * cellMm, startX + columns * cellMm, startY + y * cellMm)
	}
}

export function renderCrossStitchMaterials(
	ctx: PortraitSectionContext,
	summary: ColorRequirement[]
): void {
	const {document, margin, textFont, symbolFont} = ctx

	renderPaginatedTable(ctx, {
		sectionTitle: t('stitch.pdfListTitle'),
		columns: [
			{label: t('stitch.columnSymbol'), offsetX: 2},
			{label: t('stitch.columnName'), offsetX: 18},
			{label: t('stitch.columnStitches'), offsetX: 105},
			{label: t('stitch.columnThread'), offsetX: 130},
			{label: t('stitch.columnSkeins'), offsetX: 158},
		],
		items: summary,
		renderRow: (item, cursorY) => {
			const [r, g, b] = hexToRgbTuple(item.hex)

			document.setFont(symbolFont, 'normal')
			document.setTextColor(17, 24, 39)
			document.text(item.symbol, margin + 4.5, cursorY + 5, {align: 'center'})

			document.setFillColor(r, g, b)
			document.setDrawColor(60, 60, 60)
			document.rect(margin + 11, cursorY + 1.5, 4, 4, 'FD')

			document.setFont(textFont, 'normal')
			const label = item.code ? `[${item.code}] ${item.name}` : item.name
			document.text(label, margin + 18, cursorY + 5)
			document.text(String(item.count), margin + 105, cursorY + 5)
			document.text(`${item.meters} m`, margin + 130, cursorY + 5)
			document.text(String(item.skeins), margin + 158, cursorY + 5)
		},
	})
}
