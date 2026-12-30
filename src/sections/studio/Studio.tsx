import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { useI18n } from '../../i18n/I18nProvider'
import { servicesOf, type Service } from '../../config/services'
import { Icon } from '../../components/Icon'
import { Eyebrow } from '../../components/Eyebrow'
import { Station } from '../../components/station/Station'
import { Showcase } from '../../components/mockups/Mockups'
import { requestService } from '../../lib/serviceRequest'
import { prefersReducedMotion } from '../../lib/motion'
import './studio.css'

/** Subtle 3D tilt that follows the mouse (desktop only, rAF-batched). */
function useTilt<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || prefersReducedMotion() || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    let raf = 0
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      const x = (e.clientX - r.left) / r.width - 0.5
      const y = (e.clientY - r.top) / r.height - 0.5
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        el.style.setProperty('--rx', `${(-y * 6).toFixed(2)}deg`)
        el.style.setProperty('--ry', `${(x * 8).toFixed(2)}deg`)
      })
    }
    const onLeave = () => {
      cancelAnimationFrame(raf)
      el.style.setProperty('--rx', '0deg')
      el.style.setProperty('--ry', '0deg')
    }
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerleave', onLeave)
    return () => {
      cancelAnimationFrame(raf)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerleave', onLeave)
    }
  }, [])
  return ref
}

function Points({ service }: { service: Service }) {
  const { pick } = useI18n()
  if (!service.points?.length) return null
  return (
    <ul className="studio-points">
      {service.points.map((p, i) => (
        <li key={i} className="chip">
          <Icon name="check" size={14} />
          {pick(p)}
        </li>
      ))}
    </ul>
  )
}

export function Studio() {
  const { t, pick } = useI18n()
  const all = servicesOf('digital')
  const featured = all.filter((s) => s.featured && s.showcase)
  const compact = all.filter((s) => !s.featured || !s.showcase)
  const [active, setActive] = useState(0)
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])
  const stageRef = useTilt<HTMLDivElement>()
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!(e.target as HTMLElement).classList.contains('studio-tab__btn')) return
    const n = featured.length
    const rtl = document.documentElement.dir === 'rtl'
    const fwd = rtl ? 'ArrowLeft' : 'ArrowRight'
    const back = rtl ? 'ArrowRight' : 'ArrowLeft'
    let next = -1
    if (e.key === 'ArrowDown' || e.key === fwd) next = (active + 1) % n
    else if (e.key === 'ArrowUp' || e.key === back) next = (active - 1 + n) % n
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = n - 1
    if (next < 0) return
    e.preventDefault()
    setActive(next)
    tabRefs.current[next]?.focus()
  }

  return (
    <section id="studio" className="section studio" aria-labelledby="studio-title">
      <Station sequence="assemble" word={t.studio.eyebrow}>
        <header className="section-head" data-reveal>
          <Eyebrow text={t.studio.eyebrow} />
          <h2 id="studio-title">{t.studio.title}</h2>
          <p className="lead">{t.studio.lead}</p>
        </header>
      </Station>

      <div className="container">
        {/* ── interactive stage: chips + one mock-up on phones, list + stage on desktop ── */}
        <div className="studio-stage" data-reveal>
          <div className="studio-tabs" role="group" aria-label={t.studio.tabsLabel} onKeyDown={onKey}>
            {featured.map((s, i) => {
              const selected = i === active
              return (
                <div key={s.id} className={`studio-tab${selected ? ' is-selected' : ''}`}>
                  <button
                    ref={(el) => {
                      tabRefs.current[i] = el
                    }}
                    type="button"
                    id={`studio-tab-${s.id}`}
                    aria-expanded={selected}
                    aria-controls={`studio-body-${s.id}`}
                    className="studio-tab__btn"
                    onClick={(e) => {
                      setActive(i)
                      // phones: keep the tapped chip fully visible in the scrollable row
                      e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
                    }}
                  >
                    <span className="studio-tab__idx mono" aria-hidden="true">
                      0{i + 1}
                    </span>
                    <span className="studio-tab__icon">
                      <Icon name={s.icon} size={20} />
                    </span>
                    <span className="studio-tab__title">{pick(s.title)}</span>
                  </button>
                  <div className="studio-tab__body" id={`studio-body-${s.id}`} inert={!selected}>
                    <div className="studio-tab__inner">
                      <p>{pick(s.description)}</p>
                      <Points service={s} />
                    </div>
                  </div>
                </div>
              )
            })}
            <button type="button" className="btn btn-primary studio-cta" onClick={() => requestService(featured[active]?.id ?? '')}>
              {t.studio.cta}
              <Icon name="arrow-right" size={18} className="icon-nudge" />
            </button>
          </div>

          <div className="studio-screen" ref={stageRef}>
            <div className="studio-screen__glow" aria-hidden="true" />
            {featured.map((s, i) => (
              <div
                key={s.id}
                aria-hidden="true"
                className={`mk-stage studio-screen__panel studio-screen__panel--${s.showcase}${i === active ? ' is-active' : ''}`}
              >
                <Showcase kind={s.showcase!} />
              </div>
            ))}
          </div>

          {/* phones/tablets: details of the selected service under the mock-up */}
          {featured[active] && (
            <div className="studio-detail" key={featured[active].id}>
              <h3 className="studio-detail__title">{pick(featured[active].title)}</h3>
              <p>{pick(featured[active].description)}</p>
              <Points service={featured[active]} />
              <button type="button" className="btn btn-primary" onClick={() => requestService(featured[active].id)}>
                {t.studio.cta}
                <Icon name="arrow-right" size={18} className="icon-nudge" />
              </button>
            </div>
          )}
        </div>

        {/* ── compact list: every other digital service ──────────────── */}
        {compact.length > 0 && (
          <div className="studio-more">
            <h3 className="studio-more__title" data-reveal>
              {t.studio.more}
            </h3>
            <ul className="studio-more__grid">
              {compact.map((s, i) => (
                <li key={s.id} data-reveal style={{ ['--d' as string]: i }}>
                  <button type="button" className="more-card" onClick={() => requestService(s.id)}>
                    <span className="more-card__icon">
                      <Icon name={s.icon} size={20} />
                    </span>
                    <span className="more-card__text">
                      <strong>{pick(s.title)}</strong>
                      <span>{pick(s.description)}</span>
                    </span>
                    <Icon name="arrow-up-right" size={18} className="more-card__arrow" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  )
}
