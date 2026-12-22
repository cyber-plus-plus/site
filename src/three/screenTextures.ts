/**
 * Paints the monitor, phone and paper surfaces of the 3D workstation on 2D
 * canvases. Abstract UI (shapes, no words) so it reads well at small sizes and
 * in every language; colours follow the active theme.
 */
export type ScreenTheme = 'dark' | 'light'

interface Pal {
  bg: string
  bar: string
  ink: string
  inkSoft: string
  card: string
  line: string
  orange: string
  orange2: string
  blue: string
  blue2: string
}

const PALETTES: Record<ScreenTheme, Pal> = {
  dark: {
    bg: '#0b1220',
    bar: '#121b2e',
    ink: '#e9eef8',
    inkSoft: '#56627c',
    card: '#152038',
    line: '#1f2b45',
    orange: '#ff7a1a',
    orange2: '#ffb21a',
    blue: '#22c3ff',
    blue2: '#1a5cff',
  },
  light: {
    bg: '#ffffff',
    bar: '#eef1f6',
    ink: '#121a2b',
    inkSoft: '#b5bdcc',
    card: '#f3f5f9',
    line: '#e2e6ee',
    orange: '#ff6a1a',
    orange2: '#ffa21a',
    blue: '#16a6f0',
    blue2: '#1a5cff',
  },
}

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
}

function grad(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, a: string, b: string) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1)
  g.addColorStop(0, a)
  g.addColorStop(1, b)
  return g
}

function plusShape(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number) {
  const t = s * 0.36
  ctx.beginPath()
  ctx.roundRect(cx - t / 2, cy - s / 2, t, s, t * 0.3)
  ctx.roundRect(cx - s / 2, cy - t / 2, s, t, t * 0.3)
  ctx.fill()
}

/** Website mock-up for the monitor (aspect ≈ 1.76). */
export function paintMonitor(canvas: HTMLCanvasElement, theme: ScreenTheme) {
  const W = canvas.width
  const H = canvas.height
  const k = W / 1024
  const p = PALETTES[theme]
  const ctx = canvas.getContext('2d')!
  ctx.setTransform(k, 0, 0, k, 0, 0)
  const w = 1024
  const h = H / k

  ctx.fillStyle = p.bg
  ctx.fillRect(0, 0, w, h)

  // browser chrome
  ctx.fillStyle = p.bar
  ctx.fillRect(0, 0, w, 44)
  ;['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => {
    ctx.fillStyle = c
    ctx.beginPath()
    ctx.arc(26 + i * 22, 22, 7, 0, Math.PI * 2)
    ctx.fill()
  })
  ctx.fillStyle = p.bg
  rr(ctx, 300, 11, 424, 22, 11)
  ctx.fill()
  ctx.fillStyle = p.inkSoft
  rr(ctx, 320, 19, 120, 6, 3)
  ctx.fill()

  // site nav
  ctx.fillStyle = grad(ctx, 48, 70, 84, 100, p.orange2, p.orange)
  rr(ctx, 48, 70, 34, 34, 9)
  ctx.fill()
  ctx.fillStyle = p.ink
  rr(ctx, 94, 80, 92, 14, 7)
  ctx.fill()
  ctx.fillStyle = p.inkSoft
  ;[620, 704, 788].forEach((x) => {
    rr(ctx, x, 82, 60, 10, 5)
    ctx.fill()
  })
  ctx.fillStyle = p.orange
  rr(ctx, 876, 72, 100, 30, 15)
  ctx.fill()

  // hero text block
  ctx.fillStyle = p.ink
  rr(ctx, 48, 156, 400, 34, 10)
  ctx.fill()
  rr(ctx, 48, 202, 330, 34, 10)
  ctx.fill()
  ctx.fillStyle = grad(ctx, 48, 0, 330, 0, p.orange2, p.orange)
  rr(ctx, 48, 248, 250, 34, 10)
  ctx.fill()
  ctx.fillStyle = p.inkSoft
  ;[306, 326, 346].forEach((y, i) => {
    rr(ctx, 48, y, 380 - i * 60, 10, 5)
    ctx.fill()
  })
  ctx.fillStyle = p.orange
  rr(ctx, 48, 384, 150, 44, 22)
  ctx.fill()
  ctx.strokeStyle = p.inkSoft
  ctx.lineWidth = 2
  rr(ctx, 212, 384, 130, 44, 22)
  ctx.stroke()

  // hero visual
  ctx.fillStyle = grad(ctx, 540, 140, 976, 440, p.blue, p.blue2)
  rr(ctx, 540, 140, 436, 290, 22)
  ctx.fill()
  ctx.fillStyle = 'rgba(255,255,255,0.16)'
  rr(ctx, 572, 172, 200, 130, 14)
  ctx.fill()
  rr(ctx, 572, 318, 140, 14, 7)
  ctx.fill()
  rr(ctx, 572, 344, 220, 14, 7)
  ctx.fill()
  ctx.fillStyle = '#ffffff'
  plusShape(ctx, 868, 236, 74)
  plusShape(ctx, 868, 340, 54)

  // feature cards
  const cy = 466
  ;[48, 364, 680].forEach((x, i) => {
    ctx.fillStyle = p.card
    rr(ctx, x, cy, 296, h - cy - 30, 16)
    ctx.fill()
    ctx.fillStyle = i === 1 ? p.blue : p.orange
    rr(ctx, x + 22, cy + 22, 36, 36, 10)
    ctx.fill()
    ctx.fillStyle = p.ink
    rr(ctx, x + 72, cy + 30, 140, 12, 6)
    ctx.fill()
    ctx.fillStyle = p.inkSoft
    rr(ctx, x + 72, cy + 50, 180, 8, 4)
    ctx.fill()
  })
}

