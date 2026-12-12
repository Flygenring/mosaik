import type {jsPDF} from 'jspdf'
import type {KnittingConstruction, KnittingRowInstruction, MosaicGrid, YarnRequirement,} from '../../../types/mosaic'
import {A4_PORTRAIT_H, A4_PORTRAIT_W, computeItemsPerPage, hexToRgbTuple, renderPaginatedTable, type PortraitSectionContext,} from '../pagination'
import {t} from '../../../composables/useI18n'

export interface KnittingPdfPayload {
	stsPer10Cm: number;
	rowsPer10Cm: number;
	construction: KnittingConstruction;
	codes: Record<number, string>;
	yarn: YarnRequirement[];
	rows: KnittingRowInstruction[];
	duplicateStitchIds?: number[];
}

export const KNITTING_CHART_MARGINS = {
	leftMm: 6,
	rightMm: 8,
	bottomMm: 6,
}

export function renderKnittingChart(
	doc: jsPDF,
	grid: MosaicGrid,
	startX: number,
	startY: number,
	cellWidthMm: number,
	knitting: KnittingPdfPayload,
	textFont: string
): void {
	const rows = grid.length
	const columns = grid[0].length
	const cellHeightMm = cellWidthMm * (knitting.stsPer10Cm / knitting.rowsPer10Cm)

	doc.setFont(textFont, 'normal')
	doc.setFontSize(Math.max(4, Math.min(9.5, cellHeightMm * 1.9)))

	for(let y = 0; y < rows; y++) {
		for(let x = 0; x < columns; x++) {
			const cell = grid[y][x]
			const [r, g, b] = hexToRgbTuple(cell.hex)
			const px = startX + x * cellWidthMm
			const py = startY + y * cellHeightMm

			doc.setFillColor(
				Math.round(r * 0.25 + 255 * 0.75),
				Math.round(g * 0.25 + 255 * 0.75),
				Math.round(b * 0.25 + 255 * 0.75)
			)
			doc.setDrawColor(190, 190, 190)
			doc.setLineWidth(0.1)
			doc.rect(px, py, cellWidthMm, cellHeightMm, 'FD')

			doc.setTextColor(17, 17, 17)
			doc.text(
				knitting.codes[cell.id] ?? '?',
				px + cellWidthMm / 2,
				py + cellHeightMm * 0.66,
				{align: 'center'}
			)
		}
	}

	const gridWidthMm = columns * cellWidthMm
	const gridHeightMm = rows * cellHeightMm

	doc.setDrawColor(17, 24, 39)
	doc.setLineWidth(0.35)
	for(let knitCol = 10; knitCol < columns; knitCol += 10) {
		const lineX = startX + (columns - knitCol) * cellWidthMm
		doc.line(lineX, startY, lineX, startY + gridHeightMm)
	}
	for(let knitRow = 10; knitRow < rows; knitRow += 10) {
		const lineY = startY + (rows - knitRow) * cellHeightMm
		doc.line(startX, lineY, startX + gridWidthMm, lineY)
	}

	doc.setFont(textFont, 'normal')
	doc.setFontSize(7.5)
	doc.setTextColor(75, 85, 99)

	for(let y = 0; y < rows; y++) {
		const knitRow = rows - y
		const isRs = knitting.construction === 'round' || knitRow % 2 === 1
		const rowMidY = startY + y * cellHeightMm + cellHeightMm * 0.66

		if(isRs) {
			doc.text('←', startX + gridWidthMm + 5.8, rowMidY)
		} else {
			doc.text('→', startX - 4.2, rowMidY)
		}

		if(knitRow === 1 || knitRow % 10 === 0 || knitRow === rows) {
			doc.text(String(knitRow), startX + gridWidthMm + 1.8, rowMidY)
		}
	}

	for(let x = 0; x < columns; x++) {
		const knitCol = columns - x
		if(knitCol === 1 || knitCol % 10 === 0 || knitCol === columns) {
			doc.text(
				String(knitCol),
				startX + x * cellWidthMm + cellWidthMm / 2,
				startY + gridHeightMm + 4,
				{align: 'center'}
			)
		}
	}
}

