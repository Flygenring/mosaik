import {describe, expect, it} from 'vitest'
import type {MosaicGrid, PaletteColor} from '../../../types/mosaic'
import {createModeSpy} from '../testHelpers'
import {renderKnittingChart, renderKnittingSupportingPages, type KnittingPdfPayload} from './knitting'

const navy: PaletteColor = {id: 1, code: 'Y01', name: 'Navy', hex: '#1B3B6F', symbol: '●'}
const gold: PaletteColor = {id: 2, code: 'Y02', name: 'Gold', hex: '#AA7F2E', symbol: '★'}

describe('knitting PDF mode', () => {
	it('draws RS/WS arrows for flat knitting and omits WS arrows in the round', () => {
		const grid: MosaicGrid = Array.from({length: 12}, () => Array(12).fill(navy))
		const basePayload: KnittingPdfPayload = {
			stitchesPer10Cm: 22,
			rowsPer10Cm: 28,
			construction: 'flat',
			codes: {[navy.id]: 'A'},
			yarn: [],
			rows: [],
		}

		const flatSpy = createModeSpy()
		renderKnittingChart(flatSpy.doc, grid, 15, 20, 5, basePayload, 'helvetica')
		expect(flatSpy.texts.map((t) => t.text)).toEqual(expect.arrayContaining(['1', '10', '12', '←', '→']))

		const roundSpy = createModeSpy()
		renderKnittingChart(roundSpy.doc, grid, 15, 20, 5, {...basePayload, construction: 'round'}, 'helvetica')
		expect(roundSpy.texts.filter((t) => t.text === '←')).toHaveLength(12)
		expect(roundSpy.texts.some((t) => t.text === '→')).toBe(false)
	})

	it('puts written rows before the yarn table and annotates duplicate-stitch candidates', () => {
		const {ctx, texts, addedPages} = createModeSpy()

		renderKnittingSupportingPages(ctx, {
			stitchesPer10Cm: 22,
			rowsPer10Cm: 28,
			construction: 'flat',
			codes: {[navy.id]: 'A', [gold.id]: 'B'},
			yarn: [
				{colour: navy, code: 'A', stitches: 3, metres: 0.1, balls: 1},
				{colour: gold, code: 'B', stitches: 1, metres: 0.1, balls: 1},
			],
			rows: [{rowNumber: 1, side: 'RS', direction: 'rtl', summary: '1B, 3A', maxFloat: 6}],
			duplicateStitchIds: [gold.id],
		})

		expect(addedPages).toEqual(['Test Pattern — Row-by-row instructions', 'Test Pattern — Materials'])
		expect(texts.some((t) => t.text.includes('maximum float 6 stitches'))).toBe(true)
		expect(texts.some((t) => t.text.includes('[Y02] Gold (duplicate stitch)'))).toBe(true)
	})
})
