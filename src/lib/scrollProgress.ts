/**
 * Eased scroll progress for one element. `draw` receives 0 when the element's
 * top crosses `start` (a fraction of the viewport height) and 1 when its bottom
 * reaches the bottom of the viewport. The loop only runs while the element is
 * near the screen and still moving.
 */
export function trackProgress(el: HTMLElement, draw: (p: number) => void, start = 0.75): () => void {
  let frame = 0
  let near = false
  let last = 0
  // null until the first measurement: landing mid-page must not replay from 0
  let smooth: number | null = null

  const target = () => {
    const r = el.getBoundingClientRect()
    const vh = window.innerHeight
    return Math.min(1, Math.max(0, (vh * start - r.top) / Math.max(1, r.height - vh * (1 - start))))
  }
  const tick = (now: number) => {
    // `last` may be set after this frame's timestamp: never step backwards
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
    last = now
    const goal = target()
    if (smooth === null) smooth = goal
    else smooth += (goal - smooth) * (1 - Math.exp(-9 * dt))
    if (Math.abs(goal - smooth) < 0.0005) smooth = goal
    draw(smooth)
    frame = near && smooth !== goal ? requestAnimationFrame(tick) : 0
  }
  const kick = () => {
    if (frame || !near) return
    last = performance.now()
    frame = requestAnimationFrame(tick)
  }

  const io = new IntersectionObserver(
    ([e]) => {
      near = e.isIntersecting
      kick()
    },
    { rootMargin: '30% 0px' },
  )
  io.observe(el)
  window.addEventListener('scroll', kick, { passive: true })
  window.addEventListener('resize', kick)
  return () => {
    io.disconnect()
    cancelAnimationFrame(frame)
    window.removeEventListener('scroll', kick)
    window.removeEventListener('resize', kick)
  }
}
