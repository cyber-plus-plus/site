import { useEffect, useRef } from 'react'
import { detectTier } from '../lib/device'
import type { PiecesScene } from '../three/PiecesScene'

/**
 * Page-wide decorative layer: falling pieces and pixel walls (see PiecesScene).
 * App mounts it after the content, so it can measure it, and only on devices
 * that get live 3D. The page is complete without it.
 */
export function Pieces() {
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    let scene: PiecesScene | null = null
    let disposed = false
    // after first paint: the opening logo stays the first thing on screen
    const id = window.setTimeout(async () => {
      try {
        const { PiecesScene } = await import('../three/PiecesScene')
        if (disposed || !canvas.current) return
        scene = new PiecesScene(canvas.current, detectTier() === 'high' ? 'high' : 'mid')
        await scene.load(`${import.meta.env.BASE_URL}models/pieces.glb`)
      } catch (err) {
        console.warn('[cyber++] Decorative 3D layer unavailable.', err)
        scene?.dispose()
      }
    }, 120)
    return () => {
      disposed = true
      window.clearTimeout(id)
      scene?.dispose()
    }
  }, [])

  return <canvas ref={canvas} className="pieces" aria-hidden="true" />
}
