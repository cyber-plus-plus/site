import { useI18n } from '../i18n/I18nProvider'
import { LOCALES, LOCALE_META } from '../i18n/types'
import { useTheme } from '../theme/ThemeProvider'
import { Icon } from './Icon'
import './controls.css'

export function LanguageSwitcher({ className = '' }: { className?: string }) {
  const { locale, setLocale, t } = useI18n()
  return (
    <div className={`lang-switch ${className}`} role="group" aria-label={t.controls.language}>
      {LOCALES.map((l) => {
        const meta = LOCALE_META[l]
        const active = l === locale
        return (
          <button
            key={l}
            type="button"
            className="lang-switch__btn"
            aria-pressed={active}
            lang={meta.htmlLang}
            title={meta.label}
            onClick={() => setLocale(l)}
          >
            <span aria-hidden="true" className={l === 'ar' ? 'lang-switch__ar' : undefined}>
              {meta.short}
            </span>
            <span className="visually-hidden">{meta.label}</span>
          </button>
        )
      })}
    </div>
  )
}

/** Full-label variant (mobile menu, footer). */
export function LanguageList({ className = '' }: { className?: string }) {
  const { locale, setLocale, t } = useI18n()
  return (
    <div className={`lang-list ${className}`} role="group" aria-label={t.controls.language}>
      {LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          className="lang-list__btn"
          aria-pressed={l === locale}
          lang={LOCALE_META[l].htmlLang}
          onClick={() => setLocale(l)}
        >
          {LOCALE_META[l].label}
        </button>
      ))}
    </div>
  )
}

export function ThemeToggle({ className = '' }: { className?: string }) {
  const { theme, toggle } = useTheme()
  const { t } = useI18n()
  const label = theme === 'dark' ? t.controls.toLight : t.controls.toDark
  return (
    <button
      type="button"
      className={`icon-btn theme-toggle ${className}`}
      aria-label={label}
      title={label}
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect()
        toggle({ x: r.left + r.width / 2, y: r.top + r.height / 2 })
      }}
    >
      <span className="theme-toggle__icons" data-theme-icon={theme}>
        <Icon name="sun" size={19} className="theme-toggle__sun" />
        <Icon name="moon" size={18} className="theme-toggle__moon" />
      </span>
    </button>
  )
}
