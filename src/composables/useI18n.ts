import {computed, ref} from 'vue'
import {LOCALES, SUPPORTED_LOCALES, type Locale} from '../data/locales'
import type {AboutListKey, TranslationKey} from '../types/i18n'

export type {AboutListKey, Locale, TranslationKey}

const STORAGE_KEY = 'mosaik-locale'

function isSupportedLocale(value: string | null | undefined): value is Locale {
	return Boolean(value && value in LOCALES)
}

function detectInitialLocale(): Locale {
	if(typeof window === 'undefined') return 'en'

	const saved = window.localStorage.getItem(STORAGE_KEY)
	if(isSupportedLocale(saved)) return saved

	const browserLanguage = window.navigator.language?.toLowerCase().split('-')[0]
	return isSupportedLocale(browserLanguage) ? browserLanguage : 'en'
}

const currentLocale = ref<Locale>(detectInitialLocale())

export function t(key: TranslationKey, params?: Record<string, string | number>): string {
	const dict = LOCALES[currentLocale.value]?.messages ?? LOCALES.en.messages
	let template: string = dict[key] ?? LOCALES.en.messages[key] ?? key

	if(params) {
		for(const [key, value] of Object.entries(params)) {
			template = template.split(`{${key}}`).join(String(value))
		}
	}
	return template
}
export function tl(key: AboutListKey): readonly string[] {
	const dict = LOCALES[currentLocale.value]?.messages ?? LOCALES.en.messages;
	return dict[key] ?? LOCALES.en.messages[key] ?? [];
}

export function useI18n() {
	const locale = computed({
		get: () => currentLocale.value,
		set: (nextLocale: Locale) => {
			currentLocale.value = nextLocale
			if(typeof window !== 'undefined') {
				window.localStorage.setItem(STORAGE_KEY, nextLocale)
			}
			if(typeof document !== 'undefined') {
				document.documentElement.lang = nextLocale
			}
		},
	})

	return {
		locale,
		locales: SUPPORTED_LOCALES,
		dateLocale: computed(() => LOCALES[currentLocale.value].dateLocale),
		t,
		tl,
	}
}
