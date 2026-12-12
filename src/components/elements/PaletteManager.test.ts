import {mount} from '@vue/test-utils'
import {describe, expect, it} from 'vitest'
import PaletteManager from './PaletteManager.vue'
import {PRESET_PALETTES} from '../../data/presetPalettes'

describe('PaletteManager', () => {
	it('groups presets into optgroups and disables extraction until an image is loaded', async() => {
		const wrapper = mount(PaletteManager, {
			props: {
				palette: [{id: 1, name: 'White', hex: '#FFFFFF', symbol: '○'}],
				hasImage: false,
				useDithering: true,
				minColorCount: 1,
			},
		})

		expect(wrapper.findAll('optgroup').length).toBeGreaterThanOrEqual(4)

		const extractBtn = wrapper.findAll('button').find((b) => b.text().includes('Extract'))
		expect(extractBtn?.attributes('disabled')).toBeDefined()

		await wrapper.find('select').setValue(PRESET_PALETTES[1].id)
		const loadBtn = wrapper.findAll('button').find((b) => b.text() === 'Load Preset')
		await loadBtn?.trigger('click')

		expect(wrapper.emitted('load-preset')?.[0]?.[0]).toEqual(PRESET_PALETTES[1])
	})

	it('toggles Floyd-Steinberg dithering and notifies the parent to reprocess', async() => {
		const wrapper = mount(PaletteManager, {
			props: {
				palette: [{id: 1, name: 'White', hex: '#FFFFFF', symbol: '○'}],
				hasImage: true,
				useDithering: true,
				minColorCount: 1,
			},
		})

		// Assumes the dithering checkbox is the only checkbox inside PaletteManager
		const ditheringToggle = wrapper.get('input[type="checkbox"]')
		await ditheringToggle.setValue(false)

		expect(wrapper.emitted('update:useDithering')?.[0]).toEqual([false])
		expect(wrapper.emitted('update-settings')).toHaveLength(1)
	})

	it('emits custom colour details, resets name and code, and removes swatches', async() => {
		const wrapper = mount(PaletteManager, {
			props: {
				palette: [
					{id: 1, name: 'White', hex: '#FFFFFF', symbol: '○'},
					{id: 2, name: 'Black', hex: '#111111', symbol: '■'},
				],
				hasImage: true,
				useDithering: true,
				minColorCount: 1,
			},
		})

		const form = wrapper.get('form')
		const codeInput = form.get('input[placeholder*="Code"]')
		const nameInput = form.get('input[placeholder*="name"]')
		const hexInput = form.get('input[type="color"]')
		const symbolInput = form.get('input[maxlength="1"]')

		await codeInput.setValue('DMC 666')
		await nameInput.setValue('Bright Red')
		await hexInput.setValue('#e31d42')
		await symbolInput.setValue('!')
		await form.trigger('submit')

		expect(wrapper.emitted('add-color')?.[0]).toEqual(['Bright Red', '#e31d42', '!', 'DMC 666'])
		expect((nameInput.element as HTMLInputElement).value).toBe('')
		expect((codeInput.element as HTMLInputElement).value).toBe('')

		await wrapper.get('button.remove-btn').trigger('click')
		expect(wrapper.emitted('remove-color')?.[0]).toEqual([1])
	})

	it('rejects whitespace-only names and forwards blank symbols for fallback handling', async() => {
		const wrapper = mount(PaletteManager, {
			props: {
				palette: [{id: 1, name: 'White', hex: '#FFFFFF', symbol: '○'}],
				hasImage: true,
				useDithering: true,
				minColorCount: 1,
			},
		})

		const form = wrapper.get('form')
		const nameInput = form.get('input[placeholder*="name"]')
		const symbolInput = form.get('input[maxlength="1"]')

		await nameInput.setValue('   ')
		await form.trigger('submit')
		expect(wrapper.emitted('add-color')).toBeUndefined()

		await nameInput.setValue('Seafoam')
		await symbolInput.setValue('')
		await form.trigger('submit')

		expect(wrapper.emitted('add-color')?.[0]).toEqual(['Seafoam', '#FF6600', '', ''])
	})
})
