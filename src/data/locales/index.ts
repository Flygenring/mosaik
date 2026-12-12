import type {TranslationDictionary, TranslationKey} from '../../types/i18n'
import {da} from './da'
import {en} from './en'

export type {TranslationDictionary, TranslationKey}

export const LOCALES = {
	da: {label: 'DA', name: 'Dansk', dateLocale: 'da-DK', messages: da},
	en: {label: 'EN', name: 'English', dateLocale: 'en-GB', messages: en},
} as const satisfies Record<string, {label: string; name: string; dateLocale: string; messages: TranslationDictionary}>

export type Locale = keyof typeof LOCALES;

export const SUPPORTED_LOCALES = Object.keys(LOCALES) as Locale[]
