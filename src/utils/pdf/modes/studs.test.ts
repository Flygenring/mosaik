import {describe, expect, it} from 'vitest'
import type {MosaicGrid, PaletteColor} from '../../../types/mosaic'
import {createModeSpy} from '../testHelpers'
import {renderStudsChart, renderStudsMaterials} from './studs'

const red: PaletteColor = {id: 1, code: 'ID 21', name: 'Bright Red', hex: '#B40000', symbol: '▲'}
const grid: MosaicGrid = [[red, red]]

describe('studs PDF mode', () => {
	it('draws rounded rectangles for square studs and circles for round studs', () => {
		const squareSpy = createModeSpy()
		renderStudsChart(squareSpy.doc, grid, 15, 20, 5, 'square')
		expect(squareSpy.calls.filter((c) => c === 'roundedRect')).toHaveLength(2)

		const roundSpy = createModeSpy()
		renderStudsChart(roundSpy.doc, grid, 15, 20, 5, 'round')
		expect(roundSpy.calls.filter((c) => c === 'roundedRect')).toHaveLength(0)
		// 2 outer circles + 2 inner stud rings = 4
		expect(roundSpy.calls.filter((c) => c === 'circle')).toHaveLength(4)
	})

	it('titles the materials table according to stud shape', () => {
		const {ctx, texts} = createModeSpy()
		renderStudsMaterials(ctx, [{...red, count: 2, meters: '0.02', skeins: 1}], 'square')
		expect(texts.some((t) => t.text === '1×1 Square Tile Parts List')).toBe(true)
	})
})
