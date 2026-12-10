import {mount} from '@vue/test-utils'
import {describe, expect, it} from 'vitest'
import DotsTemplateView from './DotsTemplateView.vue'
import type {PaletteColor} from '../types/mosaic'

const azure: PaletteColor = {id: 1, code: 'DOTS 322', name: 'Medium Azure', hex: '#68C3E2', symbol: '●'}

describe('DotsTemplateView', () => {
	it('updates total tile count when 2x2 merging is toggled', async() => {
		const wrapper = mount(DotsTemplateView, {
			props: {
				grid: [
					[azure, azure],
					[azure, azure],
				],
			},
		})

		expect(wrapper.text()).toContain('1 Tiles Total')

		const checkboxes = wrapper.findAll('input[type="checkbox"]')
		await checkboxes[1].setValue(false) // Turn off 2x2 merging

		expect(wrapper.text()).toContain('4 Tiles Total')
	})
})
