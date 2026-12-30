import { useEffect, useState } from 'react'
import { useI18n } from './i18n/I18nProvider'
import { detectTier } from './lib/device'
import { prefersReducedMotion } from './lib/motion'
import { useRevealObserver } from './lib/useReveal'
import { Header } from './components/Header'
import { Pieces } from './components/Pieces'
import { HeroIntro } from './sections/hero/HeroIntro'
import { Hero } from './sections/hero/Hero'
import { Studio } from './sections/studio/Studio'
import { Work } from './sections/work/Work'
import { Why } from './sections/why/Why'
import { Contact } from './sections/contact/Contact'
import { Footer } from './sections/footer/Footer'

export default function App() {
  const { t } = useI18n()
  // Mobile-first paint budget: the hero renders alone, then the below-the-fold
  // sections arrive on the next frame. The first paint never waits on the full
  // page, so the hero image and copy are on screen sooner on a phone.
  const [contentReady, setContentReady] = useState(false)
  // same gate as the opening: the pixel walls exist only where they can move
  const [live] = useState(() => !prefersReducedMotion() && detectTier() !== 'low')
  useEffect(() => {
    const id = requestAnimationFrame(() => setContentReady(true))
    return () => cancelAnimationFrame(id)
  }, [])
  // A deep link (#contact, #work…) can only be resolved once the deferred
  // sections are in the DOM. Without this the page stays at the top.
  useEffect(() => {
    if (!contentReady) return
    const id = decodeURIComponent(window.location.hash.slice(1))
    if (!id) return
    const target = document.getElementById(id)
    if (!target) return
    const raf = requestAnimationFrame(() => target.scrollIntoView({ block: 'start' }))
    return () => cancelAnimationFrame(raf)
  }, [contentReady])
  useRevealObserver([contentReady])

  return (
    <>
      <a className="skip-link" href="#hero">
        {t.nav.skip}
      </a>
      <div className="scroll-progress" aria-hidden="true" />
      <div id="top-sentinel" aria-hidden="true" style={{ position: 'absolute', top: 0, insetInlineStart: 0, height: 80, width: 1, pointerEvents: 'none' }} />
      <Header contentReady={contentReady} />
      <main id="main" tabIndex={-1}>
        <HeroIntro />
        <Hero />
        {contentReady && (
          <>
            <Studio />
            {live && <div className="flip" data-flip aria-hidden="true" />}
            <Work />
            {live && <div className="flip" data-flip aria-hidden="true" />}
            <Why />
            {live && <div className="flip" data-flip aria-hidden="true" />}
            <Contact />
          </>
        )}
      </main>
      {contentReady && <Footer />}
      {contentReady && live && <Pieces />}
    </>
  )
}
