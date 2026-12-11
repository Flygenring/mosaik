import {mount} from '@vue/test-utils'
import {describe, expect, it} from 'vitest'
import DotsTemplateView from './DotsTemplateView.vue'
import type {PaletteColor} from '../types/mosaic'

const azure: PaletteColor = {id: 1, code: 'DOTS 322', name: 'Medium Azure', hex: '#68C3E2', symbol: '●'}

describe('DotsTemplateView', () => {
	it('updates total tile count when 2x2 merging is toggled and switches 1x1 shapes via pills', async() => {
		const wrapper = mount(DotsTemplateView, {
			props: {
				grid: [
					[azure, azure],
					[azure, azure],
				],
			},
		})

		expect(wrapper.text()).toContain('1 Tiles Total')

		// Disable 2×2 Round and 1×1 Quarter-Circle so base 1×1 tiles are used
		const checkboxes = wrapper.findAll('input[type="checkbox"]')
		await checkboxes[0].setValue(false)
		await checkboxes[1].setValue(false)

		expect(wrapper.text()).toContain('4 Tiles Total')
		expect(wrapper.text()).toContain('1×1 Square Tile')

		// Switch pill to 1×1 Round
		const roundPill = wrapper.findAll('.pill').find((b) => b.text() === '1×1 Round')
		await roundPill?.trigger('click')
		expect(wrapper.text()).toContain('1×1 Round Tile')
	})
})
