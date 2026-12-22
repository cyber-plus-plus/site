import { useEffect } from 'react'

/**
 * One shared IntersectionObserver for every `[data-reveal]` element on the
 * page. Elements get `.is-in` once, then are unobserved — no scroll
 * listeners, no per-frame work. CSS decides what the reveal looks like and
 * disables it under prefers-reduced-motion.
 */
export function useRevealObserver(deps: unknown[] = []) {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]:not(.is-in)'))
    if (!('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-in'))
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add('is-in')
            io.unobserve(e.target)
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
}
