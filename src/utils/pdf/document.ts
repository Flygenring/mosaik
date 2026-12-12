import type {jsPDF} from 'jspdf'
import {t, useI18n} from '../../composables/useI18n'
import {PDF_LAYOUT} from '../../data/appConfig'
import {ISO_PAPER_SERIES, type IsoPaperFormat, type IsoPaperSpec} from '../../data/standards'
import type {OutputMode} from '../../types/mosaic'

export type { IsoPaperFormat, IsoPaperSpec };

export interface PageHeaderMeta {
	title: string;
	createdDate: string;
	isLandscape: boolean;
}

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

export async function registerUtf8Fonts(doc: jsPDF): Promise<boolean> {
	try {
		if(!cachedNotoSansBase64) {
			cachedNotoSansBase64 = await fetchFontAsBase64(
				publicAssetUrl('fonts/NotoSans-Regular.ttf')
			)
		}
		if(!cachedNotoSymbolsBase64) {
			cachedNotoSymbolsBase64 = await fetchFontAsBase64(
				publicAssetUrl('fonts/NotoSansSymbols2-Regular.ttf')
			)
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

export function formatCreationDate(date = new Date()): string {
	const {dateLocale} = useI18n()
	return new Intl.DateTimeFormat(dateLocale.value, {
		year: 'numeric',
		month: 'short',
		day: '2-digit',
	}).format(date)
}

export function pickBestIsoFormat(
	columns: number,
	rows: number,
	isLandscape: boolean,
	mode: OutputMode,
	margin: number,
	headerBandMm: number
): IsoPaperSpec {
	const minCellMm = PDF_LAYOUT.minCellMmByMode[mode]

	for(const spec of ISO_PAPER_SERIES) {
		const pageW = isLandscape ? spec.longMm : spec.shortMm
		const pageH = isLandscape ? spec.shortMm : spec.longMm
		const availW = pageW - margin * 2 - (isLandscape ? headerBandMm : 0)
		const availH = pageH - margin * 2 - (isLandscape ? 0 : headerBandMm) - 8

		if(columns * minCellMm <= availW && rows * minCellMm <= availH) {
			return spec
		}
	}

	return ISO_PAPER_SERIES[ISO_PAPER_SERIES.length - 1]
}

export function drawShortEdgeHeader(
	doc: jsPDF,
	pageNumber: number,
	totalPages: number,
	meta: PageHeaderMeta,
	margin: number,
	textFont: string
): void {
	const pageW = doc.internal.pageSize.getWidth()
	const pageH = doc.internal.pageSize.getHeight()
	const pageLabel = t('pdf.pageOf', {page: pageNumber, total: totalPages})
	const rightText = `${meta.createdDate} • ${pageLabel}`

	doc.setFont(textFont, 'normal')

	if(!meta.isLandscape) {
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
