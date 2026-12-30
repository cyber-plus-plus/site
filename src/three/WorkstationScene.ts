/**
 * The hero 3D scene: the single Cyber++ workstation (monitor → websites,
 * phone → mobile apps, printer → document services, floating ++ → brand).
 *
 * Loaded lazily (dynamic import) only on devices that get live 3D — see
 * src/lib/device.ts. Performance rules applied here:
 *  • one light GLB (~19k triangles, quantized), one small shadow map, no post FX
 *  • capped pixel ratio per tier; 30 fps cap on mid tier
 *  • the loop stops when the canvas is off-screen / tab hidden, and also
 *    when nothing is moving (reduced motion)
 *  • every GPU resource is disposed in `dispose()`
 */
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import type { Tier } from '../lib/device'
import { paintMonitor, paintPaper, paintPhone, paintShadow, type ScreenTheme } from './screenTextures'

export interface SceneOptions {
  tier: Exclude<Tier, 'low'>
  theme: ScreenTheme
  reducedMotion: boolean
  modelUrl: string
}

type PartName = 'Desk' | 'Monitor' | 'Keyboard' | 'Mouse' | 'Printer' | 'PrinterPaper' | 'Phone' | 'Plus1' | 'Plus2' | 'Brace1' | 'Brace2'
const PARTS: PartName[] = ['Desk', 'Monitor', 'Keyboard', 'Mouse', 'Printer', 'PrinterPaper', 'Phone', 'Plus1', 'Plus2', 'Brace1', 'Brace2']

interface PartState {
  obj: THREE.Object3D
  pos: THREE.Vector3
  rot: THREE.Euler
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)
const easeOutQuart = (t: number) => 1 - Math.pow(1 - t, 4)
/** Overshoots then settles — the "pop" in the intro. */
const easeOutBack = (t: number) => {
  const c1 = 1.70158
  const c3 = c1 + 1
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2)
}
/** Total length of the opening sequence, in seconds. */
export const INTRO_SECONDS = 3.2
const damp = (current: number, target: number, lambda: number, dt: number) =>
  current + (target - current) * (1 - Math.exp(-lambda * dt))

