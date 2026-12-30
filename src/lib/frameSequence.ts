/**
 * Scroll-scrubbed image sequence (pre-rendered 3D with alpha).
 *
 * The compressed files stay in memory; only a small window of decoded frames
 * around the current one is kept, because 64 decoded desktop frames would be
 * ~350 MB. Decoding happens off the main thread (createImageBitmap).
 */
const WINDOW = 7

export class FrameSequence {
  private blobs: Array<Blob | undefined>
  private bitmaps = new Map<number, ImageBitmap>()
  private decoding = new Set<number>()
  private ctx: CanvasRenderingContext2D
  private abort = new AbortController()
  private want = 0
  private drawn = -1
  private started = false

  private canvas: HTMLCanvasElement
  private urls: string[]
  private fallback: string[]

  /** `fallback`: the same sequence in a format every browser can decode. */
  constructor(canvas: HTMLCanvasElement, urls: string[], fallback: string[]) {
    this.canvas = canvas
    this.urls = urls
    this.fallback = fallback
    this.blobs = new Array(urls.length)
    this.ctx = canvas.getContext('2d')!
  }

  /** Coarse pass first (every 8th frame), then the gaps: scrubbing works early. */
  async load() {
    if (this.started) return
    this.started = true
    // the first frame decides the format: iOS 15 and older have no AVIF
    try {
      const res = await fetch(this.urls[0], { signal: this.abort.signal })
      const blob = await res.blob()
      ;(await createImageBitmap(blob)).close()
      this.blobs[0] = blob
      this.show(this.want)
    } catch {
      if (this.abort.signal.aborted) return
      this.want = Math.round((this.want * (this.fallback.length - 1)) / (this.urls.length - 1))
      this.urls = this.fallback
      this.blobs = new Array(this.urls.length)
    }
    const order = [8, 4, 2, 1].flatMap((step) => this.urls.map((_, i) => i).filter((i) => i % step === 0))
    const queue = [...new Set([0, this.urls.length - 1, ...order])]
    const worker = async () => {
      for (let i = queue.shift(); i !== undefined; i = queue.shift()) {
        if (this.blobs[i]) continue
        try {
          const res = await fetch(this.urls[i], { signal: this.abort.signal })
          if (!res.ok) continue
          this.blobs[i] = await res.blob()
          if (Math.abs(i - this.want) <= WINDOW) this.show(this.want)
        } catch {
          if (this.abort.signal.aborted) return
        }
      }
    }
    await Promise.all([worker(), worker(), worker(), worker()])
  }

  /** Progress 0..1 → draws the closest frame that is ready, decodes ahead. */
  seek(p: number) {
    this.show(Math.round(p * (this.urls.length - 1)))
  }

  private show(index: number) {
    this.want = index
    this.paint()
    for (let d = 0; d <= WINDOW; d++) {
      this.decode(index + d)
      this.decode(index - d)
    }
    for (const [i, bmp] of this.bitmaps) {
      if (Math.abs(i - index) > WINDOW + 2 && i !== this.drawn) {
        bmp.close()
        this.bitmaps.delete(i)
      }
    }
  }

  private decode(i: number) {
    const blob = this.blobs[i]
    if (!blob || this.bitmaps.has(i) || this.decoding.has(i)) return
    this.decoding.add(i)
    createImageBitmap(blob)
      .then((bmp) => {
        if (this.abort.signal.aborted) return bmp.close()
        this.bitmaps.set(i, bmp)
        this.paint()
      })
      .catch(() => {})
      .finally(() => this.decoding.delete(i))
  }

  private paint() {
    let best = -1
    for (const i of this.bitmaps.keys()) if (best < 0 || Math.abs(i - this.want) < Math.abs(best - this.want)) best = i
    if (best < 0 || best === this.drawn) return
    const bmp = this.bitmaps.get(best)!
    if (this.canvas.width !== bmp.width) {
      this.canvas.width = bmp.width
      this.canvas.height = bmp.height
    }
    this.ctx.clearRect(0, 0, bmp.width, bmp.height)
    this.ctx.drawImage(bmp, 0, 0)
    this.drawn = best
  }

  dispose() {
    this.abort.abort()
    this.bitmaps.forEach((b) => b.close())
    this.bitmaps.clear()
  }
}
