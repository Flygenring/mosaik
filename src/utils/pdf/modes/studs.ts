import type {jsPDF} from 'jspdf'
import type {ColorRequirement, MosaicGrid, StudShape} from '../../../types/mosaic'
import {squareTileBox, TILE_PROPORTIONS} from '../../geometry'
import {hexToRgbTuple, renderPaginatedTable, type PortraitSectionContext,} from '../pagination'
import {t} from '../../../composables/useI18n'

export function renderStudsChart(
	document: jsPDF,
	grid: MosaicGrid,
	startX: number,
	startY: number,
	cellMm: number,
	studShape: StudShape = 'round'
): void {
	const rows = grid.length
	const columns = grid[0].length

	document.setFillColor(30, 30, 30)
	document.rect(startX, startY, columns * cellMm, rows * cellMm, 'F')

	for(let y = 0; y < rows; y++) {
		for(let x = 0; x < columns; x++) {
			const [r, g, b] = hexToRgbTuple(grid[y][x].hex)
			const centreX = startX + x * cellMm + cellMm / 2
			const centreY = startY + y * cellMm + cellMm / 2

			document.setFillColor(r, g, b)
			if(studShape === 'square') {
				const box = squareTileBox(startX + x * cellMm, startY + y * cellMm, cellMm, TILE_PROPORTIONS.squarePaddingRatio)
				document.roundedRect(box.x, box.y, box.size, box.size, box.cornerRadius, box.cornerRadius, 'F')
			} else {
				document.circle(centreX, centreY, cellMm * TILE_PROPORTIONS.studOuterRadiusRatio, 'F')
			}

			document.setDrawColor(255, 255, 255)
			document.setLineWidth(0.12)
			document.circle(centreX, centreY, cellMm * TILE_PROPORTIONS.studInnerRadiusRatio, 'S')
		}
	}
}

export function renderStudsMaterials(
	ctx: PortraitSectionContext,
	summary: ColorRequirement[],
	studShape: StudShape = 'round'
): void {
	const {document, margin, textFont} = ctx

	renderPaginatedTable(ctx, {
		sectionTitle: t(studShape === 'square' ? 'studs.pdfListSquare' : 'studs.pdfListRound'),
		columns: [
			{label: t('studs.columnColour'), offsetX: 10},
			{label: t('studs.columnQuantity'), offsetX: 145},
		],
		items: summary,
		renderRow: (item, cursorY) => {
			const [r, g, b] = hexToRgbTuple(item.hex)
			document.setFillColor(r, g, b)
			document.setDrawColor(60, 60, 60)
			document.rect(margin + 2, cursorY + 1.5, 4, 4, 'FD')

			document.setFont(textFont, 'normal')
			document.setTextColor(17, 24, 39)
			const label = item.code ? `[${item.code}] ${item.name}` : item.name
			document.text(label, margin + 10, cursorY + 5)
			document.text(String(item.count), margin + 145, cursorY + 5)
		},
	})
}
