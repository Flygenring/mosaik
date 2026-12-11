import {jsPDF} from 'jspdf'
import {computeItemsPerPage} from './pdfPagination'

import type {ColorRequirement, DotsPartRequirement, DotsTilePlacement, KnittingRowInstruction, MosaicGrid, OutputMode, YarnRequirement,} from '../types/mosaic'

export type IsoPaperFormat = 'a4' | 'a3' | 'a2' | 'a1' | 'a0';

interface IsoSpec {
	format: IsoPaperFormat;
	label: string;
	shortMm: number;
	longMm: number;
}

interface PageHeaderMeta {
	title: string;
	createdDate: string;
	isLandscape: boolean;
}

const ISO_SERIES: IsoSpec[] = [
	{format: 'a4', label: 'ISO A4', shortMm: 210, longMm: 297},
	{format: 'a3', label: 'ISO A3', shortMm: 297, longMm: 420},
	{format: 'a2', label: 'ISO A2', shortMm: 420, longMm: 594},
	{format: 'a1', label: 'ISO A1', shortMm: 594, longMm: 841},
	{format: 'a0', label: 'ISO A0', shortMm: 841, longMm: 1189},
]

export interface VectorPdfOptions {
	mode: OutputMode;
	title: string;
	subtitle?: string;
	grid: MosaicGrid;
	summary: ColorRequirement[];
	dotsPlacements?: DotsTilePlacement[];
	dotsParts?: DotsPartRequirement[];
	knitting?: {
		stsPer10Cm: number;
		rowsPer10Cm: number;
		construction: 'flat' | 'round';
		codes: Record<number, string>;
		yarn: YarnRequirement[];
		rows: KnittingRowInstruction[];
		duplicateStitchIds?: number[];
	};
}

// Cache loaded base64 fonts in memory so subsequent PDF exports are instantaneous
let cachedNotoSansBase64: string | null = null
let cachedNotoSymbolsBase64: string | null = null

function publicAssetUrl(relativePath: string): string {
	const cleanPath = relativePath.replace(/^\/+/, '')
	return new URL(cleanPath, document.baseURI).href
}

async function fetchFontAsBase64(url: string): Promise<string> {
	const response = await fetch(url)
	if(!response.ok) {
		throw new Error(`Failed to load font at ${url}: ${response.statusText}`)
	}
	const buffer = await response.arrayBuffer()
	const bytes = new Uint8Array(buffer)
	let binary = ''
	const chunkSize = 0x8000
	for(let i = 0; i < bytes.length; i += chunkSize) {
		binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize))
	}
	return btoa(binary)
}

async function registerUtf8Fonts(doc: jsPDF): Promise<boolean> {
	try {
		if(!cachedNotoSansBase64) {
			cachedNotoSansBase64 = await fetchFontAsBase64(publicAssetUrl('fonts/NotoSans-Regular.ttf'))
		}
		if(!cachedNotoSymbolsBase64) {
			cachedNotoSymbolsBase64 = await fetchFontAsBase64(publicAssetUrl('fonts/NotoSansSymbols2-Regular.ttf'))
		}

		doc.addFileToVFS('NotoSans-Regular.ttf', cachedNotoSansBase64)
		doc.addFont('NotoSans-Regular.ttf', 'NotoSans', 'normal')

		doc.addFileToVFS('NotoSansSymbols2-Regular.ttf', cachedNotoSymbolsBase64)
		doc.addFont('NotoSansSymbols2-Regular.ttf', 'NotoSansSymbols2', 'normal')

		doc.setFont('NotoSans', 'normal')
		return true
	} catch(err) {
		console.warn('UTF-8 fonts could not be loaded; falling back to Helvetica.', err)
		doc.setFont('helvetica', 'normal')
		return false
	}
}

function hexToRgbTuple(hex: string): [number, number, number] {
	const clean = hex.replace('#', '')
	const num = parseInt(clean, 16)
	return [(num >> 16) & 255, (num >> 8) & 255, num & 255]
}

function formatCreationDate(date = new Date()): string {
	return new Intl.DateTimeFormat('en-DK', {
		year: 'numeric',
		month: 'short',
		day: '2-digit',
	}).format(date)
}

/**
 * Picks the smallest ISO format (A4 -> A0) where each grid cell meets the minimum readable size.
 */
