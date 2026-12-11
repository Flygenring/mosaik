import type {jsPDF} from 'jspdf'
import type {MosaicGrid} from '../../../types/mosaic'
import {hexToRgbTuple} from '../pagination'

export function renderMosaicChart(
	doc: jsPDF,
	grid: MosaicGrid,
	startX: number,
	startY: number,
	cellMm: number
): void {
	doc.setDrawColor(210, 210, 210)
	doc.setLineWidth(0.1)

	for(let y = 0; y < grid.length; y++) {
		for(let x = 0; x < grid[y].length; x++) {
			const [r, g, b] = hexToRgbTuple(grid[y][x].hex)
			doc.setFillColor(r, g, b)
			doc.rect(startX + x * cellMm, startY + y * cellMm, cellMm, cellMm, 'FD')
		}
	}
}
