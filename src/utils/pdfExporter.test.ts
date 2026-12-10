import {beforeEach, describe, expect, it, vi} from 'vitest'
import type {ColorRequirement, MosaicGrid, PaletteColor} from '../types/mosaic'

interface PageState {
	format: string;
	orientation: 'portrait' | 'landscape';
}

const ISO_SIZES_MM: Record<string, [number, number]> = {
	a4: [210, 297],
	a3: [297, 420],
	a2: [420, 594],
	a1: [594, 841],
	a0: [841, 1189],
}

const recorder = {
	constructorOpts: null as null | {orientation: string; format: string},
	pages: [] as PageState[],
	currentPage: 1,
	textCalls: [] as Array<{page: number; text: string; opts?: Record<string, unknown>}>,
	savedFilename: '',
}

function currentPageDimensions(): [number, number] {
	const page = recorder.pages[recorder.currentPage - 1]
	const [shortMm, longMm] = ISO_SIZES_MM[page.format] ?? ISO_SIZES_MM.a4
	return page.orientation === 'landscape' ? [longMm, shortMm] : [shortMm, longMm]
}

vi.mock('jspdf', () => ({
	jsPDF: class MockJsPDF {
		internal = {
			pageSize: {
				getWidth: () => currentPageDimensions()[0],
				getHeight: () => currentPageDimensions()[1],
			},
		}

		constructor(opts: {orientation: 'portrait' | 'landscape'; format: string}) {
			recorder.constructorOpts = opts
			recorder.pages = [{format: opts.format, orientation: opts.orientation}]
			recorder.currentPage = 1
			recorder.textCalls = []
			recorder.savedFilename = ''
		}

		addPage(format = 'a4', orientation: 'portrait' | 'landscape' = 'portrait') {
			recorder.pages.push({format, orientation})
			recorder.currentPage = recorder.pages.length
		}

		setPage(n: number) {
			recorder.currentPage = n
		}

		getNumberOfPages() {
			return recorder.pages.length
		}

		addFileToVFS() {}

		addFont() {}

		setFont() {}

		setFontSize() {}

		setTextColor() {}

		setFillColor() {}

		setDrawColor() {}

		setLineWidth() {}

		rect() {}

		roundedRect() {}

		circle() {}

		line() {}

		lines() {}

		text(text: string, _x: number, _y: number, opts?: Record<string, unknown>) {
			recorder.textCalls.push({page: recorder.currentPage, text, opts})
		}

		save(filename: string) {
			recorder.savedFilename = filename
		}
	},
}))

