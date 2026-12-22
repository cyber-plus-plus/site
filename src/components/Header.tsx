import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../i18n/I18nProvider'
import { Icon } from './Icon'
import { Logo } from './Logo'
import { LanguageList, LanguageSwitcher, ThemeToggle } from './Controls'
import { NAV_ITEMS } from './nav'
import './header.css'

export function Header({ contentReady = true }: { contentReady?: boolean }) {
  const { t } = useI18n()
  const [scrolled, setScrolled] = useState(false)
  const [active, setActive] = useState<string>('')
  const [open, setOpen] = useState(false)
  const menuBtn = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const navTarget = useRef<string | null>(null)

  // "scrolled" state: a 1px sentinel at the top of the page, no scroll handler
  useEffect(() => {
    const sentinel = document.getElementById('top-sentinel')
    if (!sentinel) return
    const io = new IntersectionObserver(([e]) => setScrolled(!e.isIntersecting), { threshold: 0 })
    io.observe(sentinel)
    return () => io.disconnect()
  }, [])

  // active nav item follows the section in the middle of the viewport
  useEffect(() => {
    const sections = NAV_ITEMS.map((n) => document.getElementById(n.id)).filter(Boolean) as HTMLElement[]
    if (!sections.length) return
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(e.target.id)
        })
      },
      { rootMargin: '-45% 0px -50% 0px' },
    )
    sections.forEach((s) => io.observe(s))
    return () => io.disconnect()
  }, [contentReady])

  // mobile menu: Escape closes, body scroll locked, focus managed
  useEffect(() => {
    if (!open) return
    const toggleBtn = menuBtn.current
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    // aria-modal: take the page behind out of reach for AT and keyboard
    const behind = [document.getElementById('main'), document.querySelector<HTMLElement>('.site-footer')]
    behind.forEach((el) => el && (el.inert = true))
    navTarget.current = null
    panel.current?.querySelector<HTMLElement>('a, button')?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
      if (e.key === 'Tab' && panel.current) {
        const f = panel.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')
        const first = f[0]
        const last = f[f.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    const onResize = () => window.innerWidth >= 1024 && setOpen(false)
    document.addEventListener('keydown', onKey)
    window.addEventListener('resize', onResize)
    return () => {
      document.body.style.overflow = prev
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', onResize)
      behind.forEach((el) => el && (el.inert = false))
      // closed by a link → focus the chosen section; otherwise back to the toggle
      const target = navTarget.current ? document.getElementById(navTarget.current) : null
      if (target) {
        if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1')
        target.focus({ preventScroll: true })
      } else {
        toggleBtn?.focus({ preventScroll: true })
      }
    }
  }, [open])

  return (
    <header className={`site-header${scrolled ? ' is-scrolled' : ''}${open ? ' is-open' : ''}`}>
      <div className="container site-header__inner">
        <a href="#top" className="site-header__logo" aria-label={t.nav.home} onClick={() => setOpen(false)}>
          <Logo width={96} alt="" priority />
        </a>

        <nav className="site-nav" aria-label={t.nav.label}>
          <ul>
            {NAV_ITEMS.map((n) => (
              <li key={n.id}>
                <a href={`#${n.id}`} aria-current={active === n.id ? 'true' : undefined}>
                  {t.nav[n.key]}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="site-header__actions">
          <LanguageSwitcher className="hide-sm" />
          <ThemeToggle />
          <a href="#contact" className="btn btn-primary btn-sm hide-md">
            {t.nav.cta}
          </a>
          <button
            ref={menuBtn}
            type="button"
            className="icon-btn menu-toggle"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? t.nav.close : t.nav.menu}
            onClick={() => setOpen((o) => !o)}
          >
            <Icon name={open ? 'x' : 'menu'} size={20} />
          </button>
        </div>
      </div>

      <div
        id="mobile-menu"
        ref={panel}
        className="mobile-menu"
        hidden={!open}
        role="dialog"
        aria-modal="true"
        aria-label={t.nav.menu}
      >
        <nav aria-label={t.nav.label}>
          <ol className="mobile-menu__list">
            {NAV_ITEMS.map((n, i) => (
              <li key={n.id} style={{ ['--i' as string]: i }}>
                <a href={`#${n.id}`} onClick={() => { navTarget.current = n.id; setOpen(false) }} aria-current={active === n.id ? 'true' : undefined}>
                  <span className="mono mobile-menu__idx" aria-hidden="true">
                    0{i + 1}
                  </span>
                  {t.nav[n.key]}
                  <Icon name="arrow-right" size={18} className="icon-flip" />
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <div className="mobile-menu__footer">
          <p className="mobile-menu__label">{t.controls.language}</p>
          <LanguageList />
          <a href="#contact" className="btn btn-primary" onClick={() => { navTarget.current = 'contact'; setOpen(false) }}>
            {t.nav.cta}
          </a>
        </div>
      </div>
    </header>
  )
}
