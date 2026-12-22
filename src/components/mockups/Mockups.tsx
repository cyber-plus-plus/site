/**
 * Device mock-ups drawn with HTML/CSS (no images, no WebGL): crisp at any
 * size, theme-aware, language-aware and very cheap. Children animate in when
 * the parent gets `.is-active` (see mockups.css).
 */
import type { CSSProperties } from 'react'
import { useI18n } from '../../i18n/I18nProvider'
import type { ShowcaseKind } from '../../config/services'
import './mockups.css'

function Plus({ className = '' }: { className?: string }) {
  return <span className={`mk-plus ${className}`} aria-hidden="true" />
}

function BrowserChrome({ url }: { url: string }) {
  return (
    <div className="mk-chrome" aria-hidden="true">
      <span className="mk-dots">
        <i />
        <i />
        <i />
      </span>
      <span className="mk-url mono">{url}</span>
    </div>
  )
}

export function BrowserMock() {
  const { t } = useI18n()
  const m = t.studio.mock
  return (
    <div className="mk mk-browser">
      <BrowserChrome url="your-business.dz" />
      <div className="mk-site">
        <div className="mk-nav mk-s" style={{ '--s': 0 } as CSSProperties}>
          <span className="mk-brand" />
          <span className="mk-links">
            <span>{m.home}</span>
            <span>{m.services}</span>
            <span>{m.contact}</span>
          </span>
        </div>
        <div className="mk-hero">
          <div className="mk-hero__text">
            <strong className="mk-s" style={{ '--s': 1 } as CSSProperties}>
              {m.heroLine}
            </strong>
            <span className="mk-s mk-muted" style={{ '--s': 2 } as CSSProperties}>
              {m.heroSub}
            </span>
            <span className="mk-btn mk-s" style={{ '--s': 3 } as CSSProperties}>
              {m.button}
            </span>
          </div>
          <div className="mk-hero__art mk-s" style={{ '--s': 2 } as CSSProperties}>
            <Plus />
            <Plus className="mk-plus--sm" />
          </div>
        </div>
        <div className="mk-cards">
          {[0, 1, 2].map((i) => (
            <div key={i} className="mk-card mk-s" style={{ '--s': 4 + i } as CSSProperties}>
              <span className={`mk-ico ${i === 1 ? 'mk-ico--blue' : ''}`} />
              <span className="mk-bar" />
              <span className="mk-bar mk-bar--short" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function StoreMock() {
  const { t } = useI18n()
  const m = t.studio.mock
  const products = [
    { hue: 'a', price: '2 400' },
    { hue: 'b', price: '5 900' },
    { hue: 'c', price: '1 250' },
  ]
  return (
    <div className="mk mk-browser mk-store">
      <BrowserChrome url="shop.your-business.dz" />
      <div className="mk-site">
        <div className="mk-nav mk-s" style={{ '--s': 0 } as CSSProperties}>
          <span className="mk-brand" />
          <span className="mk-links">
            <span>{m.shop}</span>
            <span>{m.newArrivals}</span>
          </span>
          <span className="mk-cart">
            {m.cart}
            <b className="mk-cart__count">3</b>
          </span>
        </div>
        <div className="mk-products">
          {products.map((p, i) => (
            <div key={p.hue} className="mk-product mk-s" style={{ '--s': 1 + i } as CSSProperties}>
              <div className={`mk-product__img mk-product__img--${p.hue}`}>
                <span />
              </div>
              <span className="mk-bar" />
              <span className="mk-price mono">
                {p.price} <small>DA</small>
              </span>
              <span className="mk-btn mk-btn--sm">{m.addToCart}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function PhoneMock() {
  const { t } = useI18n()
  const m = t.studio.mock
  return (
    <div className="mk-phones">
      <div className="mk mk-phone mk-phone--back" aria-hidden="true">
        <div className="mk-phone__screen">
          <div className="mk-phone__map" />
          <span className="mk-bar" />
          <span className="mk-bar mk-bar--short" />
        </div>
      </div>
      <div className="mk mk-phone">
        <div className="mk-phone__screen">
          <div className="mk-phone__status" />
          <span className="mk-muted mk-s" style={{ '--s': 0 } as CSSProperties}>
            {m.welcome}
          </span>
          <div className="mk-phone__card mk-s" style={{ '--s': 1 } as CSSProperties}>
            <span>{m.orders}</span>
            <strong className="mono">128</strong>
            <Plus className="mk-plus--card" />
          </div>
          <div className="mk-phone__chips mk-s" style={{ '--s': 2 } as CSSProperties}>
            <i className="on" />
            <i />
            <i />
          </div>
          {[0, 1, 2].map((i) => (
            <div key={i} className="mk-phone__row mk-s" style={{ '--s': 3 + i } as CSSProperties}>
              <span className={`mk-ico ${i % 2 ? 'mk-ico--blue' : ''}`} />
              <span className="mk-phone__lines">
                <span className="mk-bar" />
                <span className="mk-bar mk-bar--short" />
              </span>
            </div>
          ))}
          <div className="mk-phone__tabs">
            <i className="on" />
            <i />
            <i />
            <i />
          </div>
        </div>
      </div>
    </div>
  )
}

export function DesktopMock() {
  const { t } = useI18n()
  const m = t.studio.mock
  const bars = [42, 64, 50, 78, 58, 90, 72]
  return (
    <div className="mk mk-desktop">
      <div className="mk-win-bar" aria-hidden="true">
        <span className="mk-win-title mono">Business Manager</span>
        <span className="mk-win-ctrl">
          <i />
          <i />
          <i />
        </span>
      </div>
      <div className="mk-app">
        <aside className="mk-side">
          <span className="mk-brand" />
          {[m.sales, m.stock, m.clients, m.orders].map((l, i) => (
            <span key={l} className={`mk-side__item ${i === 0 ? 'on' : ''}`}>
              {l}
            </span>
          ))}
        </aside>
        <div className="mk-dash">
          <div className="mk-stats">
            {[
              { l: m.revenue, v: '84 200' },
              { l: m.orders, v: '312' },
              { l: m.clients, v: '96' },
            ].map((s, i) => (
              <div key={s.l} className="mk-stat mk-s" style={{ '--s': i } as CSSProperties}>
                <span className="mk-muted">{s.l}</span>
                <strong className="mono">{s.v}</strong>
              </div>
            ))}
          </div>
          <div className="mk-chart mk-s" style={{ '--s': 3 } as CSSProperties}>
            <span className="mk-muted">{m.today}</span>
            <div className="mk-chart__bars">
              {bars.map((h, i) => (
                <i key={i} style={{ '--h': h / 100, '--i': i } as CSSProperties} />
              ))}
            </div>
          </div>
          <div className="mk-table mk-s" style={{ '--s': 4 } as CSSProperties}>
            {[0, 1, 2].map((r) => (
              <div key={r} className="mk-table__row">
                <span className="mk-bar" />
                <span className="mk-bar mk-bar--short" />
                <span className={`mk-pill ${r === 1 ? 'mk-pill--blue' : ''}`} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export function TerminalMock() {
  const { t } = useI18n()
  const m = t.studio.mock
  const lines: Array<Array<[string, string]>> = [
    [
      ['k', 'const '],
      ['v', 'app '],
      ['p', '= '],
      ['f', 'createApp'],
      ['p', '({ '],
      ['v', 'name'],
      ['p', ': '],
      ['s', "'your-business'"],
      ['p', ' })'],
    ],
    [
      ['v', 'app'],
      ['p', '.'],
      ['f', 'use'],
      ['p', '('],
      ['v', 'orders'],
      ['p', ', '],
      ['v', 'stock'],
      ['p', ', '],
      ['v', 'invoices'],
      ['p', ')'],
    ],
    [
      ['k', 'await '],
      ['v', 'app'],
      ['p', '.'],
      ['f', 'automate'],
      ['p', '('],
      ['s', "'daily-report'"],
      ['p', ')'],
    ],
    [
      ['v', 'version'],
      ['p', '++ '],
      ['c', '// always improving'],
    ],
  ]
  return (
    <div className="mk mk-term" dir="ltr">
      <div className="mk-win-bar" aria-hidden="true">
        <span className="mk-dots">
          <i />
          <i />
          <i />
        </span>
        <span className="mk-win-title mono">solution.ts</span>
      </div>
      <pre className="mk-code mono" aria-hidden="true">
        {lines.map((line, i) => (
          <span key={i} className="mk-code__line mk-s" style={{ '--s': i } as CSSProperties}>
            <span className="mk-code__no">{i + 1}</span>
            {line.map(([cls, txt], j) => (
              <span key={j} className={`tk-${cls}`}>
                {txt}
              </span>
            ))}
          </span>
        ))}
      </pre>
      <div className="mk-console mono" aria-hidden="true">
        <span className="mk-s" style={{ '--s': 5 } as CSSProperties}>
          <b className="ok">✓</b> {m.build}
        </span>
        <span className="mk-s" style={{ '--s': 6 } as CSSProperties}>
          <b className="ok">✓</b> {m.deploy} <span className="mk-caret" />
        </span>
      </div>
    </div>
  )
}

export function Showcase({ kind }: { kind: ShowcaseKind }) {
  switch (kind) {
    case 'browser':
      return <BrowserMock />
    case 'store':
      return <StoreMock />
    case 'phone':
      return <PhoneMock />
    case 'desktop':
      return <DesktopMock />
    case 'terminal':
      return <TerminalMock />
  }
}
