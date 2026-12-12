import {jsPDF} from 'jspdf'
import {t} from '../composables/useI18n'
import {PDF_LAYOUT} from '../data/appConfig'
import type {ColorRequirement, DotsPartRequirement, DotsTilePlacement, MosaicGrid, OutputMode, StudShape,} from '../types/mosaic'
import {drawShortEdgeHeader, formatCreationDate, pickBestIsoFormat, registerUtf8Fonts, type PageHeaderMeta,} from './pdf/document'
import type {PortraitSectionContext} from './pdf/pagination'
import {renderMosaicChart} from './pdf/modes/mosaic'
import {renderStudsChart, renderStudsMaterials} from './pdf/modes/studs'
import {renderDotsChart, renderDotsMaterials} from './pdf/modes/dots'
import {renderCrossStitchChart, renderCrossStitchMaterials} from './pdf/modes/crossStitch'
import {KNITTING_CHART_MARGINS, renderKnittingChart, renderKnittingSupportingPages, type KnittingPdfPayload,} from './pdf/modes/knitting'

export type {IsoPaperFormat} from './pdf/document'

export interface VectorPdfOptions {
	mode: OutputMode;
	title: string;
	subtitle?: string;
	grid: MosaicGrid;
	summary: ColorRequirement[];
	studShape?: StudShape;
	dotsPlacements?: DotsTilePlacement[];
	dotsParts?: DotsPartRequirement[];
	knitting?: KnittingPdfPayload;
}

export async function exportVectorPdf(options: VectorPdfOptions): Promise<void> {
	const {
		mode,
		title,
		subtitle,
		grid,
		summary,
		studShape = 'round',
		dotsPlacements = [],
		dotsParts = [],
		knitting,
	} = options

	const rows = grid.length
	const columns = grid[0]?.length ?? 0
	if(!rows || !columns) return

	const margin = PDF_LAYOUT.pageMarginMm
	const headerBandMm = PDF_LAYOUT.headerBandMm
	const createdDate = formatCreationDate()
	const patternIsLandscape = columns > rows * PDF_LAYOUT.landscapeAspectThreshold
	const chosenIso = pickBestIsoFormat(columns, rows, patternIsLandscape, mode, margin, headerBandMm)

	const doc = new jsPDF({
		orientation: patternIsLandscape ? 'landscape' : 'portrait',
		unit: 'mm',
		format: chosenIso.format,
	})

	const pageHeaders: PageHeaderMeta[] = [
		{title, createdDate, isLandscape: patternIsLandscape},
	]

	const hasUtf8Fonts = await registerUtf8Fonts(doc)
	const textFont = hasUtf8Fonts ? 'NotoSans' : 'helvetica'
	const symbolFont = hasUtf8Fonts ? 'NotoSansSymbols2' : 'courier'

	const pageWidth = doc.internal.pageSize.getWidth()
	const pageHeight = doc.internal.pageSize.getHeight()
	const contentLeft = margin + (patternIsLandscape ? headerBandMm : 0)
	const contentTop = margin + (patternIsLandscape ? 0 : headerBandMm)
	const contentWidth = pageWidth - contentLeft - margin

	const orientationLabel = t(patternIsLandscape ? 'pdf.landscape' : 'pdf.portrait')
	const patternMeta = [
		subtitle,
		t('pdf.paper', {label: chosenIso.label, orientation: orientationLabel}),
	]
		.filter(Boolean)
		.join('  •  ')

	doc.setFont(textFont, 'normal')
	doc.setFontSize(9.5)
	doc.setTextColor(75, 85, 99)
	doc.text(patternMeta, contentLeft, contentTop + 3.5)

	const extraMargins =
		mode === 'knitting' ? KNITTING_CHART_MARGINS : {leftMm: 0, rightMm: 0, bottomMm: 0}
	const gridTop = contentTop + 8
	const maxGridHeight = pageHeight - gridTop - margin - extraMargins.bottomMm
	const cellMm = Math.min(
		(contentWidth - extraMargins.leftMm - extraMargins.rightMm) / columns,
		maxGridHeight / rows,
		PDF_LAYOUT.maxChartCellMm
	)
	const gridWidthMm = columns * cellMm
	const startX =
		contentLeft +
		extraMargins.leftMm +
		(contentWidth - extraMargins.leftMm - extraMargins.rightMm - gridWidthMm) / 2

	const sectionCtx: PortraitSectionContext = {
		document: doc,
		title,
		margin,
		headerBandMm,
		textFont,
		symbolFont,
		addPortraitPage: (pageTitle: string): number => {
			doc.addPage('a4', 'portrait')
			pageHeaders.push({title: pageTitle, createdDate, isLandscape: false})
			return margin + headerBandMm
		},
	}

	if(mode === 'mosaic') {
		renderMosaicChart(doc, grid, startX, gridTop, cellMm)
	} else if(mode === 'studs') {
		renderStudsChart(doc, grid, startX, gridTop, cellMm, studShape)
		renderStudsMaterials(sectionCtx, summary, studShape)
	} else if(mode === 'dots') {
		renderDotsChart(doc, grid, dotsPlacements, startX, gridTop, cellMm)
		renderDotsMaterials(sectionCtx, dotsParts)
	} else if(mode === 'cross-stitch') {
		renderCrossStitchChart(doc, grid, startX, gridTop, cellMm, symbolFont)
		renderCrossStitchMaterials(sectionCtx, summary)
	} else if(mode === 'knitting' && knitting) {
		renderKnittingChart(doc, grid, startX, gridTop, cellMm, knitting, textFont)
		renderKnittingSupportingPages(sectionCtx, knitting)
	}

	const totalPages = doc.getNumberOfPages()
	for(let page = 1; page <= totalPages; page++) {
		doc.setPage(page)
		drawShortEdgeHeader(doc, page, totalPages, pageHeaders[page - 1], margin, textFont)
	}

	doc.save(`pattern-${mode}-${columns}x${rows}-${chosenIso.format.toUpperCase()}.pdf`)
}
