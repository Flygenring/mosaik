import {describe, expect, it} from 'vitest'
import {PRESET_PALETTES} from './presetPalettes'

describe('PRESET_PALETTES', () => {
	it('has unique preset IDs and valid colour definitions', () => {
		const ids = PRESET_PALETTES.map((p) => p.id)
		expect(new Set(ids).size).toBe(ids.length)

		for(const preset of PRESET_PALETTES) {
			expect(preset.colors.length).toBeGreaterThanOrEqual(4)

			const symbols = new Set<string>()
			for(const color of preset.colors) {
				expect(color.hex).toMatch(/^#[0-9A-Fa-f]{6}$/)
				expect(color.name.trim().length).toBeGreaterThan(0)
				expect(color.symbol.trim().length).toBeGreaterThan(0)
				expect(symbols.has(color.symbol)).toBe(false)
				symbols.add(color.symbol)
			}
		}
	})
})
