import { useEffect, useRef, useState, type ReactNode } from 'react'
import { detectTier } from '../../lib/device'
import { FrameSequence } from '../../lib/frameSequence'
import { prefersReducedMotion } from '../../lib/motion'
import { trackProgress } from '../../lib/scrollProgress'
import './station.css'

/** Pre-rendered Blender sequences: /public/seq/<name>/d/NN.avif (desktop),
    m/NN.avif + m/NN.webp (phones, every second frame) and still.webp */
const SEQUENCES = {
  assemble: { frames: 64, width: 1280, height: 1120 },
  devices: { frames: 48, width: 1360, height: 979 },
  pad: { frames: 40, width: 1200, height: 960 },
  message: { frames: 48, width: 1200, height: 1032 },
} as const

interface StationProps {
  sequence: keyof typeof SEQUENCES
  /** Giant decorative word on the wall: reuses the section's own eyebrow. */
  word: string
  children: ReactNode
}

/**
 * A section's opening scene: painted wall, window light, giant word, and one
 * product that performs while the page scrolls past. The section heading is
 * passed through untouched. Weak devices and reduced motion get the finished
 * still in normal flow, with no pinning and no sequence download.
 */
export function Station({ sequence, word, children }: StationProps) {
  const root = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const wordRef = useRef<HTMLSpanElement>(null)
  const [live] = useState(() => !prefersReducedMotion() && detectTier() !== 'low')
  const { frames, width, height } = SEQUENCES[sequence]
  const base = `${import.meta.env.BASE_URL}seq/${sequence}/`

  useEffect(() => {
    const el = root.current
    const cv = canvas.current
    if (!live || !el || !cv) return
    const list = (dir: 'd' | 'm', type: 'avif' | 'webp') =>
      Array.from({ length: dir === 'm' ? frames / 2 : frames }, (_, i) => `${base}${dir}/${String(dir === 'm' ? i * 2 : i).padStart(2, '0')}.${type}`)
    const small = window.matchMedia('(max-width: 767px)').matches
    const seq = new FrameSequence(cv, list(small ? 'm' : 'd', 'avif'), list('m', 'webp'))
    const near = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        near.disconnect()
        void seq.load()
      },
      { rootMargin: '150% 0px' },
    )
    near.observe(el)
    const stop = trackProgress(el, (p) => {
      // hold the first and last pose for a moment instead of cutting off
      seq.seek(Math.min(1, Math.max(0, (p - 0.08) / 0.8)))
      if (wordRef.current) wordRef.current.style.transform = `translate3d(${((0.5 - p) * 22).toFixed(2)}vw, 0, 0)`
    })
    // mouse depth: product and word drift apart a little; CSS eases it
    const art = cv.parentElement!
    const mouse = window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 1024px)').matches
    const onMove = (e: PointerEvent) => {
      // window made narrow since: the phone layout has no depth effect
      const x = window.innerWidth < 1024 ? 0 : e.clientX / window.innerWidth - 0.5
      const y = window.innerWidth < 1024 ? 0 : e.clientY / window.innerHeight - 0.5
      art.style.translate = `${(-x * 22).toFixed(1)}px ${(-y * 14).toFixed(1)}px`
      if (wordRef.current) wordRef.current.style.translate = `${(x * 30).toFixed(1)}px 0`
    }
    if (mouse) el.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      el.removeEventListener('pointermove', onMove)
      near.disconnect()
      stop()
      seq.dispose()
    }
  }, [live, base, frames])

  return (
    <div ref={root} className={`station station--${sequence}${live ? ' is-live' : ''}`}>
      <div className="station__pin">
        <div className="wall-light" aria-hidden="true" />
        <div className="station__word" aria-hidden="true" style={{ ['--letters' as string]: word.length }}>
          <span ref={wordRef} dir="ltr">
            {word}
          </span>
        </div>
        <div className="station__art" aria-hidden="true">
          {live ? (
            <canvas ref={canvas} width={width} height={height} />
          ) : (
            <img src={`${base}still.webp`} width={width} height={height} alt="" loading="lazy" decoding="async" />
          )}
        </div>
        <div className="container station__copy">{children}</div>
      </div>
    </div>
  )
}
