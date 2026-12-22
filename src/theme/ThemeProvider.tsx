import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { storage, STORAGE_KEYS } from '../lib/storage'
import { prefersReducedMotion } from '../lib/motion'

export type Theme = 'dark' | 'light'

interface ThemeValue {
  theme: Theme
  /** Toggle; `origin` (client x/y) lets the transition grow from the button. */
  toggle: (origin?: { x: number; y: number }) => void
}

const ThemeContext = createContext<ThemeValue | null>(null)

function initialTheme(): Theme {
  const boot = document.documentElement.dataset.theme
  return boot === 'light' ? 'light' : 'dark'
}

function applyTheme(theme: Theme) {
  const root = document.documentElement
  root.dataset.theme = theme
  root.style.colorScheme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#070b14' : '#f5f3ee')
}

type DocWithVT = Document & {
  startViewTransition?: (cb: () => void) => { ready: Promise<void>; finished: Promise<void> }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(initialTheme)

  // Follow the OS setting until the visitor picks a theme explicitly.
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: light)')
    const onChange = () => {
      if (storage.get(STORAGE_KEYS.theme)) return
      const next: Theme = mq.matches ? 'light' : 'dark'
      applyTheme(next)
      setTheme(next)
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const toggle = useCallback<ThemeValue['toggle']>(
    (origin) => {
      const next: Theme = theme === 'dark' ? 'light' : 'dark'
      storage.set(STORAGE_KEYS.theme, next)
      const commit = () => {
        applyTheme(next)
        setTheme(next)
      }
      const doc = document as DocWithVT
      if (!doc.startViewTransition || prefersReducedMotion()) {
        commit()
        return
      }
      const root = document.documentElement
      const x = origin?.x ?? window.innerWidth / 2
      const y = origin?.y ?? 0
      const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))
      root.style.setProperty('--vt-x', `${x}px`)
      root.style.setProperty('--vt-y', `${y}px`)
      root.style.setProperty('--vt-r', `${r}px`)
      root.classList.add('vt-theme')
      const vt = doc.startViewTransition(() => flushSync(commit))
      vt.finished.finally(() => root.classList.remove('vt-theme'))
    },
    [theme],
  )

  const value = useMemo(() => ({ theme, toggle }), [theme, toggle])
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTheme(): ThemeValue {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used inside <ThemeProvider>')
  return ctx
}
