import { useEffect, useState } from 'react'
import { useI18n } from '../../i18n/I18nProvider'
import { Icon } from '../../components/Icon'
import { Logo } from '../../components/Logo'
import { HeroVisual } from './HeroVisual'
import { detectTier } from '../../lib/device'
import { prefersReducedMotion } from '../../lib/motion'
import './hero.css'

export function Hero() {
  const { t } = useI18n()
  // Phones hide the big logo (the fixed header carries it). Do not even put the
  // image in the DOM there: a hidden eager image still costs ~31 kB on mobile.
  const [wide, setWide] = useState(() => window.matchMedia('(min-width: 1024px)').matches)
  // Same gate as HeroIntro: when the tunnel is skipped, the workstation keeps
  // its self-running intro instead of waiting for a scroll it may never get.
  const [cinematic] = useState(() => !prefersReducedMotion() && detectTier() !== 'low')
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)')
    const onChange = () => setWide(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  return (
    <section id="hero" className="hero" tabIndex={-1} aria-labelledby="hero-title">
      <div className="hero__bg" aria-hidden="true">
        <div className="hero__grid" />
        <svg className="hero__circuit" viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid slice">
          <path d="M1220 140 H980 l-50 50 H760 l-40 40" />
          <path d="M1220 600 H1040 l-70 -70 H880" />
          <circle cx="720" cy="230" r="4" />
          <circle cx="880" cy="530" r="4" />
        </svg>
        <div className="wall-light" />
        <div className="hero__ledge" />
      </div>

      <div className="container hero__layout">
        <div className="hero__copy">
          {wide && <Logo width={220} className="hero__logo" priority />}
          <p className="eyebrow">
            <span className="pp">++</span>
            <span>{t.hero.eyebrow}</span>
          </p>
          <h1 id="hero-title" className="hero__title">
            <span className="hero__line">
              <span className="hero__line-in">{t.hero.titleA}</span>
            </span>{' '}
            <span className="hero__line">
              <span className="hero__line-in grad-text">{t.hero.titleB}</span>
            </span>
          </h1>
          <p className="hero__lead">{t.hero.lead}</p>
          <div className="hero__ctas">
            <a href="#studio" className="btn btn-primary">
              {t.hero.ctaPrimary}
              <Icon name="arrow-right" size={18} className="icon-nudge" />
            </a>
            <a href="#work" className="btn btn-ghost">
              {t.hero.ctaSecondary}
            </a>
          </div>

          <ul className="hero__lanes">
            <li>
              <a href="#studio" className="lane lane--studio">
                <span className="lane__icon">
                  <Icon name="code" size={18} />
                </span>
                <span className="lane__text">
                  <strong>{t.hero.laneStudio}</strong>
                  <span>{t.hero.laneStudioText}</span>
                </span>
              </a>
            </li>
          </ul>
        </div>

        <HeroVisual deferred={cinematic} />
      </div>
    </section>
  )
}