export class WorkstationScene {
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50)
  private pivot = new THREE.Group()
  private parts = new Map<PartName, PartState>()
  private textures: Record<'monitor' | 'phone' | 'paper' | 'shadow', { canvas: HTMLCanvasElement; tex: THREE.CanvasTexture }>
  private lights: { hemi: THREE.HemisphereLight; key: THREE.DirectionalLight; rimA: THREE.PointLight; rimB: THREE.PointLight }
  private deskMaterials: THREE.MeshStandardMaterial[] = []
  private envTarget: THREE.WebGLRenderTarget | null = null

  private raf = 0
  private running = false
  private visible = true
  private disposed = false
  private last = 0
  private acc = 0
  private elapsed = 0
  private introT = 0 // seconds into the opening sequence
  private screenMats: THREE.MeshBasicMaterial[] = []
  private needsRender = true

  private progress = 0
  private progressSmooth = 0
  private pointer = new THREE.Vector2()
  private pointerSmooth = new THREE.Vector2()
  private fitDistance = 9

  private canvas: HTMLCanvasElement
  private opts: SceneOptions

  constructor(canvas: HTMLCanvasElement, opts: SceneOptions) {
    this.canvas = canvas
    this.opts = { ...opts }
    const high = opts.tier === 'high'
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      // The set is tiny (~3.4k triangles): MSAA at the capped mobile resolution
      // is cheap and removes the hard stair-steps on the desk and monitor edges.
      antialias: true,
      powerPreference: high ? 'high-performance' : 'low-power',
      preserveDrawingBuffer: false,
    })
    // Phones get the full 2× pixel ratio (the canvas is small); desktop caps a
    // little lower because its canvas is ~4× the area.
    // reading shader logs blocks the page until the GPU answers (~0.5 s on phones)
    this.renderer.debug.checkShaderErrors = import.meta.env.DEV
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, high ? 1.75 : 2))
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    // Neutral keeps the brand orange and blue true; ACES washes them out
    this.renderer.toneMapping = THREE.NeutralToneMapping
    this.renderer.toneMappingExposure = 1
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFShadowMap
    this.renderer.setClearColor(0x000000, 0)

    if (opts.reducedMotion) this.introT = INTRO_SECONDS

    const mk = (w: number, h: number) => {
      const c = document.createElement('canvas')
      c.width = w
      c.height = h
      const tex = new THREE.CanvasTexture(c)
      tex.colorSpace = THREE.SRGBColorSpace
      tex.flipY = false // glTF UV convention
      tex.anisotropy = high ? 4 : 2
      return { canvas: c, tex }
    }
    const s = high ? 1 : 0.6
    this.textures = {
      monitor: mk(Math.round(1024 * s), Math.round(582 * s)),
      phone: mk(Math.round(400 * s), Math.round(812 * s)),
      paper: mk(256, 256),
      shadow: mk(128, 128),
    }
    this.textures.shadow.tex.flipY = true

    const hemi = new THREE.HemisphereLight(0xfff4e4, 0x5a3a24, 1.1)
    // same sun as the wall light and the rendered scenes: high, from the left
    const key = new THREE.DirectionalLight(0xfff0dc, 2.4)
    key.position.set(-3.4, 5.4, 3.6)
    key.castShadow = true
    key.shadow.mapSize.setScalar(high ? 2048 : 1024)
    key.shadow.radius = 3
    key.shadow.bias = -0.0006
    key.shadow.normalBias = 0.012
    Object.assign(key.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: 2, far: 13 })
    const rimA = new THREE.PointLight(0xff7a1a, 14, 9, 2)
    rimA.position.set(-3, 2.2, -1.6)
    const rimB = new THREE.PointLight(0x22b5ff, 12, 9, 2)
    rimB.position.set(3.2, 2.4, -1.4)
    this.lights = { hemi, key, rimA, rimB }
    this.scene.add(hemi, key, rimA, rimB, this.pivot)

    // One-time PMREM bake: the aluminium needs a room to reflect.
    const pmrem = new THREE.PMREMGenerator(this.renderer)
    this.envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04)
    this.scene.environment = this.envTarget.texture
    this.scene.environmentIntensity = 0.6
    pmrem.dispose()
  }

  async load(): Promise<void> {
    const gltf = await new GLTFLoader().loadAsync(this.opts.modelUrl)
    if (this.disposed) {
      // unmounted mid-load: free what was just parsed
      gltf.scene.traverse((o) => {
        const mesh = o as THREE.Mesh
        if (!mesh.isMesh) return
        mesh.geometry.dispose()
        ;(Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach((m) => m.dispose())
      })
      return
    }
    const root = gltf.scene

    root.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (!mesh.isMesh) return
      mesh.castShadow = true
      mesh.receiveShadow = true
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
      const swapped = mats.map((m) => {
        const name = m.name
        if (name === 'Screen' || name === 'PhoneScreen') {
          m.dispose()
          const tex = name === 'Screen' ? this.textures.monitor.tex : this.textures.phone.tex
          const screen = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, name })
          if (!this.opts.reducedMotion) screen.color.setScalar(0) // powers on during the intro
          this.screenMats.push(screen)
          return screen
        }
        if (name === 'Paper') {
          m.dispose()
          return new THREE.MeshStandardMaterial({ map: this.textures.paper.tex, roughness: 0.9, side: THREE.DoubleSide, name })
        }
        if (name === 'Desk') this.deskMaterials.push(m as THREE.MeshStandardMaterial)
        return m
      })
      mesh.material = Array.isArray(mesh.material) ? swapped : swapped[0]
    })

    for (const name of PARTS) {
      const obj = root.getObjectByName(name)
      if (obj) this.parts.set(name, { obj, pos: obj.position.clone(), rot: obj.rotation.clone() })
    }

    // centre the composition on the pivot
    const box = new THREE.Box3().setFromObject(root)
    const centre = box.getCenter(new THREE.Vector3())
    root.position.sub(centre)
    const sphere = box.getBoundingSphere(new THREE.Sphere())
    this.fitDistance = sphere.radius
    this.pivot.add(root)

    // soft contact shadow under the floating desk
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: this.textures.shadow.tex, transparent: true, depthWrite: false, toneMapped: false }),
    )
    shadow.rotation.x = -Math.PI / 2
    shadow.scale.set(4.6, 2.6, 1)
    shadow.position.y = -0.42
    shadow.renderOrder = -1
    root.add(shadow)


    this.paint()
    this.resize()
    // compile in the background: the first frame must not stall the scroll
    await this.renderer.compileAsync(this.scene, this.camera)
    // without KHR_parallel_shader_compile the wait only happens on first use:
    // draw one frame now, while the canvas is still transparent
    if (!this.disposed) this.renderer.render(this.scene, this.camera)
  }

  private paint() {
    const theme = this.opts.theme
    paintMonitor(this.textures.monitor.canvas, theme)
    paintPhone(this.textures.phone.canvas, theme)
    paintPaper(this.textures.paper.canvas)
    paintShadow(this.textures.shadow.canvas, theme)
    Object.values(this.textures).forEach(({ tex }) => (tex.needsUpdate = true))

    const dark = theme === 'dark'
    this.deskMaterials.forEach((m) => m.color.set(dark ? 0x27304a : 0xf6efe3))
    this.lights.hemi.intensity = dark ? 0.5 : 0.75
    this.lights.key.intensity = dark ? 2 : 2.35
    this.scene.environmentIntensity = dark ? 0.42 : 0.62
    this.lights.rimA.intensity = dark ? 14 : 5
    this.lights.rimB.intensity = dark ? 12 : 3
    this.needsRender = true
  }

  setTheme(theme: ScreenTheme) {
    if (theme === this.opts.theme) return
    this.opts.theme = theme
    this.paint()
    this.kick()
  }

  /** 0 → hero fully visible, 1 → hero scrolled away. */
  setProgress(p: number) {
    this.progress = clamp01(p)
    this.kick()
  }

  /** Normalised pointer (-1..1). Ignored on non-high tiers. */
  setPointer(x: number, y: number) {
    if (this.opts.tier !== 'high' || this.opts.reducedMotion) return
    this.pointer.set(x, y)
    this.kick()
  }

  setVisible(v: boolean) {
    this.visible = v
    if (v) this.kick()
    else this.stop()
  }

  resize() {
    const parent = this.canvas.parentElement
    if (!parent) return
    const w = Math.max(1, parent.clientWidth)
    const h = Math.max(1, parent.clientHeight)
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    this.needsRender = true
    this.kick()
  }

  /** Start the loop if it is not running. */
  kick() {
    if (this.disposed || !this.visible || this.running) {
      this.needsRender = true
      return
    }
    this.running = true
    this.last = performance.now()
    this.raf = requestAnimationFrame(this.tick)
  }

  private stop() {
    this.running = false
    cancelAnimationFrame(this.raf)
  }

  private tick = (now: number) => {
    if (!this.running) return
    const dt = Math.min(0.1, (now - this.last) / 1000)
    this.last = now
    const minStep = this.opts.tier === 'high' ? 0 : 1 / 30
    this.acc += dt
    // tolerance: two 60 Hz frames sum to ~33.32 ms, just under 1/30 s
    if (this.acc >= minStep - 0.004) {
      const step = this.acc
      this.acc = 0
      const moving = this.update(step)
      if (moving || this.needsRender) {
        this.renderer.render(this.scene, this.camera)
        this.needsRender = false
      }
      // reduced motion: stop once settled
      if (!moving && this.opts.reducedMotion) {
        this.stop()
        return
      }
    }
    this.raf = requestAnimationFrame(this.tick)
  }

  /** Advances the animation; returns true while something is still moving. */
  private update(dt: number): boolean {
    const rm = this.opts.reducedMotion
    if (!rm) this.elapsed += dt
    if (this.introT < INTRO_SECONDS) this.introT = Math.min(INTRO_SECONDS, this.introT + dt)

    const lambda = rm ? 1000 : 5
    this.progressSmooth = damp(this.progressSmooth, this.progress, lambda, dt)
    this.pointerSmooth.x = damp(this.pointerSmooth.x, this.pointer.x, 4, dt)
    this.pointerSmooth.y = damp(this.pointerSmooth.y, this.pointer.y, 4, dt)

    const p = this.progressSmooth
    const t = this.elapsed

    // whole composition: gentle turn as you scroll + pointer parallax
    // opening: the whole set swings in from the side while the camera dollies
    const orbit = easeOutQuart(clamp01(this.introT / 2.8))
    this.pivot.rotation.y = -0.24 - (1 - orbit) * 1.25 + p * 0.55 + this.pointerSmooth.x * 0.22
    this.pivot.rotation.x = 0.02 + this.pointerSmooth.y * 0.06
    this.pivot.position.y = p * 0.35

    // camera framing (fits portrait and landscape)
    const vFov = THREE.MathUtils.degToRad(this.camera.fov)
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * this.camera.aspect)
    const dist = (this.fitDistance / Math.sin(Math.min(vFov, hFov) / 2)) * 0.84
    const dolly = 1 + (1 - orbit) * 0.4
    this.camera.position.set(0, dist * (0.32 + (1 - orbit) * 0.22) * dolly + p * 0.4, dist * dolly * (1 - p * 0.08))
    this.camera.lookAt(0, -0.28 + p * 0.25, 0)

    // per-part motion: staggered intro, idle float, scroll choreography
    // sequence helpers: `intro` eases out, `pop` overshoots
    const prog = (delay: number, dur: number) => clamp01((this.introT - delay) / dur)
    const intro = (delay: number, dur = 1) => easeOut(prog(delay, dur))
    const pop = (delay: number, dur = 0.9) => easeOutBack(prog(delay, dur))
    const set = (name: PartName, fn: (s: PartState) => void) => {
      const s = this.parts.get(name)
      if (s) fn(s)
    }

    // lights swell in as the set assembles
    const glow = easeOut(clamp01(this.introT / 2.4))
    const dark = this.opts.theme === 'dark'
    this.lights.rimA.intensity = (dark ? 14 : 5) * glow
    this.lights.rimB.intensity = (dark ? 12 : 3) * glow

    // screens power on with a quick flicker
    if (this.screenMats.length) {
      const on = (delay: number) => {
        const k = prog(delay, 0.55)
        if (k <= 0) return 0
        if (k >= 1) return 1
        return k < 0.3 ? k * 2.2 : k < 0.45 ? 0.35 : easeOut((k - 0.45) / 0.55) * 0.65 + 0.35
      }
      const [monitor, phone] = this.screenMats
      monitor?.color.setScalar(on(1.1))
      phone?.color.setScalar(on(1.6))
    }

    set('Desk', (s) => {
      const k = pop(0, 1.1)
      s.obj.position.y = s.pos.y - (1 - intro(0, 1.1)) * 0.9
      s.obj.scale.setScalar(Math.max(0.001, 0.55 + 0.45 * k))
    })
    set('Monitor', (s) => {
      const k = pop(0.35, 1)
      s.obj.position.y = s.pos.y - (1 - intro(0.35, 0.9)) * 0.5
      s.obj.scale.set(0.9 + 0.1 * k, Math.max(0.02, k), 0.9 + 0.1 * k)
    })
    set('Keyboard', (s) => {
      s.obj.position.z = s.pos.z + (1 - pop(0.6, 0.9)) * 0.9
    })
    set('Mouse', (s) => {
      s.obj.position.z = s.pos.z + (1 - pop(0.75, 0.9)) * 0.9
    })
    set('Printer', (s) => {
      s.obj.position.x = s.pos.x - (1 - pop(0.5, 1)) * 1.1
      s.obj.rotation.y = s.rot.y + p * 0.25
    })
    set('PrinterPaper', (s) => {
      // paper feeds out during the intro and further as you scroll
      const out = intro(1.5, 1.2) * 0.55 + p * 0.45
      s.obj.position.z = s.pos.z - 0.32 + out * 0.32
      s.obj.rotation.x = s.rot.x + p * -0.2
    })
    set('Phone', (s) => {
      const k = pop(0.9, 1.1)
      s.obj.position.y = s.pos.y - (1 - intro(0.9, 1.1)) * 1.1 + Math.sin(t * 1.1) * 0.04 + p * 0.25
      s.obj.position.x = s.pos.x + (1 - intro(0.9, 1.1)) * 0.6
      s.obj.rotation.y = s.rot.y + Math.sin(t * 0.7) * 0.05 - p * 0.5 + (1 - intro(0.9, 1.3)) * 2.4
      s.obj.rotation.z = s.rot.z + p * 0.25
      s.obj.scale.setScalar(Math.max(0.001, 0.4 + 0.6 * k))
    })
    set('Plus1', (s) => {
      const k = pop(1.5, 0.8)
      s.obj.scale.setScalar(Math.max(0.001, k))
      s.obj.position.y = s.pos.y + Math.sin(t * 1.4) * 0.05 + p * 0.5 + (1 - intro(1.5, 1)) * 0.5
      s.obj.rotation.y = s.rot.y + Math.sin(t * 0.8) * 0.45 + p * 1.6 + (1 - intro(1.5, 1.4)) * Math.PI * 3
    })
    // the braces close around the ++ once it has landed, and open again on scroll
    for (const [name, side] of [['Brace1', -1], ['Brace2', 1]] as const) {
      set(name, (s) => {
        s.obj.scale.setScalar(Math.max(0.001, pop(1.8, 0.8)))
        s.obj.position.x = s.pos.x + side * ((1 - intro(1.8, 1)) * 0.5 + p * 0.3)
        s.obj.position.y = s.pos.y + Math.sin(t * 1.4 + 0.6) * 0.05 + p * 0.57
        s.obj.rotation.y = s.rot.y + Math.sin(t * 0.8 + 1) * 0.16
      })
    }
    set('Plus2', (s) => {
      const k = pop(1.7, 0.8)
      s.obj.scale.setScalar(Math.max(0.001, k))
      s.obj.position.y = s.pos.y + Math.sin(t * 1.4 + 1.2) * 0.05 + p * 0.65 + (1 - intro(1.7, 1)) * 0.5
      s.obj.rotation.y = s.rot.y + Math.sin(t * 0.8 + 2) * 0.45 - p * 1.4 - (1 - intro(1.7, 1.4)) * Math.PI * 3
    })

    if (rm) {
      return Math.abs(this.progressSmooth - this.progress) > 1e-4 || this.introT < INTRO_SECONDS
    }
    // idle float keeps it alive while visible
    return true
  }

  /** Renders a frame and returns it as a PNG data URL (used to make posters). */
  capture(): string {
    this.renderer.render(this.scene, this.camera)
    return this.renderer.domElement.toDataURL('image/png')
  }

  dispose() {
    if (this.disposed) return
    this.disposed = true
    this.stop()
    this.scene.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (!mesh.isMesh) return
      mesh.geometry.dispose()
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
      mats.forEach((m) => {
        const mm = m as THREE.MeshStandardMaterial
        mm.map?.dispose()
        mm.dispose()
      })
    })
    Object.values(this.textures).forEach(({ tex }) => tex.dispose())
    this.envTarget?.dispose()
    this.renderer.dispose()
    this.renderer.forceContextLoss()
  }
}