function pickBestIsoFormat(
	cols: number,
	rows: number,
	isLandscape: boolean,
	mode: OutputMode,
	margin: number,
	headerBandMm: number
): IsoSpec {
	const minCellMmByMode: Record<OutputMode, number> = {
		'cross-stitch': 4.2, // Needs room for readable stitch symbols
		knitting: 4.2,
		dots: 3.5,           // Needs room for quarter-circle curves
		studs: 3.2,          // Needs room for stud rings
		mosaic: 2.5,         // Solid squares remain readable smaller
	}

	const minCellMm = minCellMmByMode[mode]

	for(const spec of ISO_SERIES) {
		const pageW = isLandscape ? spec.longMm : spec.shortMm
		const pageH = isLandscape ? spec.shortMm : spec.longMm
		// Shorter edge holds the header: left edge on landscape, top edge on portrait
		const availW = pageW - margin * 2 - (isLandscape ? headerBandMm : 0)
		const availH = pageH - margin * 2 - (isLandscape ? 0 : headerBandMm) - 8

		if(cols * minCellMm <= availW && rows * minCellMm <= availH) {
			return spec
		}
	}

	return ISO_SERIES[ISO_SERIES.length - 1] // Fallback to ISO A0 for huge grids
}

function drawShortEdgeHeader(
	doc: jsPDF,
	pageNumber: number,
	totalPages: number,
	meta: PageHeaderMeta,
	margin: number,
	textFont: string
): void {
	const pageW = doc.internal.pageSize.getWidth()
	const pageH = doc.internal.pageSize.getHeight()
	const rightText = `${meta.createdDate} • Page ${pageNumber} of ${totalPages}`

	doc.setFont(textFont, 'normal')

	if(!meta.isLandscape) {
		// Portrait: shorter edge is the top edge
		const baselineY = margin + 4.5
		doc.setFontSize(10.5)
		doc.setTextColor(17, 24, 39)
		doc.text(meta.title, margin, baselineY)

		doc.setFontSize(8.5)
		doc.setTextColor(75, 85, 99)
		doc.text(rightText, pageW - margin, baselineY, {align: 'right'})

		doc.setDrawColor(209, 213, 219)
		doc.setLineWidth(0.25)
		doc.line(margin, margin + 7, pageW - margin, margin + 7)
		return
	}

	// Landscape: shorter edge is the left edge, reading bottom-to-top
	const baselineX = margin + 4.5
	doc.setFontSize(10.5)
	doc.setTextColor(17, 24, 39)
	doc.text(meta.title, baselineX, pageH - margin, {angle: 90})

	doc.setFontSize(8.5)
	doc.setTextColor(75, 85, 99)
	doc.text(rightText, baselineX, margin, {angle: 90, align: 'right'})

	doc.setDrawColor(209, 213, 219)
	doc.setLineWidth(0.25)
	doc.line(margin + 7, margin, margin + 7, pageH - margin)
}

/**
 * Builds a true vector PDF:
 * - Page 1: ISO A4 -> A0, portrait or landscape to fit the pattern, with full UTF-8 font support (Noto Sans + Noto Sans Symbols 2)
 * - Page 2+: Always ISO A4 portrait for parts / floss lists
 * - Header: Always along each page's shorter edge
 */
