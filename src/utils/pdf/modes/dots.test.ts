import {describe, expect, it} from 'vitest'
import type {DotsTilePlacement, MosaicGrid, PaletteColor} from '../../../types/mosaic'
import {createModeSpy} from '../testHelpers'
import {renderDotsChart, renderDotsMaterials} from './dots'

const azure: PaletteColor = {id: 1, code: 'DOTS 322', name: 'Azure', hex: '#68C3E2', symbol: '●'}

describe('dots PDF mode', () => {
	it('draws bezier curves via doc.lines for quarter-circle tiles', () => {
		const {doc, calls} = createModeSpy()
		const grid: MosaicGrid = [[azure, azure]]
		const placements: DotsTilePlacement[] = [
			{x: 0, y: 0, size: 1, shape: '1x1-quarter-bottom-right', color: azure},
			{x: 1, y: 0, size: 1, shape: '1x1-quarter-top-left', color: azure},
		]

		renderDotsChart(doc, grid, placements, 15, 20, 5)
		expect(calls.filter((c) => c === 'lines')).toHaveLength(2)
	})

	it('keeps an empty parts list to one materials page', () => {
		const {ctx, addedPages} = createModeSpy()
		renderDotsMaterials(ctx, [])
		expect(addedPages).toEqual(['Test Pattern — Materials'])
	})
})
