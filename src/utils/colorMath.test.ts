import {describe, expect, it} from 'vitest'
import type {PaletteColor} from '../types/mosaic'
import {clampByte, findClosestColor, hexToRgb, rgbToHex} from './colorMath'

const palette: PaletteColor[] = [
	{id: 1, name: 'White', hex: '#FFFFFF', symbol: '○'},
	{id: 2, name: 'Black', hex: '#000000', symbol: '■'},
	{id: 3, name: 'Red', hex: '#FF0000', symbol: '▲'},
	{id: 4, name: 'Green', hex: '#00FF00', symbol: '♣'},
]

describe('colorMath', () => {
	it('round-trips hex and RGB and clamps out-of-range channel values', () => {
		expect(hexToRgb('#1a2b3c')).toEqual({r: 26, g: 43, b: 60})
		expect(rgbToHex(-10, 127.6, 999)).toBe('#0080FF')
		expect(clampByte(-1)).toBe(0)
		expect(clampByte(255.9)).toBe(255)
	})

	it('weights green higher than red when distances tie', () => {
		// Midpoint (128, 128, 0): red diff^2 = 127^2 + 128^2, green diff^2 = 128^2 + 127^2
		// Higher green weight (0.59 vs 0.30) pulls this toward green
		const matched = findClosestColor(128, 128, 0, palette)
		expect(matched.name).toBe('Green')
	})
})
