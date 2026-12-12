import type {jsPDF} from 'jspdf'
import {t} from '../../composables/useI18n'
import {PDF_LAYOUT} from '../../data/appConfig'
import {A4_PORTRAIT_MM} from '../../data/standards'

export const A4_PORTRAIT_WIDTH = A4_PORTRAIT_MM.width
export const A4_PORTRAIT_HEIGHT = A4_PORTRAIT_MM.height

export interface PortraitSectionContext {
	document: jsPDF;
	title: string;
	margin: number;
	headerBandMm: number;
	textFont: string;
	symbolFont: string;
	addPortraitPage: (pageTitle: string) => number;
}

export interface TableColumn {
	label: string;
	offsetX: number;
}

/**
 * Computes items per page, aiming for `fillRatio` (default 4/5) on earlier pages
 * without spilling onto an extra page.
 */
export function computeItemsPerPage(
	totalItems: number,
	firstPageCapacity: number,
	fillRatio: number = PDF_LAYOUT.tableFillRatio
): number {
	const capacity = Math.max(1, Math.floor(firstPageCapacity))
	if(totalItems <= capacity) return capacity

	const pageCount = Math.ceil(totalItems / capacity)
	const preferred = Math.max(1, Math.round(capacity * fillRatio))
	return Math.min(capacity, Math.max(Math.ceil(totalItems / pageCount), preferred))
}

export function renderPaginatedTable<T>(
	ctx: PortraitSectionContext,
	opts: {
		sectionTitle: string;
		columns: TableColumn[];
		items: T[];
		renderRow: (item: T, cursorY: number) => void;
	}
): void {
	const {document, title, margin, textFont, addPortraitPage} = ctx
	const {sectionTitle, columns, items, renderRow} = opts

	const {
		tableRowHeightMm: rowHeightMm,
		tableHeaderHeightMm,
		sectionHeadingHeightMm,
	} = PDF_LAYOUT
	const listWidth = A4_PORTRAIT_WIDTH - margin * 2
	const materialsTitle = t('pdf.materialsTitle', {title})

	const drawHeaderBar = (y: number): number => {
		document.setFillColor(243, 244, 246)
		document.rect(margin, y, listWidth, tableHeaderHeightMm, 'F')
		document.setFont(textFont, 'normal')
		document.setFontSize(9)
		document.setTextColor(31, 41, 55)

		for(const col of columns) {
			document.text(col.label, margin + col.offsetX, y + 5)
		}
		return y + tableHeaderHeightMm
	}

	const startY = addPortraitPage(materialsTitle)

	document.setFont(textFont, 'normal')
	document.setFontSize(12)
	document.setTextColor(17, 24, 39)
	document.text(sectionTitle, margin, startY + 4)

	const firstPageRows = Math.max(
		1,
		Math.floor((A4_PORTRAIT_HEIGHT - margin - (startY + sectionHeadingHeightMm + tableHeaderHeightMm)) / rowHeightMm)
	)
	const rowsPerPage = computeItemsPerPage(items.length, firstPageRows)

	let cursorY = drawHeaderBar(startY + sectionHeadingHeightMm)
	document.setFontSize(9)

	for(let i = 0; i < items.length; i++) {
		if(i > 0 && i % rowsPerPage === 0) {
			const nextStartY = addPortraitPage(materialsTitle)
			cursorY = drawHeaderBar(nextStartY)
			document.setFontSize(9)
		}

		renderRow(items[i], cursorY)

		document.setDrawColor(229, 231, 235)
		document.line(margin, cursorY + rowHeightMm, margin + listWidth, cursorY + rowHeightMm)
		cursorY += rowHeightMm
	}
}

export function hexToRgbTuple(hex: string): [number, number, number] {
	const clean = hex.replace('#', '')
	const num = parseInt(clean, 16)
	return [(num >> 16) & 255, (num >> 8) & 255, num & 255]
}
