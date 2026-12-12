import {describe, expect, it} from 'vitest'
import {LOCALES} from '../data/locales'
import {t, tl, useI18n} from './useI18n'

describe('useI18n', () => {
	it('interpolates parameters and switches between English and Danish', () => {
		const {locale, dateLocale} = useI18n()

		locale.value = 'en'
		expect(dateLocale.value).toBe('en-GB')
		expect(t('mosaic.dimensions', {columns: 10, rows: 20})).toBe(
			'Dimensions: 10 × 20 tiles'
		)

		locale.value = 'da'
		expect(dateLocale.value).toBe('da-DK')
		expect(window.localStorage.getItem('mosaik-locale')).toBe('da')
		expect(t('mosaic.dimensions', {columns: 10, rows: 20})).toBe(
			'Dimensioner: 10 × 20 felter'
		)
	})

	it('returns translated lists for about steps and tips', () => {
		const {locale} = useI18n()

		locale.value = 'en'
		expect(tl('about.steps')).toHaveLength(LOCALES.en.messages['about.steps'].length)

		locale.value = 'da'
		expect(tl('about.tips')).toHaveLength(LOCALES.da.messages['about.tips'].length)
	})

	it('keeps identical list lengths across all registered locales', () => {
		const englishSteps = LOCALES.en.messages['about.steps'].length
		const englishTips = LOCALES.en.messages['about.tips'].length

		for(const entry of Object.values(LOCALES)) {
			expect(entry.messages['about.steps']).toHaveLength(englishSteps)
			expect(entry.messages['about.tips']).toHaveLength(englishTips)
		}
	})
})
