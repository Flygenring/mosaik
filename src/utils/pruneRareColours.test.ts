import {describe, expect, it} from 'vitest'
import type {MosaicGrid, PaletteColor} from '../types/mosaic'
import {pruneRareColours} from './pruneRareColours'

const black: PaletteColor = {id: 1, name: 'Black', hex: '#111111', symbol: '■'}
const darkGrey: PaletteColor = {id: 2, name: 'Dark Grey', hex: '#333333', symbol: '▦'}
const white: PaletteColor = {id: 3, name: 'White', hex: '#FFFFFF', symbol: '○'}

describe('pruneRareColours', () => {
	it('remaps stray colours to the nearest kept colour', () => {
		const grid: MosaicGrid = [
			[black, black, black, white],
			[black, darkGrey, white, white],
		]

		// Counts: black = 4, white = 3, darkGrey = 1
		const pruned = pruneRareColours(grid, 2)

		expect(pruned[1][1]).toEqual(black)
		expect(pruned.flat().some((c) => c.id === darkGrey.id)).toBe(false)
	})

	it('keeps the most frequent colour when every colour falls below the threshold', () => {
		const grid: MosaicGrid = [
			[black, black, white],
		]

		const pruned = pruneRareColours(grid, 10)

		expect(pruned.flat()).toEqual([black, black, black])
	})
})