export function renderKnittingSupportingPages(
	ctx: PortraitSectionContext,
	knitting: KnittingPdfPayload
): void {
	renderKnittingInstructionsPages(ctx, knitting.rows)
	renderKnittingYarnTable(ctx, knitting.yarn, knitting.duplicateStitchIds)
}

function renderKnittingInstructionsPages(
	ctx: PortraitSectionContext,
	rows: KnittingRowInstruction[]
): void {
	if(rows.length === 0) return

	const {doc, title, margin, textFont, addPortraitPage} = ctx
	const listWidth = A4_PORTRAIT_W - margin * 2
	const lineHeightMm = 5
	const headingHeightMm = 8

	doc.setFont(textFont, 'normal')
	doc.setFontSize(9)

	const blocks = rows.map((row) => {
		const floatNote = row.maxFloat > 5 ? t('knitting.rowFloat', {maximum: row.maxFloat}) : ''
		const text = t('knitting.rowLine', {row: row.rowNumber, side: row.side, summary: row.summary}) + floatNote
		return doc.splitTextToSize(text, listWidth) as string[]
	})

	const totalLines = blocks.reduce((sum, lines) => sum + lines.length, 0)
	const startY = addPortraitPage(t('knitting.pdfRowsTitle', {title}))
	const firstPageLines = Math.max(
		1,
		Math.floor((A4_PORTRAIT_H - margin - (startY + headingHeightMm)) / lineHeightMm)
	)
	const targetLinesPerPage = computeItemsPerPage(totalLines, firstPageLines)

	doc.setFontSize(12)
	doc.setTextColor(17, 24, 39)
	doc.text(t('knitting.rowsHeading'), margin, startY + 4)

	let cursorY = startY + headingHeightMm
	let linesOnPage = 0

	doc.setFontSize(9)
	doc.setTextColor(31, 41, 55)

	for(const lines of blocks) {
		if(linesOnPage > 0 && linesOnPage + lines.length > targetLinesPerPage) {
			cursorY = addPortraitPage(t('knitting.pdfRowsTitle', {title}))
			linesOnPage = 0
			doc.setFont(textFont, 'normal')
			doc.setFontSize(9)
			doc.setTextColor(31, 41, 55)
		}

		for(const line of lines) {
			doc.text(line, margin, cursorY + 3.5)
			cursorY += lineHeightMm
			linesOnPage += 1
		}
	}
}

function renderKnittingYarnTable(
	ctx: PortraitSectionContext,
	yarnRows: YarnRequirement[],
	duplicateStitchIds: number[] = []
): void {
	const {doc, margin, textFont} = ctx
	const dupIds = new Set(duplicateStitchIds)

	renderPaginatedTable(ctx, {
		sectionTitle: t('knitting.yarnHeading'),
		columns: [
			{label: t('knitting.columnCode'), offsetX: 2},
			{label: t('knitting.columnShade'), offsetX: 22},
			{label: t('knitting.columnStitches'), offsetX: 112},
			{label: t('knitting.columnYarn'), offsetX: 136},
			{label: t('knitting.columnBalls'), offsetX: 162},
		],
		items: yarnRows,
		renderRow: (item, cursorY) => {
			const [r, g, b] = hexToRgbTuple(item.colour.hex)

			doc.setFont(textFont, 'normal')
			doc.setTextColor(17, 24, 39)
			doc.text(item.code, margin + 2, cursorY + 5)

			doc.setFillColor(r, g, b)
			doc.setDrawColor(60, 60, 60)
			doc.rect(margin + 15, cursorY + 1.5, 4, 4, 'FD')

			const baseLabel = item.colour.code
				? `[${item.colour.code}] ${item.colour.name}`
				: item.colour.name
			const label = dupIds.has(item.colour.id)
				? `${baseLabel} ${t('knitting.duplicateStitchPdf')}`
				: baseLabel
			doc.text(label, margin + 22, cursorY + 5)
			doc.text(String(item.stitches), margin + 112, cursorY + 5)
			doc.text(`${item.metres.toFixed(1)} m`, margin + 136, cursorY + 5)
			doc.text(String(item.balls), margin + 162, cursorY + 5)
		},
	})
}