describe('exportVectorPdf', () => {
	let warnSpy: ReturnType<typeof vi.spyOn>

	beforeEach(() => {
		warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
		vi.stubGlobal(
			'fetch',
			vi.fn(async() => ({ok: false, statusText: 'Not Found'}))
		)
	})

	it('scales wide cross-stitch charts past A4, rotates page-1 header, and balances portrait materials', async() => {
		const {exportVectorPdf} = await import('./pdfExporter')

		const baseColor: PaletteColor = {id: 1, code: 'DMC 310', name: 'Black', hex: '#111111', symbol: '■'}
		const grid: MosaicGrid = Array.from({length: 40}, () => Array(70).fill(baseColor))
		const summary: ColorRequirement[] = Array.from({length: 38}, (_, i) => ({
			id: i + 1,
			code: `DMC ${100 + i}`,
			name: `Shade ${i + 1}`,
			hex: '#336699',
			symbol: '■',
			count: 20,
			meters: '0.50',
			skeins: 1,
		}))

		await exportVectorPdf({
			mode: 'cross-stitch',
			title: 'Wide Chart',
			grid,
			summary,
		})

		// 70 cols * 4.2mm = 294mm > A4 landscape width, so it steps up to A3 landscape
		expect(recorder.pages[0]).toEqual({format: 'a3', orientation: 'landscape'})

		// Materials pages stay A4 portrait and split 38 rows into 19 + 19
		expect(recorder.pages.slice(1)).toEqual([
			{format: 'a4', orientation: 'portrait'},
			{format: 'a4', orientation: 'portrait'},
		])

		const repeatedHeaders = recorder.textCalls.filter((c) => c.text === 'Colour code & name')
		expect(repeatedHeaders.map((c) => c.page)).toEqual([2, 3])

		const page2Rows = recorder.textCalls.filter((c) => c.page === 2 && c.text.includes('Shade '))
		const page3Rows = recorder.textCalls.filter((c) => c.page === 3 && c.text.includes('Shade '))
		expect(page2Rows).toHaveLength(19)
		expect(page3Rows).toHaveLength(19)

		// Shorter edge header on landscape page 1 uses angle: 90
		const rotatedTitle = recorder.textCalls.find((c) => c.page === 1 && c.text === 'Wide Chart')
		expect(rotatedTitle?.opts?.angle).toBe(90)
		expect(recorder.savedFilename).toBe('pattern-cross-stitch-70x40-A3.pdf')
		expect(warnSpy).toHaveBeenCalledTimes(1)
	})

	it('keeps mosaic exports to one page and clamps oversized charts to ISO A0', async() => {
		const {exportVectorPdf} = await import('./pdfExporter')
		const black: PaletteColor = {id: 1, name: 'Black', hex: '#111111', symbol: '■'}

		const tallGrid: MosaicGrid = Array.from({length: 20}, () => Array(10).fill(black))
		await exportVectorPdf({
			mode: 'mosaic',
			title: 'Tall Mosaic',
			grid: tallGrid,
			summary: [],
		})

		expect(recorder.pages).toEqual([{format: 'a4', orientation: 'portrait'}])
		const headerTitle = recorder.textCalls.find((c) => c.page === 1 && c.text === 'Tall Mosaic')
		expect(headerTitle?.opts?.angle).toBeUndefined()
		expect(recorder.textCalls.some((c) => c.text.includes('Page 1 of 1'))).toBe(true)

		const hugeGrid: MosaicGrid = Array.from({length: 220}, () => Array(320).fill(black))
		await exportVectorPdf({
			mode: 'cross-stitch',
			title: 'Wall Mural',
			grid: hugeGrid,
			summary: [{...black, count: 70400, meters: '580.00', skeins: 73}],
		})

		expect(recorder.pages[0]).toEqual({format: 'a0', orientation: 'landscape'})
		expect(recorder.savedFilename).toBe('pattern-cross-stitch-320x220-A0.pdf')
	})

	it('fits 34 material rows on one portrait page and splits 35 into 18 + 17', async() => {
		const {exportVectorPdf} = await import('./pdfExporter')
		const black: PaletteColor = {id: 1, name: 'Black', hex: '#111111', symbol: '■'}
		const grid: MosaicGrid = [[black]]

		const makeRows = (count: number): ColorRequirement[] =>
			Array.from({length: count}, (_, i) => ({
				id: i + 1,
				code: `ID ${i + 1}`,
				name: `Tile ${i + 1}`,
				hex: '#224466',
				symbol: '■',
				count: 10,
				meters: '0.10',
				skeins: 1,
			}))

		await exportVectorPdf({
			mode: 'studs',
			title: 'Boundary 34',
			grid,
			summary: makeRows(34),
		})

		expect(recorder.pages).toEqual([
			{format: 'a4', orientation: 'portrait'},
			{format: 'a4', orientation: 'portrait'},
		])

		await exportVectorPdf({
			mode: 'studs',
			title: 'Boundary 35',
			grid,
			summary: makeRows(35),
		})

		expect(recorder.pages).toEqual([
			{format: 'a4', orientation: 'portrait'},
			{format: 'a4', orientation: 'portrait'},
			{format: 'a4', orientation: 'portrait'},
		])

		const isMaterialRow = (text: string) => /^\[ID \d+\] Tile \d+$/.test(text)
		const page2Rows = recorder.textCalls.filter((c) => c.page === 2 && isMaterialRow(c.text))
		const page3Rows = recorder.textCalls.filter((c) => c.page === 3 && isMaterialRow(c.text))
		expect(page2Rows).toHaveLength(18)
		expect(page3Rows).toHaveLength(17)
	})

	it('keeps an empty DOTS parts list to a single materials sheet without splitting', async() => {
		const {exportVectorPdf} = await import('./pdfExporter')
		const azure: PaletteColor = {id: 1, name: 'Azure', hex: '#68C3E2', symbol: '●'}

		await exportVectorPdf({
			mode: 'dots',
			title: 'Empty DOTS List',
			grid: [[azure]],
			summary: [],
			dotsPlacements: [],
			dotsParts: [],
		})

		expect(recorder.pages).toEqual([
			{format: 'a4', orientation: 'portrait'},
			{format: 'a4', orientation: 'portrait'},
		])
		expect(recorder.textCalls.some((c) => c.text.includes('Page 2 of 2'))).toBe(true)
	})
})
