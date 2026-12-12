import {mount} from '@vue/test-utils'
import {describe, expect, it} from 'vitest'
import DotsView from './Dots.vue'
import type {PaletteColor} from '../../types/mosaic'

const azure: PaletteColor = {id: 1, code: 'DOTS 322', name: 'Medium Azure', hex: '#68C3E2', symbol: '●'}

describe('DotsView', () => {
	it('toggles 2x2 round, 1x2 rectangle, and 1x1 base tile pills', async() => {
		const wrapper = mount(DotsView, {
			props: {
				grid: [
					[azure, azure],
					[azure, azure],
				],
			},
		})

		// Starts with a single 2×2 Round tile
		expect(wrapper.text()).toContain('1 Tiles Total')

		// Disable 2×2 Round and 1×1 Quarter-Circle so base 1×1 tiles are used
		const checkboxes = wrapper.findAll('input[type="checkbox"]')

		// Turn off 2×2 Round -> falls back to two 1×2 Rectangle tiles
		await checkboxes[0].setValue(false)
		expect(wrapper.text()).toContain('2 Tiles Total')
		expect(wrapper.text()).toContain('1×2 Rectangle Tile')

		// Turn off 1×2 Rectangle and 1×1 Quarter-Circle -> falls back to four 1×1 Square tiles
		await checkboxes[1].setValue(false)
		await checkboxes[2].setValue(false)
		expect(wrapper.text()).toContain('4 Tiles Total')
		expect(wrapper.text()).toContain('1×1 Square Tile')

		// Switch pill to 1×1 Round
		const roundPill = wrapper.findAll('.pill').find((b) => b.text() === '1×1 Round')
		await roundPill?.trigger('click')
		expect(wrapper.text()).toContain('1×1 Round Tile')
	})
})