/** App mock-up for the phone (aspect ≈ 0.49). */
export function paintPhone(canvas: HTMLCanvasElement, theme: ScreenTheme) {
  const k = canvas.width / 400
  const p = PALETTES[theme]
  const ctx = canvas.getContext('2d')!
  ctx.setTransform(k, 0, 0, k, 0, 0)
  const w = 400
  const h = canvas.height / k

  ctx.fillStyle = p.bg
  ctx.fillRect(0, 0, w, h)
  // status bar
  ctx.fillStyle = p.ink
  rr(ctx, 28, 26, 40, 10, 5)
  ctx.fill()
  rr(ctx, 320, 26, 52, 10, 5)
  ctx.fill()
  // header
  ctx.fillStyle = p.inkSoft
  rr(ctx, 28, 74, 110, 12, 6)
  ctx.fill()
  ctx.fillStyle = p.ink
  rr(ctx, 28, 96, 200, 26, 9)
  ctx.fill()
  ctx.fillStyle = grad(ctx, 330, 76, 372, 118, p.orange2, p.orange)
  ctx.beginPath()
  ctx.arc(351, 97, 22, 0, Math.PI * 2)
  ctx.fill()

  // hero card
  ctx.fillStyle = grad(ctx, 28, 150, 372, 330, p.orange2, p.orange)
  rr(ctx, 28, 150, 344, 180, 26)
  ctx.fill()
  ctx.fillStyle = 'rgba(255,255,255,0.85)'
  rr(ctx, 54, 180, 120, 12, 6)
  ctx.fill()
  ctx.fillStyle = '#ffffff'
  rr(ctx, 54, 206, 190, 30, 10)
  ctx.fill()
  ctx.fillStyle = 'rgba(255,255,255,0.35)'
  rr(ctx, 54, 270, 128, 36, 18)
  ctx.fill()
  ctx.fillStyle = '#ffffff'
  plusShape(ctx, 316, 216, 46)

  // chips
  ;[28, 128, 228].forEach((x, i) => {
    ctx.fillStyle = i === 0 ? p.blue : p.card
    rr(ctx, x, 356, 88, 34, 17)
    ctx.fill()
  })

  // list
  for (let i = 0; i < 4; i++) {
    const y = 414 + i * 92
    ctx.fillStyle = p.card
    rr(ctx, 28, y, 344, 78, 20)
    ctx.fill()
    ctx.fillStyle = i % 2 ? p.blue : p.orange
    rr(ctx, 44, y + 15, 48, 48, 14)
    ctx.fill()
    ctx.fillStyle = p.ink
    rr(ctx, 108, y + 22, 140 - i * 12, 12, 6)
    ctx.fill()
    ctx.fillStyle = p.inkSoft
    rr(ctx, 108, y + 44, 190 - i * 18, 9, 4.5)
    ctx.fill()
  }

  // tab bar
  ctx.fillStyle = p.bar
  rr(ctx, 20, h - 92, 360, 68, 34)
  ctx.fill()
  ;[70, 160, 250, 330].forEach((x, i) => {
    ctx.fillStyle = i === 0 ? p.orange : p.inkSoft
    ctx.beginPath()
    ctx.arc(x, h - 58, 10, 0, Math.PI * 2)
    ctx.fill()
  })
}

/** A printed document. */
export function paintPaper(canvas: HTMLCanvasElement) {
  const k = canvas.width / 512
  const ctx = canvas.getContext('2d')!
  ctx.setTransform(k, 0, 0, k, 0, 0)
  ctx.fillStyle = '#f7f5ef'
  ctx.fillRect(0, 0, 512, 512)
  ctx.fillStyle = '#ff6a1a'
  plusShape(ctx, 62, 62, 34)
  plusShape(ctx, 102, 62, 34)
  ctx.fillStyle = '#1b2333'
  rr(ctx, 140, 50, 200, 22, 8)
  ctx.fill()
  ctx.fillStyle = '#c9ccd3'
  for (let i = 0; i < 12; i++) {
    const y = 120 + i * 30
    rr(ctx, 44, y, i % 4 === 3 ? 260 : 424, 10, 5)
    ctx.fill()
  }
  ctx.fillStyle = '#1f8bff'
  rr(ctx, 44, 470, 120, 14, 7)
  ctx.fill()
}

/** Soft elliptical contact shadow. */
export function paintShadow(canvas: HTMLCanvasElement, theme: ScreenTheme) {
  const ctx = canvas.getContext('2d')!
  const { width: w, height: h } = canvas
  ctx.clearRect(0, 0, w, h)
  const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2)
  const a = theme === 'dark' ? 0.55 : 0.28
  g.addColorStop(0, `rgba(0,0,0,${a})`)
  g.addColorStop(0.55, `rgba(0,0,0,${a * 0.45})`)
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
}
