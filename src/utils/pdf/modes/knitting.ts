import type {jsPDF} from 'jspdf'
import {t} from '../../../composables/useI18n'
import {CRAFT_ESTIMATES, PDF_LAYOUT} from '../../../data/appConfig'
import type {KnittingConstruction, KnittingRowInstruction, MosaicGrid, YarnRequirement,} from '../../../types/mosaic'
import {tintHexToRgb} from '../../geometry'
import {A4_PORTRAIT_HEIGHT, A4_PORTRAIT_WIDTH, computeItemsPerPage, hexToRgbTuple, renderPaginatedTable, type PortraitSectionContext,} from '../pagination'

export interface KnittingPdfPayload {
	stitchesPer10Cm: number;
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
	document: jsPDF,
	grid: MosaicGrid,
	startX: number,
	startY: number,
	cellWidthMm: number,
	knitting: KnittingPdfPayload,
	textFont: string
): void {
	const rows = grid.length
	const columns = grid[0].length
	const cellHeightMm = cellWidthMm * (knitting.stitchesPer10Cm / knitting.rowsPer10Cm)

	document.setFont(textFont, 'normal')
	document.setFontSize(Math.max(4, Math.min(9.5, cellHeightMm * 1.9)))

	for(let y = 0; y < rows; y++) {
		for(let x = 0; x < columns; x++) {
			const cell = grid[y][x]
			const {red, green, blue} = tintHexToRgb(cell.hex)
			const pixelX = startX + x * cellWidthMm
			const pixelY = startY + y * cellHeightMm

			document.setFillColor(red, green, blue)
			document.setDrawColor(190, 190, 190)
			document.setLineWidth(0.1)
			document.rect(pixelX, pixelY, cellWidthMm, cellHeightMm, 'FD')

			document.setTextColor(17, 17, 17)
			document.text(
				knitting.codes[cell.id] ?? '?',
				pixelX + cellWidthMm / 2,
				pixelY + cellHeightMm * 0.66,
				{align: 'center'}
			)
		}
	}

	const gridWidthMm = columns * cellWidthMm
	const gridHeightMm = rows * cellHeightMm

	document.setDrawColor(17, 24, 39)
	document.setLineWidth(0.35)
	for(let knitColumn = CRAFT_ESTIMATES.majorGridGuideInterval; knitColumn < columns; knitColumn += CRAFT_ESTIMATES.majorGridGuideInterval) {
		const lineX = startX + (columns - knitColumn) * cellWidthMm
		document.line(lineX, startY, lineX, startY + gridHeightMm)
	}
	for(let knitRow = CRAFT_ESTIMATES.majorGridGuideInterval; knitRow < rows; knitRow += CRAFT_ESTIMATES.majorGridGuideInterval) {
		const lineY = startY + (rows - knitRow) * cellHeightMm
		document.line(startX, lineY, startX + gridWidthMm, lineY)
	}

	document.setFont(textFont, 'normal')
	document.setFontSize(7.5)
	document.setTextColor(75, 85, 99)

	for(let y = 0; y < rows; y++) {
		const knitRow = rows - y
		const isRs = knitting.construction === 'round' || knitRow % 2 === 1
		const rowMidY = startY + y * cellHeightMm + cellHeightMm * 0.66

		if(isRs) {
			document.text('←', startX + gridWidthMm + 5.8, rowMidY)
		} else {
			document.text('→', startX - 4.2, rowMidY)
		}

		if(knitRow === 1 || knitRow % 10 === 0 || knitRow === rows) {
			document.text(String(knitRow), startX + gridWidthMm + 1.8, rowMidY)
		}
	}

	for(let x = 0; x < columns; x++) {
		const knitCol = columns - x
		if(knitCol === 1 || knitCol % 10 === 0 || knitCol === columns) {
			document.text(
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

	const {document, title, margin, textFont, addPortraitPage} = ctx
	const listWidth = A4_PORTRAIT_WIDTH - margin * 2
	const lineHeightMm = PDF_LAYOUT.instructionLineHeightMm
	const headingHeightMm = PDF_LAYOUT.sectionHeadingHeightMm

	document.setFont(textFont, 'normal')
	document.setFontSize(9)

	const blocks = rows.map((row) => {
		const floatNote = row.maxFloat > CRAFT_ESTIMATES.knittingMaxSafeFloatStitches ? t('knitting.rowFloat', {maximum: row.maxFloat}) : ''
		const text = t('knitting.rowLine', {row: row.rowNumber, side: row.side, summary: row.summary}) + floatNote
		return document.splitTextToSize(text, listWidth) as string[]
	})

	const totalLines = blocks.reduce((sum, lines) => sum + lines.length, 0)
	const startY = addPortraitPage(t('knitting.pdfRowsTitle', {title}))
	const firstPageLines = Math.max(
		1,
		Math.floor((A4_PORTRAIT_HEIGHT - margin - (startY + headingHeightMm)) / lineHeightMm)
	)
	const targetLinesPerPage = computeItemsPerPage(totalLines, firstPageLines)

	document.setFontSize(12)
	document.setTextColor(17, 24, 39)
	document.text(t('knitting.rowsHeading'), margin, startY + 4)

	let cursorY = startY + headingHeightMm
	let linesOnPage = 0

	document.setFontSize(9)
	document.setTextColor(31, 41, 55)

	for(const lines of blocks) {
		if(linesOnPage > 0 && linesOnPage + lines.length > targetLinesPerPage) {
			cursorY = addPortraitPage(t('knitting.pdfRowsTitle', {title}))
			linesOnPage = 0
			document.setFont(textFont, 'normal')
			document.setFontSize(9)
			document.setTextColor(31, 41, 55)
		}

		for(const line of lines) {
			document.text(line, margin, cursorY + 3.5)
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
	const {document, margin, textFont} = ctx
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

			document.setFont(textFont, 'normal')
			document.setTextColor(17, 24, 39)
			document.text(item.code, margin + 2, cursorY + 5)

			document.setFillColor(r, g, b)
			document.setDrawColor(60, 60, 60)
			document.rect(margin + 15, cursorY + 1.5, 4, 4, 'FD')

			const baseLabel = item.colour.code
				? `[${item.colour.code}] ${item.colour.name}`
				: item.colour.name
			const label = dupIds.has(item.colour.id)
				? `${baseLabel} ${t('knitting.duplicateStitchPdf')}`
				: baseLabel
			document.text(label, margin + 22, cursorY + 5)
			document.text(String(item.stitches), margin + 112, cursorY + 5)
			document.text(`${item.metres.toFixed(1)} m`, margin + 136, cursorY + 5)
			document.text(String(item.balls), margin + 162, cursorY + 5)
		},
	})
}
