import {mount} from '@vue/test-utils'
import {describe, expect, it} from 'vitest'
import {useI18n} from '../../composables/useI18n'
import AboutView from './About.vue'

describe('AboutView', () => {
	it('renders formatted steps and tips with strong, code, and linebreaks', () => {
		const {locale} = useI18n()
		locale.value = 'en'

		const wrapper = mount(AboutView)

		expect(wrapper.get('h2').text()).toBe('About mosaik')
		expect(wrapper.findAll('ol li').length).toBeGreaterThan(0)
		expect(wrapper.findAll('ul li').length).toBeGreaterThan(0)
		expect(wrapper.findAll('strong').length).toBeGreaterThan(0)
		expect(wrapper.findAll('code').length).toBeGreaterThan(0)
		expect(wrapper.findAll('br').length).toBeGreaterThan(0)
	})

	it('updates displayed language reactively when locale changes', async() => {
		const {locale} = useI18n()
		locale.value = 'en'

		const wrapper = mount(AboutView)
		expect(wrapper.get('h2').text()).toBe('About mosaik')

		locale.value = 'da'
		await wrapper.vm.$nextTick()

		expect(wrapper.get('h2').text()).toBe('Om mosaik')
		expect(wrapper.get('button').text()).toBe('Tilbage til editor')
	})

	it('emits close when the back button is clicked', async() => {
		const wrapper = mount(AboutView)

		await wrapper.get('button').trigger('click')

		expect(wrapper.emitted('close')).toHaveLength(1)
	})
})
