import type {MosaicGrid, PaletteColor} from '../types/mosaic'
import {findClosestColor, hexToRgb} from './colorMath'

/**
 * Remaps colours used fewer than `minCount` times to the nearest kept colour.
 * Leaves `palette` untouched and always keeps at least the most frequent colour.
 */
export function pruneRareColours(grid: MosaicGrid, minCount: number): MosaicGrid {
	if(minCount <= 1 || grid.length === 0) return grid

	const counts = new Map<number, {colour: PaletteColor; count: number}>()
	for(const row of grid) {
		for(const cell of row) {
			const entry = counts.get(cell.id)
			if(entry) {
				entry.count += 1
			} else {
				counts.set(cell.id, {colour: cell, count: 1})
			}
		}
	}

	const ranked = Array.from(counts.values()).sort((a, b) => b.count - a.count)
	if(ranked.length <= 1) return grid

	let kept = ranked.filter((entry) => entry.count >= minCount).map((entry) => entry.colour)
	if(kept.length === 0) {
		kept = [ranked[0].colour]
	}
	if(kept.length === ranked.length) return grid

	const keptIds = new Set(kept.map((c) => c.id))
	const remap = new Map<number, PaletteColor>()

	for(const {colour} of ranked) {
		if(keptIds.has(colour.id)) continue
		const {r, g, b} = hexToRgb(colour.hex)
		remap.set(colour.id, findClosestColor(r, g, b, kept))
	}

	return grid.map((row) => row.map((cell) => remap.get(cell.id) ?? cell))
}
