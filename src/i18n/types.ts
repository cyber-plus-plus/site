export const LOCALES = ['ar', 'fr', 'en'] as const
export type Locale = (typeof LOCALES)[number]

/** A piece of text in every supported language. Used by all config data. */
export type LocalizedText = Record<Locale, string>

export const LOCALE_META: Record<Locale, { label: string; short: string; dir: 'rtl' | 'ltr'; htmlLang: string }> = {
  ar: { label: 'العربية', short: 'ع', dir: 'rtl', htmlLang: 'ar-DZ' },
  fr: { label: 'Français', short: 'FR', dir: 'ltr', htmlLang: 'fr-DZ' },
  en: { label: 'English', short: 'EN', dir: 'ltr', htmlLang: 'en' },
}

export const DEFAULT_LOCALE: Locale = 'fr'
