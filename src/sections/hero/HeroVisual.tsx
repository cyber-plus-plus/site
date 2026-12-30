import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../../i18n/I18nProvider'
import { useTheme } from '../../theme/ThemeProvider'
import { canUpgrade, detectTier, type Tier } from '../../lib/device'
import { Icon } from '../../components/Icon'
import { site } from '../../config/site'
import { prefersReducedMotion } from '../../lib/motion'
import type { WorkstationScene } from '../../three/WorkstationScene'

const BASE_URL = import.meta.env.BASE_URL
const MODEL_URL = `${BASE_URL}models/workstation.glb`

/**
 * Hero centrepiece. Weak devices paint a pre-rendered still (instant, no
 * WebGL). On capable devices the live scene is loaded after the page is idle
 * and performs its own intro on an empty stage; the still only appears if the
 * scene fails.
 */
export function HeroVisual({ deferred = false }: { deferred?: boolean }) {
  const { t } = useI18n()
  const { theme } = useTheme()
  const wrap = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sceneRef = useRef<WorkstationScene | null>(null)
  const themeRef = useRef(theme)
  const [tier, setTier] = useState<Tier>(() => detectTier())
  const [upgradable] = useState(() => tier === 'low' && canUpgrade())
  const [optedIn, setOptedIn] = useState(false)
  const [live, setLive] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (tier === 'low') return
    const el = wrap.current
    const canvas = canvasRef.current
    if (!el || !canvas) return

    let disposed = false
    let inView = true
    // The model's intro should be watched, not guessed at. It starts only once
    // most of the visual is inside the viewport, then runs its full timed
    // sequence from zero.
    let ready = false
    let loaded = false
    const cleanups: Array<() => void> = []

    const start = async () => {
      try {
        const { WorkstationScene } = await import('../../three/WorkstationScene')
        if (disposed) return
        const scene = new WorkstationScene(canvas, {
          tier,
          theme: themeRef.current,
          reducedMotion: prefersReducedMotion(),
          modelUrl: MODEL_URL,
        })
        sceneRef.current = scene
        scene.setVisible(false) // no intro time may pass before it is on screen
        await scene.load()
        if (disposed) return // effect cleanup already disposed the scene
        loaded = true
        scene.setVisible(ready && !document.hidden)
        if (ready) {
          scene.kick()
          setLive(true)
        }

        if (import.meta.env.DEV) {
          ;(window as unknown as { __cyberCapture?: () => string }).__cyberCapture = () => scene.capture()
        }

        // scroll choreography: progress of the hero leaving the viewport
        const hero = el.closest('section') ?? el
        let ticking = false
        const onScroll = () => {
          if (ticking) return
          ticking = true
          requestAnimationFrame(() => {
            ticking = false
            if (!inView) return // no layout reads while the hero is off-screen
            const r = hero.getBoundingClientRect()
            scene.setProgress(-r.top / Math.max(1, r.height))
          })
        }
        onScroll()
        window.addEventListener('scroll', onScroll, { passive: true })
        cleanups.push(() => window.removeEventListener('scroll', onScroll))

        // pointer parallax (desktop only — the scene ignores it otherwise)
        if (tier === 'high') {
          let px = 0
          let py = 0
          let queued = false
          const onMove = (e: PointerEvent) => {
            if (e.pointerType !== 'mouse') return
            px = (e.clientX / window.innerWidth) * 2 - 1
            py = (e.clientY / window.innerHeight) * 2 - 1
            if (queued) return
            queued = true
            requestAnimationFrame(() => {
              queued = false
              scene.setPointer(px, py)
            })
          }
          window.addEventListener('pointermove', onMove, { passive: true })
          cleanups.push(() => window.removeEventListener('pointermove', onMove))
        }

        const ro = new ResizeObserver(() => scene.resize())
        ro.observe(el)
        cleanups.push(() => ro.disconnect())

        // GPU context loss (backgrounded tab, memory pressure on phones):
        // fall back to the still, then bring the scene back if the browser
        // restores the context.
        const onContextLost = (e: Event) => {
          e.preventDefault()
          scene.setVisible(false)
          setLive(false)
        }
        const onContextRestored = () => {
          scene.setVisible(true)
          scene.kick()
          setLive(true)
        }
        canvas.addEventListener('webglcontextlost', onContextLost)
        canvas.addEventListener('webglcontextrestored', onContextRestored)
        cleanups.push(() => {
          canvas.removeEventListener('webglcontextlost', onContextLost)
          canvas.removeEventListener('webglcontextrestored', onContextRestored)
        })
      } catch (err) {
        console.warn('[cyber++] 3D scene unavailable, keeping the still image.', err)
        sceneRef.current?.dispose()
        sceneRef.current = null
        setLive(false)
        if (!disposed) setFailed(true)
      }
    }

    // pause rendering whenever the hero is off-screen or the tab is hidden.
    // `ready` is deliberately stricter: 60% of the visual on screen is when
    // the workstation intro is allowed to begin, so its first frames are seen.
    const io = new IntersectionObserver(
      ([e]) => {
        inView = e.isIntersecting
        ready = e.isIntersecting && e.intersectionRatio >= 0.75
        const show = loaded && ready && !document.hidden
        sceneRef.current?.setVisible(show)
        if (show) setLive(true)
        if (inView) window.dispatchEvent(new Event('scroll')) // resync scroll progress
      },
      { threshold: [0, 0.75] },
    )
    io.observe(el)
    const onVis = () => {
      const show = loaded && ready && !document.hidden
      sceneRef.current?.setVisible(show)
    }
    document.addEventListener('visibilitychange', onVis)

    // Start the hero scene right after its first paint. The still is not shown
    // on these devices, so waiting for the window load event would leave the
    // visual empty while the intro could already be running. With the tunnel
    // above, hold the GLB work until the hero is close: nothing of it is
    // visible during the intro, and parsing it early steals frames from the
    // corridor on phones. A visitor who rests on the opening gets it prepared
    // there instead: starting it blocks the page, which hurts mid-swipe.
    let cancelStart = () => {}
    const schedule = () => {
      const id = window.setTimeout(() => void start(), tier === 'high' ? 60 : 150)
      cancelStart = () => window.clearTimeout(id)
    }
    let near: IntersectionObserver | null = null
    let calm = 0
    if (deferred) {
      const begin = () => {
        near?.disconnect()
        near = null
        window.clearTimeout(calm)
        schedule()
      }
      calm = window.setTimeout(() => window.scrollY === 0 && begin(), 1800)
      near = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) begin()
        },
        { rootMargin: '45% 0px' },
      )
      near.observe(el)
    } else {
      schedule()
    }

    return () => {
      disposed = true
      window.clearTimeout(calm)
      cancelStart()
      near?.disconnect()
      io.disconnect()
      document.removeEventListener('visibilitychange', onVis)
      cleanups.forEach((c) => c())
      sceneRef.current?.dispose()
      sceneRef.current = null
    }
  }, [tier, optedIn, deferred])

  useEffect(() => {
    themeRef.current = theme
    sceneRef.current?.setTheme(theme)
  }, [theme])

  return (
    <div ref={wrap} className={`hero-visual${live ? ' is-live' : ''}${tier === 'low' || failed ? ' show-still' : ''}`} data-tier={tier} tabIndex={-1}>
      <div className="hero-visual__art" role="img" aria-label={t.hero.visualLabel}>
      <div className="hero-visual__halo" aria-hidden="true" />
      <span className="hero__word" dir="ltr" aria-hidden="true">
        {site.name}
      </span>
      <picture className="hero-visual__still" aria-hidden="true">
        <source
          type="image/webp"
          srcSet={`${BASE_URL}visuals/workstation-${theme}-720.webp 720w, ${BASE_URL}visuals/workstation-${theme}-1280.webp 1280w`}
          sizes="(min-width: 1024px) 50vw, 92vw"
        />
        <img
          src={`${BASE_URL}visuals/workstation-${theme}-720.webp`}
          width={1280}
          height={1000}
          alt=""
          decoding="async"
          loading={deferred ? 'lazy' : 'eager'}
          fetchPriority={deferred ? 'low' : 'high'}
        />
      </picture>
      {tier !== 'low' && <canvas ref={canvasRef} className="hero-visual__canvas" aria-hidden="true" />}
      </div>
      {upgradable && !optedIn && (
        <button
          type="button"
          className="hero-visual__3d"
          onClick={() => {
            setOptedIn(true)
            setTier('mid')
            // the button disappears: keep keyboard focus in the same place
            wrap.current?.focus({ preventScroll: true })
          }}
        >
          <Icon name="layers" size={16} />
          {t.hero.view3d}
        </button>
      )}
      {tier !== 'low' && !live && !failed && <span className="hero-visual__loading" aria-hidden="true" />}
      {failed && optedIn && (
        <p className="hero-visual__note" role="status">
          {t.fallback.visual}
        </p>
      )}
    </div>
  )
}
