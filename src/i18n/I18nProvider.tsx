import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { storage, STORAGE_KEYS } from '../lib/storage'
import { withViewTransition } from '../lib/motion'
import { DEFAULT_LOCALE, LOCALES, LOCALE_META, type Locale, type LocalizedText } from './types'
import en, { type Messages } from './messages/en'
import fr from './messages/fr'
import arRaw from './messages/ar'

/**
 * In Arabic (RTL) text the brand "Cyber++" must stay left-to-right, otherwise
 * the bidi algorithm renders it as "++Cyber". Wrapping it in Unicode
 * LEFT-TO-RIGHT ISOLATE … POP DIRECTIONAL ISOLATE fixes it everywhere —
 * in text nodes, attributes, <title> and canvas — without extra markup.
 */
const BRAND = 'Cyber++'
const ISOLATED_BRAND = `\u2066${BRAND}\u2069`
export function isolateBrand(text: string): string {
  return text.includes(BRAND) ? text.split(BRAND).join(ISOLATED_BRAND) : text
}
function deepIsolate<T>(value: T): T {
  if (typeof value === 'string') return isolateBrand(value) as T
  if (Array.isArray(value)) return value.map(deepIsolate) as T
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, deepIsolate(v)])) as T
  }
  return value
}

const DICTIONARIES: Record<Locale, Messages> = { en, fr, ar: deepIsolate(arRaw) }

interface I18nValue {
  locale: Locale
  dir: 'rtl' | 'ltr'
  t: Messages
  setLocale: (l: Locale) => void
  /** Pick the current-language string from multilingual config data. */
  pick: (text: LocalizedText) => string
}

const I18nContext = createContext<I18nValue | null>(null)

export function isLocale(v: unknown): v is Locale {
  return typeof v === 'string' && (LOCALES as readonly string[]).includes(v)
}

function initialLocale(): Locale {
  // index.html's boot script already resolved ?lang → storage → browser.
  const fromBoot = document.documentElement.dataset.locale
  return isLocale(fromBoot) ? fromBoot : DEFAULT_LOCALE
}

function applyDocumentLocale(locale: Locale, t: Messages) {
  const root = document.documentElement
  const meta = LOCALE_META[locale]
  root.lang = meta.htmlLang
  root.dir = meta.dir
  root.dataset.locale = locale
  document.title = t.meta.title
  document.querySelector('meta[name="description"]')?.setAttribute('content', t.meta.description)
  document.querySelector('meta[property="og:title"]')?.setAttribute('content', t.meta.title)
  document.querySelector('meta[property="og:description"]')?.setAttribute('content', t.meta.description)
  const url = new URL(window.location.href)
  if (url.searchParams.has('lang')) {
    url.searchParams.set('lang', locale)
    window.history.replaceState(window.history.state, '', url)
  }
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale)
  const t = DICTIONARIES[locale]

  useEffect(() => {
    applyDocumentLocale(locale, t)
  }, [locale, t])

  const setLocale = useCallback(
    (next: Locale) => {
      if (next === locale) return
      storage.set(STORAGE_KEYS.locale, next)
      withViewTransition(() => {
        // apply dir synchronously so the new snapshot is laid out correctly
        applyDocumentLocale(next, DICTIONARIES[next])
        setLocaleState(next)
      }, 'vt-locale')
    },
    [locale],
  )

  const value = useMemo<I18nValue>(
    () => ({
      locale,
      dir: LOCALE_META[locale].dir,
      t,
      setLocale,
      pick: (text) => (locale === 'ar' ? isolateBrand(text.ar) : text[locale]),
    }),
    [locale, t, setLocale],
  )

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>')
  return ctx
}
