/**
 * Decides how much 3D the current device gets.
 *
 *  high → desktop-class: full scene, antialiasing, pointer parallax, 60 fps.
 *  mid  → phones and tablets (the default on mobile): same scene, 2× pixel
 *         ratio, MSAA, 30 fps cap, no pointer tracking, loaded right after
 *         the hero paints.
 *  low  → very weak devices (≤2 GB or ≤2 cores), data-saver, 2G, reduced
 *         motion, no WebGL2: a pre-rendered still image (no WebGL at all).
 *         Weak devices that still have WebGL2 get a "View in 3D" opt-in.
 *
 * Override for testing with ?tier=high|mid|low in the URL.
 */
import { prefersReducedMotion } from './motion'

export type Tier = 'high' | 'mid' | 'low'

type NavigatorExtras = Navigator & {
  deviceMemory?: number
  connection?: { saveData?: boolean; effectiveType?: string }
}

export function detectTier(): Tier {
  const forced = new URLSearchParams(window.location.search).get('tier')
  if (forced === 'high' || forced === 'mid' || forced === 'low') return forced

  const nav = navigator as NavigatorExtras
  if (prefersReducedMotion()) return 'low'
  if (nav.connection?.saveData) return 'low'
  if (nav.connection?.effectiveType && /(^|-)2g$/.test(nav.connection.effectiveType)) return 'low'

  const mem = nav.deviceMemory ?? 4
  const cores = nav.hardwareConcurrency ?? 4
  const coarse = window.matchMedia('(pointer: coarse)').matches
  const width = Math.min(window.screen.width, window.innerWidth)

  let tier: Tier
  if (mem <= 2 || cores <= 2) {
    tier = 'low'
  } else if (!coarse && width >= 1024) {
    tier = cores >= 4 && mem >= 4 ? 'high' : 'mid'
  } else {
    // phones + tablets: live 3D by default, in the light 'mid' configuration
    tier = 'mid'
  }
  // cheap feature test (no GL context during first paint); a real renderer
  // failure later just keeps the still image
  if (tier !== 'low' && !('WebGL2RenderingContext' in window)) tier = 'low'
  return tier
}

/**
 * A 'low' device may still opt in to the live scene with a tap — unless the
 * visitor asked for less motion / less data, or WebGL is missing.
 */
export function canUpgrade(): boolean {
  const nav = navigator as NavigatorExtras
  if (prefersReducedMotion() || nav.connection?.saveData) return false
  // cheap feature test only (no GL context during first paint); if creating
  // the renderer fails after the tap, the still stays with a notice
  return 'WebGL2RenderingContext' in window
}
