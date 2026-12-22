import { useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'

const query = '(prefers-reduced-motion: reduce)'

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia(query).matches
}

function subscribe(cb: () => void) {
  const mq = window.matchMedia(query)
  mq.addEventListener('change', cb)
  return () => mq.removeEventListener('change', cb)
}

export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, prefersReducedMotion, () => false)
}

type DocWithVT = Document & {
  startViewTransition?: (cb: () => void) => { finished: Promise<void>; ready: Promise<void> }
}

/**
 * Runs a React state update inside a View Transition when supported (a cheap,
 * GPU-composited cross-fade). Falls back to an instant update.
 */
export function withViewTransition(update: () => void, className?: string) {
  const doc = document as DocWithVT
  if (!doc.startViewTransition || prefersReducedMotion()) {
    update()
    return null
  }
  const root = document.documentElement
  if (className) root.classList.add(className)
  const vt = doc.startViewTransition(() => {
    flushSync(update)
  })
  vt.finished.finally(() => className && root.classList.remove(className))
  return vt
}