export async function exportVectorPdf(options: VectorPdfOptions): Promise<void> {
	const {mode, title, subtitle, grid, summary, dotsPlacements = [], dotsParts = [], knitting} = options

	const rows = grid.length
	const cols = grid[0]?.length ?? 0
	if(!rows || !cols) return

	const margin = 15
	const headerBandMm = 12
	const createdDate = formatCreationDate()
	// Choose orientation based on grid aspect ratio
	const patternIsLandscape = cols > rows * 1.15
	const chosenIso = pickBestIsoFormat(cols, rows, patternIsLandscape, mode, margin, headerBandMm)

	const doc = new jsPDF({
		orientation: patternIsLandscape ? 'landscape' : 'portrait',
		unit: 'mm',
		format: chosenIso.format,
	})

	const pageHeaders: PageHeaderMeta[] = [
		{
			title,
			createdDate,
			isLandscape: patternIsLandscape,
		},
	]

	const hasUtf8Fonts = await registerUtf8Fonts(doc)
	const textFont = hasUtf8Fonts ? 'NotoSans' : 'helvetica'
	const symbolFont = hasUtf8Fonts ? 'NotoSansSymbols2' : 'courier'

	const pageWidth = doc.internal.pageSize.getWidth()
	const pageHeight = doc.internal.pageSize.getHeight()

	const contentLeft = margin + (patternIsLandscape ? headerBandMm : 0)
	const contentTop = margin + (patternIsLandscape ? 0 : headerBandMm)
	const contentWidth = pageWidth - contentLeft - margin

	// --- 1. Pattern Metadata Line ---
	const patternMeta = [
		subtitle,
		`Paper: ${chosenIso.label} (${patternIsLandscape ? 'Landscape' : 'Portrait'})`,
	]
		.filter(Boolean)
		.join('  •  ')

	doc.setFont(textFont, 'normal')
	doc.setFontSize(9.5)
	doc.setTextColor(75, 85, 99)
	doc.text(patternMeta, contentLeft, contentTop + 3.5)

	const rulerLeftMm = mode === 'knitting' ? 6 : 0
	const rulerRightMm = mode === 'knitting' ? 8 : 0
	const rulerBottomMm = mode === 'knitting' ? 6 : 0
	const gridTop = contentTop + 8
	const maxGridHeight = pageHeight - gridTop - margin - rulerBottomMm
	const cellMm = Math.min((contentWidth - rulerLeftMm - rulerRightMm) / cols, maxGridHeight / rows, 8)
	const gridWidthMm = cols * cellMm
	const startX = contentLeft + rulerLeftMm + (contentWidth - rulerLeftMm - rulerRightMm - gridWidthMm) / 2

	// --- 2. Render Native Vector Pattern ---
	if(mode === 'mosaic') {
		drawVectorMosaic(doc, grid, startX, gridTop, cellMm)
	} else if(mode === 'studs') {
		drawVectorStuds(doc, grid, startX, gridTop, cellMm)
	} else if(mode === 'dots') {
		drawVectorDots(doc, grid, dotsPlacements, startX, gridTop, cellMm)
	} else if(mode === 'cross-stitch') {
		drawVectorCrossStitch(doc, grid, startX, gridTop, cellMm, symbolFont)
	} else if(mode === 'knitting' && options.knitting) {
		drawVectorKnitting(doc, grid, startX, gridTop, cellMm, options.knitting, textFont)
	}

	// --- 3. Render Bill of Materials / Floss Key (Always ISO A4 Portrait) ---
	if(mode !== 'mosaic') {
		const materialsTitle = `${title} — Materials`
		const rowHeightMm = 7
		const tableHeaderHeightMm = 7
		const sectionHeadingHeightMm = 8

		const addPortraitMaterialsPage = (): number => {
			doc.addPage('a4', 'portrait')
			pageHeaders.push({
				title: materialsTitle,
				createdDate,
				isLandscape: false,
			})
			return margin + headerBandMm
		}

		const drawMaterialsTableHeader = (y: number, width: number): number => {
			doc.setFillColor(243, 244, 246)
			doc.rect(margin, y, width, tableHeaderHeightMm, 'F')
			doc.setFont(textFont, 'normal')
			doc.setFontSize(9)
			doc.setTextColor(31, 41, 55)

			if(mode === 'cross-stitch') {
				doc.text('Sym', margin + 2, y + 5)
				doc.text('Colour code & name', margin + 18, y + 5)
				doc.text('Stitches', margin + 105, y + 5)
				doc.text('Est. thread', margin + 130, y + 5)
				doc.text('Skeins (8m)', margin + 158, y + 5)
			} else if(mode === 'dots') {
				doc.text('Colour code & name', margin + 10, y + 5)
				doc.text('Tile shape', margin + 95, y + 5)
				doc.text('Quantity', margin + 155, y + 5)
			} else if(mode === 'knitting') {
				doc.text('Code', margin + 2, y + 5)
				doc.text('Shade', margin + 22, y + 5)
				doc.text('Stitches', margin + 112, y + 5)
				doc.text('Est. yarn', margin + 136, y + 5)
				doc.text('Balls', margin + 162, y + 5)
			} else {
				doc.text('Colour code & name', margin + 10, y + 5)
				doc.text('Required tiles', margin + 145, y + 5)
			}

			return y + tableHeaderHeightMm
		}

		const listPageW = 210
		const listPageH = 297
		const listWidth = listPageW - margin * 2


		if(mode === 'knitting' && options.knitting && options.knitting.rows.length > 0) {
			const lineHeightMm = 5
			const rowHeadingHeightMm = 8

			const addInstructionsPage = (): number => {
				doc.addPage('a4', 'portrait')
				pageHeaders.push({
					title: `${title} — Row-by-row instructions`,
					createdDate,
					isLandscape: false,
				})
				return margin + headerBandMm
			}

			doc.setFont(textFont, 'normal')
			doc.setFontSize(9)

			const blocks = options.knitting.rows.map((row) => {
				const floatNote = row.maxFloat > 5 ? ` [max float ${row.maxFloat} sts]` : ''
				const text = `Row ${row.rowNumber} (${row.side}): ${row.summary}${floatNote}`
				return doc.splitTextToSize(text, listWidth) as string[]
			})

			const totalLines = blocks.reduce((sum, lines) => sum + lines.length, 0)
			const instrStartY = addInstructionsPage()
			const firstPageLines = Math.max(
				1,
				Math.floor((listPageH - margin - (instrStartY + rowHeadingHeightMm)) / lineHeightMm)
			)
			const targetLinesPerPage = computeItemsPerPage(totalLines, firstPageLines)

			doc.setFontSize(12)
			doc.setTextColor(17, 24, 39)
			doc.text('Row-by-row instructions (from cast-on)', margin, instrStartY + 4)

			let lineCursorY = instrStartY + rowHeadingHeightMm
			let linesOnPage = 0

			doc.setFontSize(9)
			doc.setTextColor(31, 41, 55)

			for(const lines of blocks) {
				// Keep a single wrapped row together instead of splitting it across pages
				if(linesOnPage > 0 && linesOnPage + lines.length > targetLinesPerPage) {
					lineCursorY = addInstructionsPage()
					linesOnPage = 0
					doc.setFont(textFont, 'normal')
					doc.setFontSize(9)
					doc.setTextColor(31, 41, 55)
				}

				for(const line of lines) {
					doc.text(line, margin, lineCursorY + 3.5)
					lineCursorY += lineHeightMm
					linesOnPage += 1
				}
			}
		}

		const startY = addPortraitMaterialsPage()

		doc.setFont(textFont, 'normal')
		doc.setFontSize(12)
		doc.setTextColor(17, 24, 39)
		const sectionTitle =
			mode === 'studs'
				? '1×1 Round Tile Parts List'
				: mode === 'dots'
					? 'LEGO DOTS Parts List (by colour & shape)'
					: mode === 'knitting'
						? 'Yarn key & estimates'
						: 'Cross-Stitch Floss Key & Thread Estimates'

		doc.text(sectionTitle, margin, startY + 4)

		const firstPageRows = Math.max(
			1,
			Math.floor(
				(listPageH - margin - (startY + sectionHeadingHeightMm + tableHeaderHeightMm)) /
				rowHeightMm
			)
		)

		const yarnRows = knitting?.yarn ?? []
		const dupIds = new Set(knitting?.duplicateStitchIds ?? [])
		const totalRows =
			mode === 'dots'
				? dotsParts.length
				: mode === 'knitting'
					? yarnRows.length
					: summary.length
		const rowsPerPage = computeItemsPerPage(totalRows, firstPageRows)

		let cursorY = drawMaterialsTableHeader(startY + sectionHeadingHeightMm, listWidth)
		doc.setFontSize(9)

		for(let i = 0; i < totalRows; i++) {
			if(i > 0 && i % rowsPerPage === 0) {
				const nextStartY = addPortraitMaterialsPage()
				cursorY = drawMaterialsTableHeader(nextStartY, listWidth)
				doc.setFontSize(9)
			}

			if(mode === 'dots') {
				const item = dotsParts[i]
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
			} else if(mode === 'knitting') {
				const item = yarnRows[i]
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
					? `${baseLabel} (duplicate stitch)`
					: baseLabel
				doc.text(label, margin + 22, cursorY + 5)
				doc.text(String(item.stitches), margin + 112, cursorY + 5)
				doc.text(`${item.metres.toFixed(1)} m`, margin + 136, cursorY + 5)
				doc.text(String(item.balls), margin + 162, cursorY + 5)
			} else {
				const item = summary[i]
				const [r, g, b] = hexToRgbTuple(item.hex)

				if(mode === 'cross-stitch') {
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
				} else {
					doc.setFillColor(r, g, b)
					doc.setDrawColor(60, 60, 60)
					doc.rect(margin + 2, cursorY + 1.5, 4, 4, 'FD')

					doc.setFont(textFont, 'normal')
					const label = item.code ? `[${item.code}] ${item.name}` : item.name
					doc.text(label, margin + 10, cursorY + 5)
					doc.text(String(item.count), margin + 145, cursorY + 5)
				}
			}

			doc.setDrawColor(229, 231, 235)
			doc.line(margin, cursorY + rowHeightMm, margin + listWidth, cursorY + rowHeightMm)
			cursorY += rowHeightMm
		}
	}
// --- 4. Stamp Short-Edge Headers Now That Total Page Count Is Known ---
	const totalPages = doc.getNumberOfPages()
	for(let page = 1; page <= totalPages; page++) {
		doc.setPage(page)
		drawShortEdgeHeader(doc, page, totalPages, pageHeaders[page - 1], margin, textFont)
	}
	doc.save(`pattern-${mode}-${cols}x${rows}-${chosenIso.format.toUpperCase()}.pdf`)
}

