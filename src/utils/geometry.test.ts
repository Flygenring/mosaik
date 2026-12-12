import {describe, expect, it} from 'vitest'
import {
	quarterCircleGeometry,
	squareTileBox,
	tintHexToCss,
	tintHexToRgb,
} from './geometry'

describe('geometry', () => {
	it('matches RGB values between canvas CSS tint and PDF RGB tint', () => {
		const rgb = tintHexToRgb('#68C3E2')
		expect(tintHexToCss('#68C3E2')).toBe(`rgb(${rgb.red}, ${rgb.green}, ${rgb.blue})`)
	})

	it('places the 90-degree corner on the matching quadrant for all four quarter-circles', () => {
		const tl = quarterCircleGeometry(10, 20, 20, 1, '1x1-quarter-top-left')
		const tr = quarterCircleGeometry(10, 20, 20, 1, '1x1-quarter-top-right')
		const bl = quarterCircleGeometry(10, 20, 20, 1, '1x1-quarter-bottom-left')
		const br = quarterCircleGeometry(10, 20, 20, 1, '1x1-quarter-bottom-right')

		expect([tl.cornerOffsetX, tl.cornerOffsetY]).toEqual([1, 1])
		expect([tr.cornerOffsetX, tr.cornerOffsetY]).toEqual([19, 1])
		expect([bl.cornerOffsetX, bl.cornerOffsetY]).toEqual([1, 19])
		expect([br.cornerOffsetX, br.cornerOffsetY]).toEqual([19, 19])
	})

	it('computes symmetric inset box dimensions', () => {
		expect(squareTileBox(0, 0, 20, 0.05)).toEqual({
			x: 1,
			y: 1,
			size: 18,
			cornerRadius: 2.4,
			padding: 1,
		})
	})
})
