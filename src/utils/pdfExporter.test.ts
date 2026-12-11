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

		splitTextToSize(text: string, maxWidth: number) {
			const maxChars = Math.max(10, Math.floor(maxWidth / 2))
			if(text.length <= maxChars) return [text]
			const chunks: string[] = []
			for(let i = 0; i < text.length; i += maxChars) {
				chunks.push(text.slice(i, i + maxChars))
			}
			return chunks
		}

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
		expect(page2Rows).toHaveLength(27)
		expect(page3Rows).toHaveLength(11)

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

	it('fits 34 material rows on one portrait page and splits 35 into 27 + 8', async() => {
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
		expect(page2Rows).toHaveLength(27)
		expect(page3Rows).toHaveLength(8)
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

	it('renders the knitting yarn table with duplicate-stitch notes and paginates written rows', async() => {
		const {exportVectorPdf} = await import('./pdfExporter')
		const navy: PaletteColor = {id: 1, code: 'Y01', name: 'Navy', hex: '#1B3B6F', symbol: '●'}
		const gold: PaletteColor = {id: 2, code: 'Y02', name: 'Gold', hex: '#AA7F2E', symbol: '★'}

		const grid: MosaicGrid = [
			[navy, gold],
			[navy, navy],
		]

		const longSummary = Array.from({length: 24}, (_, i) => (i % 2 === 0 ? '4A' : '1B')).join(', ')
		const rows = Array.from({length: 32}, (_, i) => ({
			rowNumber: i + 1,
			side: (i % 2 === 0 ? 'RS' : 'WS') as 'RS' | 'WS',
			direction: (i % 2 === 0 ? 'rtl' : 'ltr') as 'rtl' | 'ltr',
			summary: longSummary,
			maxFloat: i === 0 ? 6 : 0,
		}))

		await exportVectorPdf({
			mode: 'knitting',
			title: 'Jumper Motif',
			grid,
			summary: [],
			knitting: {
				stsPer10Cm: 22,
				rowsPer10Cm: 28,
				construction: 'flat',
				codes: {[navy.id]: 'A', [gold.id]: 'B'},
				yarn: [
					{colour: navy, code: 'A', stitches: 3, metres: 0.1, balls: 1},
					{colour: gold, code: 'B', stitches: 1, metres: 0.1, balls: 1},
				],
				rows,
				duplicateStitchIds: [gold.id],
			},
		})

		// Page 1: chart, Pages 2..N-1: written instructions, Final page: yarn table (all A4 portrait)
		expect(recorder.pages.length).toBeGreaterThanOrEqual(4)
		expect(recorder.pages.slice(1).every((p) => p.format === 'a4' && p.orientation === 'portrait')).toBe(
			true
		)

		const lastPage = recorder.pages.length
		const yarnPageText = recorder.textCalls.filter((c) => c.page === lastPage).map((c) => c.text)
		expect(yarnPageText).toContain('Yarn key & estimates')
		expect(yarnPageText.some((t) => t.includes('[Y02] Gold (duplicate stitch)'))).toBe(true)

		const instructionPages = recorder.textCalls.filter((c) => c.page >= 2 && c.page < lastPage)
		expect(instructionPages.some((c) => c.text.includes('Row 1 (RS):'))).toBe(true)
		expect(instructionPages.some((c) => c.text.includes('[max float 6 sts]'))).toBe(true)
		expect(instructionPages.some((c) => c.text.includes('Row 32 (WS):'))).toBe(true)
		expect(recorder.savedFilename).toBe('pattern-knitting-2x2-A4.pdf')
	})

	it('prints bottom-up row and right-to-left column ruler ticks on knitting charts', async() => {
		const {exportVectorPdf} = await import('./pdfExporter')
		const navy: PaletteColor = {id: 1, name: 'Navy', hex: '#1B3B6F', symbol: '●'}
		const grid: MosaicGrid = Array.from({length: 12}, () => Array(12).fill(navy))

		await exportVectorPdf({
			mode: 'knitting',
			title: 'Ruler Check',
			grid,
			summary: [],
			knitting: {
				stsPer10Cm: 22,
				rowsPer10Cm: 28,
				construction: 'flat',
				codes: {[navy.id]: 'A'},
				yarn: [{colour: navy, code: 'A', stitches: 144, metres: 2.0, balls: 1}],
				rows: [],
			},
		})

		const chartLabels = recorder.textCalls
			.filter((c) => c.page === 1)
			.map((c) => c.text)

		expect(chartLabels).toContain('1')
		expect(chartLabels).toContain('10')
		expect(chartLabels).toContain('12')
		expect(chartLabels).not.toContain('5')
		expect(chartLabels).toContain('←')
		expect(chartLabels).toContain('→')

	})
})