// --- Vector Pattern Sub-Renderers ---
function drawVectorMosaic(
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

function drawVectorStuds(
	doc: jsPDF,
	grid: MosaicGrid,
	startX: number,
	startY: number,
	cellMm: number
): void {
	const rows = grid.length
	const cols = grid[0].length

	// Dark baseplate rectangle
	doc.setFillColor(30, 30, 30)
	doc.rect(startX, startY, cols * cellMm, rows * cellMm, 'F')

	for(let y = 0; y < rows; y++) {
		for(let x = 0; x < cols; x++) {
			const [r, g, b] = hexToRgbTuple(grid[y][x].hex)
			const cx = startX + x * cellMm + cellMm / 2
			const cy = startY + y * cellMm + cellMm / 2

			doc.setFillColor(r, g, b)
			doc.circle(cx, cy, cellMm * 0.44, 'F')

			// Inner stud ring
			doc.setDrawColor(255, 255, 255)
			doc.setLineWidth(0.12)
			doc.circle(cx, cy, cellMm * 0.28, 'S')
		}
	}
}

function drawVectorDots(
	doc: jsPDF,
	grid: MosaicGrid,
	placements: DotsTilePlacement[],
	startX: number,
	startY: number,
	cellMm: number
): void {
	const rows = grid.length
	const cols = grid[0].length

	// Dark baseplate
	doc.setFillColor(24, 26, 31)
	doc.rect(startX, startY, cols * cellMm, rows * cellMm, 'F')

	// Subtle baseplate studs
	doc.setFillColor(42, 46, 54)
	for(let y = 0; y < rows; y++) {
		for(let x = 0; x < cols; x++) {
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
			// Vector Quarter-Circle approximated with Bezier curve segments
			drawVectorQuarterCircle(doc, px, py, cellMm, pad, tile.shape)
		}
	}
}

function drawVectorQuarterCircle(
	doc: jsPDF,
	px: number,
	py: number,
	cellMm: number,
	pad: number,
	shape: DotsTilePlacement['shape']
): void {
	const r = cellMm - pad * 2
	// Cubic Bezier constant for a 90-degree circular arc
	const k = 0.5522847498 * r

	if(shape === '1x1-quarter-br') {
		const cx = px + cellMm - pad
		const cy = py + cellMm - pad
		const lines = [
			[0, -r],
			[-k, 0, -r, r - k, -r, r],
		]
		doc.lines(lines, cx, cy, [1, 1], 'FD', true)
	} else if(shape === '1x1-quarter-bl') {
		const cx = px + pad
		const cy = py + cellMm - pad
		const lines = [
			[r, 0],
			[0, -k, -(r - k), -r, -r, -r],
		]
		doc.lines(lines, cx, cy, [1, 1], 'FD', true)
	} else if(shape === '1x1-quarter-tr') {
		const cx = px + cellMm - pad
		const cy = py + pad
		const lines = [
			[-r, 0],
			[0, k, r - k, r, r, r],
		]
		doc.lines(lines, cx, cy, [1, 1], 'FD', true)
	} else if(shape === '1x1-quarter-tl') {
		const cx = px + pad
		const cy = py + pad
		const lines =
			[
				[0, r],
				[k, 0, r, -(r - k), r, -r],
			]
		doc.lines(lines, cx, cy, [1, 1], 'FD', true)
	}
}

function drawVectorCrossStitch(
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
	// Scale symbol font size proportionally to cell size
	const fontSize = Math.max(4, Math.min(11, cellMm * 2.1))
	doc.setFontSize(fontSize)
	for(let y = 0; y < rows; y++) {
		for(let x = 0; x < cols; x++) {
			const cell = grid[y][x]
			const [r, g, b] = hexToRgbTuple(cell.hex)
			const px = startX + x * cellMm
			const py = startY + y * cellMm
			// Soft pastel tint fill (blend 25% colour with 75% white for crisp printability)
			doc.setFillColor(
				Math.round(r * 0.25 + 255 * 0.75),
				Math.round(g * 0.25 + 255 * 0.75),
				Math.round(b * 0.25 + 255 * 0.75)
			)
			doc.setDrawColor(190, 190, 190)
			doc.setLineWidth(0.1)
			doc.rect(px, py, cellMm, cellMm, 'FD')
			// Vector symbol centered in cell
			doc.setTextColor(17, 17, 17)
			doc.text(cell.symbol, px + cellMm / 2, py + cellMm * 0.68, {align: 'center'})
		}
	}
	// Bold 10x10 counting grid lines
	doc.setDrawColor(0, 0, 0)
	doc.setLineWidth(0.35)
	for(let x = 0; x <= cols; x += 10) {
		doc.line(startX + x * cellMm, startY, startX + x * cellMm, startY + rows * cellMm)
	}
	for(let y = 0; y <= rows; y += 10) {
		doc.line(startX, startY + y * cellMm, startX + cols * cellMm, startY + y * cellMm)
	}
}

function drawVectorKnitting(
	doc: jsPDF,
	grid: MosaicGrid,
	startX: number,
	startY: number,
	cellWidthMm: number,
	knitting: NonNullable<VectorPdfOptions['knitting']>,
	textFont: string
): void {
	const rows = grid.length
	const cols = grid[0].length
	const cellHeightMm = cellWidthMm * (knitting.stsPer10Cm / knitting.rowsPer10Cm)

	doc.setFont(textFont, 'normal')
	doc.setFontSize(Math.max(4, Math.min(9.5, cellHeightMm * 1.9)))

	for(let y = 0; y < rows; y++) {
		for(let x = 0; x < cols; x++) {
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

	const gridWidthMm = cols * cellWidthMm
	const gridHeightMm = rows * cellHeightMm

	// Bold 10-stitch and 10-row guides counted from bottom-right (cast-on, stitch 1)
	doc.setDrawColor(17, 24, 39)
	doc.setLineWidth(0.35)
	for(let knitCol = 10; knitCol < cols; knitCol += 10) {
		const lineX = startX + (cols - knitCol) * cellWidthMm
		doc.line(lineX, startY, lineX, startY + gridHeightMm)
	}
	for(let knitRow = 10; knitRow < rows; knitRow += 10) {
		const lineY = startY + (rows - knitRow) * cellWidthMm
		doc.line(startX, lineY, startX + gridWidthMm, lineY)
	}

	doc.setFont(textFont, 'normal')
	doc.setFontSize(7.5)
	doc.setTextColor(75, 85, 99)

	// Row numbers up the right edge: cast-on = 1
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
			doc.text(
				String(knitRow),
				startX + gridWidthMm + 1.8,
				rowMidY
			)
		}
	}

	// Stitch numbers along the bottom edge, right-to-left
	for(let x = 0; x < cols; x++) {
		const knitCol = cols - x
		if(knitCol === 1 || knitCol % 10 === 0 || knitCol === cols) {
			doc.text(
				String(knitCol),
				startX + x * cellWidthMm + cellWidthMm / 2,
				startY + gridHeightMm + 4,
				{align: 'center'}
			)
		}
	}
}
