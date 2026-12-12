import {beforeEach} from 'vitest'
import {useI18n} from '../composables/useI18n'

beforeEach(() => {
	window.localStorage.clear()
	const {locale} = useI18n()
	locale.value = 'en'
})