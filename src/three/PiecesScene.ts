/**
 * The loose pieces of an app (+, { }, </>, keycaps, pixels) and the pixel walls.
 *
 * One transparent, fixed canvas for the whole page. World units are CSS pixels,
 * so everything is placed against real page positions:
 *  • cloud   pieces hanging around the opening logo; they fly past the camera
 *            with the same scroll that drives the service cards
 *  • shelf   a row of objects standing on the hero's ledge. On wide screens
 *            they hop off one by one with the scroll and fly into the phone
 *            that is being put together in the studio
 *  • walls   every [data-flip] element becomes a wall of pixels that turn over
 *            from one section's colour to the next along a rolling wave
 *
 * The loop only runs while one of those is on screen. Layout is measured on
 * resize, never per frame.
 */
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Tier } from '../lib/device'

type Rect = { left: number; top: number; width: number; height: number }

interface Piece {
  kind: number
  slot: number
  seed: number
  x: number
  y: number
  z: number
  size: number
  axis: THREE.Vector3
  spin: number
}

interface ShelfPiece {
  kind: number
  slot: number
  /** Distance from the middle of the row, in piece sizes. */
  x: number
  /** Stands the piece on the ground (y = 0), turned a little. */
  pose: THREE.Matrix4
}

interface Wall {
  el: HTMLElement
  rect: Rect
  mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>
}

const CAMERA = 1100 // camera distance in px: the strength of the perspective
const SHADOW_Z = -130 // the painted wall behind the pieces
const ORANGE = new THREE.Color('#ff5f00')
const AMBER = new THREE.Color('#ffb312')
/** Sun shadow on the painted wall: z → wall, offset along the light. The last
    row cancels the perspective between piece and wall, so a shadow never slides
    away from its piece. */
const K = 1 / (CAMERA - SHADOW_Z)
const ON_WALL = new THREE.Matrix4().set(1, 0, 0.2, -0.2 * SHADOW_Z, 0, 1, -0.24, 0.24 * SHADOW_Z, 0, 0, -SHADOW_Z * K, SHADOW_Z * CAMERA * K, 0, 0, -K, CAMERA * K)
/** Sun shadow on the ledge: everything is laid down on the ground (y = 0). */
const ON_LEDGE = new THREE.Matrix4().set(1, 0.8, 0, 0, 0, 0, 0, 0, 0, -0.3, 1, 0, 0, 0, 0, 1)
/** The ledge is seen from slightly above. */
const LEDGE_VIEW = new THREE.Matrix4().makeRotationX(0.42)
/** The row on the ledge: piece, distance from the middle, lying shape stood up?, turn. */
const SHELF: Array<[name: string, x: number, upright: boolean, turn: number]> = [
  ['key_cream', -3.05, false, 0.16],
  ['key_ember', -1.8, false, 0.06],
  ['key_ink', -0.55, false, -0.06],
  ['cube', 0.56, false, 0.6],
  ['plus_blue', 1.66, true, -0.3],
  ['plus_ember', 2.95, true, -0.4],
]
/** Turns a piece's flat side towards the visitor. */
const FACING = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 1.2)
const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
/** Small deterministic random, so the composition is the same on every visit. */
const rand = (seed: number) => {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453
  return s - Math.floor(s)
}

const WALL_VERTEX = /* glsl */ `
  attribute vec3 cell; // x, y in px from the wall's top-left corner, seed
  uniform vec2 uOrigin; uniform float uSize, uFront, uAmp, uTime, uWidth;
  varying vec3 vN; varying vec3 vObj; varying float vTurn; varying float vDone;
  void main() {
    float k = cell.x / uWidth;
    float front = uFront + uAmp * (sin(k * 5.2 + uTime * 0.5) + 0.45 * sin(k * 11.0 - uTime * 0.8 + 1.3));
    float d = (cell.y - front) / (uSize * 4.6) + (cell.z - 0.5) * 0.26;
    float t = smoothstep(-1.0, 1.0, d);
    float a = t * 3.14159265;
    vTurn = sin(a); vDone = step(0.5, t);
    float c = cos(a), s = sin(a);
    mat3 rot = mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c);
    vec3 p = rot * (position * uSize * (1.0 - 0.12 * vTurn));
    p.z += vTurn * uSize * (1.1 + cell.z * 0.5);
    vN = rot * normal; vObj = normal;
    gl_Position = projectionMatrix * viewMatrix * vec4(uOrigin.x + cell.x + p.x, uOrigin.y - cell.y + p.y, p.z, 1.0);
  }
`
const WALL_FRAGMENT = /* glsl */ `
  uniform vec3 uFrom, uTo;
  varying vec3 vN; varying vec3 vObj; varying float vTurn; varying float vDone;
  void main() {
    vec3 n = normalize(vN);
    float move = smoothstep(0.02, 0.4, vTurn);
    vec3 side = mix(mix(uFrom, uTo, vDone), vec3(1.0, 0.68, 0.28), 0.5 * move);
    vec3 base = vObj.z > 0.5 ? uFrom : vObj.z < -0.5 ? uTo : side;
    vec3 l = normalize(vec3(-0.55, 0.62, 0.56));
    float diffuse = 0.66 + 0.62 * max(dot(n, l), 0.0) + 0.14 * max(-n.y, 0.0);
    float spec = pow(max(dot(n, normalize(l + vec3(0.0, 0.0, 1.0))), 0.0), 26.0) * 0.55;
    // at rest a pixel is exactly the section colour, so the wall has no seams
    vec3 lit = base * diffuse + vec3(1.0, 0.92, 0.8) * spec;
    gl_FragColor = vec4(mix(base, min(lit, base + (1.0 - base) * 0.35), move), 1.0);
  }
`

export class PiecesScene {
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(50, 1, 10, 6000)
  private meshes: THREE.InstancedMesh[] = []
  private shadows: THREE.InstancedMesh[] = []
  private shadowMaterial: THREE.MeshBasicMaterial
  private pieces: Piece[] = []
  private shelf: ShelfPiece[] = []
  private walls: Wall[] = []
  private env: THREE.WebGLRenderTarget | null = null

  private w = 1
  private h = 1
  private tunnel: Rect | null = null
  private visual: Rect | null = null
  private studio: Rect | null = null
  /** Height of the ledge at the bottom of the hero. */
  private ledge = 0
  /** Centre of the studio's phone, in page pixels. */
  private phone = { x: 0, y: 0 }

  private raf = 0
  private last = 0
  private time = 0
  private intro = 0
  private scroll = -1
  /** 0..1: the row dropping onto the ledge, once, when it is first seen. */
  private land = 0
  /** Eased scroll progress of the flight from the ledge to the phone. */
  private flight = -1
  /** False when nothing on screen changes by itself: the loop then rests. */
  private moving = true
  /** The last frame still shows something: a jump away needs one more to clear it. */
  private shown = false
  private shadow = 0.17
  /** Phones: consecutive slow frames while scrolling (see tick). */
  private slow = 0
  private disposed = false
  private cleanups: Array<() => void> = []

  private high: boolean

  constructor(canvas: HTMLCanvasElement, tier: Exclude<Tier, 'low'>) {
    this.high = tier === 'high'
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, stencil: true, powerPreference: this.high ? 'high-performance' : 'low-power' })
    // reading shader logs blocks the page until the GPU answers (~0.5 s on phones)
    this.renderer.debug.checkShaderErrors = import.meta.env.DEV
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.high ? 1.75 : 1.5))
    this.renderer.setClearColor(0x000000, 0)
    this.renderer.toneMapping = THREE.NeutralToneMapping
    this.renderer.toneMappingExposure = 0.98

    const pmrem = new THREE.PMREMGenerator(this.renderer)
    this.env = pmrem.fromScene(new RoomEnvironment(), 0.04)
    pmrem.dispose()
    this.scene.environment = this.env.texture
    this.scene.environmentIntensity = 0.55
    const sun = new THREE.DirectionalLight(0xfff0dc, 2.1)
    sun.position.set(-0.6, 0.72, 0.75)
    const fill = new THREE.DirectionalLight(0xbfd2ff, 0.5)
    fill.position.set(1, -0.2, 0.6)
    this.scene.add(sun, fill)

    // Hard sun shadow: the same instances flattened onto the wall. The stencil
    // paints each pixel once, so overlapping faces do not darken twice.
    this.shadowMaterial = new THREE.MeshBasicMaterial({
      color: 0x2a1408,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      toneMapped: false,
      stencilWrite: true,
      stencilFunc: THREE.EqualStencilFunc,
      stencilRef: 0,
      stencilZPass: THREE.IncrementStencilOp,
    })
  }

  async load(modelUrl: string) {
    const gltf = await new GLTFLoader().loadAsync(modelUrl)
    if (this.disposed) return
    const material = this.high
      ? new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.34, clearcoat: 0.5, clearcoatRoughness: 0.18 })
      : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3 })

    const tint = new THREE.Color()
    // one geometry per kind: node transforms (the file is quantized) and
    // material colours are baked in
    gltf.scene.updateMatrixWorld(true)
    const kinds: Array<{ name: string; geometry: THREE.BufferGeometry }> = []
    for (const child of gltf.scene.children) {
      const parts: THREE.BufferGeometry[] = []
      child.traverse((o) => {
        const mesh = o as THREE.Mesh
        if (!mesh.isMesh) return
        const src = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry
        const { position, normal } = src.attributes
        const c = (mesh.material as THREE.MeshStandardMaterial).color
        // the logo's ++ runs from amber to orange
        const ramp = child.name === 'plus_ember'
        const n = position.count
        const [p, nrm, colors] = [new Float32Array(n * 3), new Float32Array(n * 3), new Float32Array(n * 3)]
        for (let i = 0; i < n; i++) {
          p.set([position.getX(i), position.getY(i), position.getZ(i)], i * 3)
          nrm.set([normal.getX(i), normal.getY(i), normal.getZ(i)], i * 3)
          if (ramp) tint.lerpColors(ORANGE, AMBER, clamp01(0.5 - (mesh.matrixWorld.elements[14] + position.getZ(i) * mesh.matrixWorld.elements[10])))
          else tint.copy(c)
          tint.toArray(colors, i * 3)
        }
        const g = new THREE.BufferGeometry()
        g.setAttribute('position', new THREE.BufferAttribute(p, 3))
        g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3))
        g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
        parts.push(g.applyMatrix4(mesh.matrixWorld))
      })
      const merged = mergeGeometries(parts)
      if (merged) kinds.push({ name: child.name, geometry: merged })
    }
    const at = (name: string) => Math.max(0, kinds.findIndex((k) => k.name === name))
    // the logo's ++ leads, the rest is punctuation
    const cast = ['plus_ember', 'key_cream', 'plus_blue', 'cube', 'plus_ember', 'brace', 'key_ink', 'plus_ember', 'cursor', 'key_ember', 'angle', 'plus_blue', 'cube'].map(at)

    const used = kinds.map(() => 0)
    const count = this.high ? 20 : 12
    for (let i = 0; i < count; i++) {
      const kind = cast[(i * 5) % cast.length]
      const r = (k: number) => rand(i * 9 + k)
      const angle = i * 2.39996 + 0.5 // golden angle: even spread, no clumps
      const ring = 0.62 + 0.62 * r(1)
      this.pieces.push({
        kind,
        slot: used[kind]++,
        seed: r(2),
        x: Math.cos(angle) * ring,
        y: Math.sin(angle) * ring,
        z: -80 + 260 * r(5),
        size: 0.5 + 0.85 * r(6) * r(6),
        axis: new THREE.Vector3(r(7) - 0.5, r(8) - 0.2, r(9) - 0.5).normalize(),
        spin: 0.5 + 0.9 * r(10),
      })
    }
    // settle the cloud: nobody overlaps, nobody is cut off, the logo stays free
    const aspect = (window.innerWidth * 0.47) / (window.innerHeight * 0.5)
    const gap = 0.94 * Math.sqrt((4 * aspect) / count)
    for (let pass = 0; pass < 80; pass++) {
      for (const a of this.pieces) {
        for (const b of this.pieces) {
          const dx = (a.x - b.x) * aspect
          const dy = a.y - b.y
          const d = Math.hypot(dx, dy)
          if (a === b || d >= gap || d < 1e-4) continue
          const push = ((gap - d) / d) * 0.25
          a.x += (dx * push) / aspect
          a.y += dy * push
        }
        const centre = Math.hypot(a.x / (aspect < 0.8 ? 0.8 : 0.56), a.y / 0.5)
        if (centre < 1) {
          a.x /= centre
          a.y /= centre
        }
        a.x = Math.min(0.9, Math.max(-0.9, a.x))
        // the scroll hint sits at the bottom, in the middle
        a.y = Math.min(Math.abs(a.x) < 0.52 ? 0.56 : 0.84, Math.max(-0.7, a.y))
      }
    }
    for (const [name, x, upright, turn] of SHELF) {
      const kind = at(name)
      const pose = new THREE.Matrix4().makeRotationY(turn)
      if (upright) pose.multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2))
      const box = new THREE.Box3().setFromBufferAttribute(kinds[kind].geometry.clone().applyMatrix4(pose).attributes.position as THREE.BufferAttribute)
      this.shelf.push({ kind, slot: used[kind]++, x, pose: new THREE.Matrix4().makeTranslation(0, -box.min.y, 0).multiply(pose) })
    }
    kinds.forEach(({ geometry }, k) => {
      const mesh = new THREE.InstancedMesh(geometry, material, Math.max(1, used[k]))
      mesh.count = used[k]
      mesh.frustumCulled = false
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
      const shadow = new THREE.InstancedMesh(geometry, this.shadowMaterial, Math.max(1, used[k]))
      shadow.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
      shadow.count = used[k]
      shadow.frustumCulled = false
      shadow.renderOrder = -1
      this.meshes.push(mesh)
      this.scene.add(mesh)
      this.shadows.push(shadow)
      this.scene.add(shadow)
    })

    document.querySelectorAll<HTMLElement>('[data-flip]').forEach((el) => this.addWall(el))
    this.measure()
    await this.renderer.compileAsync(this.scene, this.camera)
    if (this.disposed) return

    const kick = () => this.kick()
    const measure = () => this.measure()
    window.addEventListener('scroll', kick, { passive: true })
    window.addEventListener('resize', measure)
    document.addEventListener('visibilitychange', kick)
    const ro = new ResizeObserver(measure)
    ro.observe(document.body)
    const theme = new MutationObserver(() => this.paintWalls())
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    this.cleanups.push(
      () => window.removeEventListener('scroll', kick),
      () => window.removeEventListener('resize', measure),
      () => document.removeEventListener('visibilitychange', kick),
      () => ro.disconnect(),
      () => theme.disconnect(),
    )
    this.kick()
  }

  private addWall(el: HTMLElement) {
    const box = new THREE.BoxGeometry(1, 1, 0.16)
    const geometry = new THREE.InstancedBufferGeometry()
    geometry.index = box.index
    geometry.attributes = box.attributes
    const material = new THREE.ShaderMaterial({
      vertexShader: WALL_VERTEX,
      fragmentShader: WALL_FRAGMENT,
      toneMapped: false,
      uniforms: {
        uOrigin: { value: new THREE.Vector2() },
        uSize: { value: 48 },
        uFront: { value: 0 },
        uAmp: { value: 0 },
        uTime: { value: 0 },
        uWidth: { value: 1 },
        uFrom: { value: new THREE.Vector3() },
        uTo: { value: new THREE.Vector3() },
      },
    })
    const mesh = new THREE.Mesh(geometry, material)
    mesh.frustumCulled = false
    this.scene.add(mesh)
    this.walls.push({ el, mesh, rect: { left: 0, top: 0, width: 1, height: 1 } })
    this.paintWalls()
  }

  /** The two colours come from the neighbouring sections, so themes just work. */
  private paintWalls() {
    const probe = document.createElement('canvas').getContext('2d')!
    const read = (el: Element | null, out: THREE.Vector3) => {
      if (!el) return
      probe.fillStyle = getComputedStyle(el).getPropertyValue('--field').trim() || '#000'
      const hex = parseInt(probe.fillStyle.slice(1), 16)
      out.set((hex >> 16) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255)
    }
    for (const { el, mesh } of this.walls) {
      read(el.previousElementSibling, mesh.material.uniforms.uFrom.value)
      read(el.nextElementSibling, mesh.material.uniforms.uTo.value)
    }
    const light = document.documentElement.dataset.theme === 'light'
    this.shadow = light ? 0.17 : 0.4
    // brown shadows look like dirt on the night walls
    this.shadowMaterial.color.set(light ? 0x2a1408 : 0x02040a)
    this.kick()
  }

  private measure() {
    const rect = (el: Element | null): Rect | null => {
      if (!el) return null
      const r = el.getBoundingClientRect()
      return { left: r.left, top: r.top + window.scrollY, width: r.width, height: r.height }
    }
    const canvas = this.renderer.domElement
    const w = Math.max(1, canvas.clientWidth)
    const h = Math.max(1, canvas.clientHeight)
    if (w !== this.w || h !== this.h) {
      this.w = w
      this.h = h
      this.renderer.setSize(w, h, false)
      this.camera.aspect = w / h
      this.camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(h / 2 / CAMERA))
      this.camera.position.set(0, 0, CAMERA)
      this.camera.updateProjectionMatrix()
    }
    this.tunnel = rect(document.querySelector('.tunnel'))
    this.visual = rect(document.querySelector('.hero-visual'))
    this.studio = rect(document.getElementById('studio'))
    this.ledge = rect(document.querySelector('.hero__ledge'))?.height ?? 0
    // relative to the pinned scene, so it is right wherever the page is scrolled
    const pin = document.querySelector('#studio .station__pin')?.getBoundingClientRect()
    const art = document.querySelector('#studio .station__art')?.getBoundingClientRect()
    if (pin && art && this.studio) this.phone = { x: art.left + art.width * 0.5, y: this.studio.top + art.top - pin.top + art.height * 0.5 }
    for (const wall of this.walls) {
      const r = rect(wall.el)!
      const size = Math.min(52, Math.max(26, r.width / 34))
      const cols = Math.ceil(r.width / size)
      const cell = r.width / cols
      const rows = Math.ceil(r.height / cell)
      const step = r.height / rows
      if (wall.rect.width !== r.width || wall.rect.height !== r.height) {
        const cells = new Float32Array(cols * rows * 3)
        for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) cells.set([(x + 0.5) * cell, (y + 0.5) * step, rand(i + 3)], i * 3)
        wall.mesh.geometry.setAttribute('cell', new THREE.InstancedBufferAttribute(cells, 3))
        wall.mesh.geometry.instanceCount = cols * rows
      }
      wall.rect = r
      const u = wall.mesh.material.uniforms
      // a hair over 1:1 so neighbours overlap and no background shines through
      u.uSize.value = Math.max(cell, step) + 0.6
      u.uWidth.value = r.width
    }
    this.kick()
  }

  private active(y: number) {
    const near = (r: Rect | null, pad = 0) => !!r && y + this.h > r.top - pad && y < r.top + r.height + pad
    const shelf = !!this.studio && y + this.h > this.studio.top - this.ledge * 2 && y < this.studio.top + this.h * 0.2
    return near(this.tunnel) || shelf || this.walls.some((w) => near(w.rect, 80))
  }

  private kick() {
    if (this.raf || this.disposed || document.hidden || !(this.shown || this.active(window.scrollY))) return
    this.last = performance.now()
    this.raf = requestAnimationFrame(this.tick)
  }

  private tick = (now: number) => {
    this.raf = 0
    // phones: 30 fps is plenty for idle sway, full rate while scrolling
    if (!this.high && window.scrollY === this.scroll && now - this.last < 30) {
      this.raf = requestAnimationFrame(this.tick)
      return
    }
    const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000))
    this.last = now
    this.time += dt
    this.intro = Math.min(1, this.intro + dt / 1.9)
    const y = window.scrollY
    // a phone that cannot keep up while scrolling gets a coarser canvas, once
    if (!this.high && this.slow >= 0 && y !== this.scroll) {
      this.slow = dt > 0.026 ? this.slow + 1 : 0
      if (this.slow > 14) {
        this.slow = -1
        this.renderer.setPixelRatio(1)
      }
    }
    this.scroll = y
    this.update(y, dt)
    this.renderer.render(this.scene, this.camera)
    this.shown = this.active(y)
    if (this.moving && !this.disposed && !document.hidden && this.shown) this.raf = requestAnimationFrame(this.tick)
  }

  private m = new THREE.Matrix4()
  private q = new THREE.Quaternion()
  private p = new THREE.Vector3()
  private s = new THREE.Vector3()
  private v = new THREE.Matrix4()
  private spin = new THREE.Matrix4()

  /** Writes one piece; its shadow is the same matrix behind a projection. */
  private put(piece: { kind: number; slot: number }, shadow: THREE.Matrix4) {
    this.meshes[piece.kind].setMatrixAt(piece.slot, this.m)
    this.shadows[piece.kind].setMatrixAt(piece.slot, shadow)
  }

  private update(y: number, dt: number) {
    const { w, h, time } = this
    const unit = Math.min(74, Math.max(34, Math.min(w, h * 1.4) * 0.058))
    const { tunnel } = this
    this.moving = (!!tunnel && y < tunnel.top + tunnel.height) || this.walls.some(({ rect }) => y + h > rect.top - 80 && y < rect.top + rect.height + 80)

    for (const piece of this.pieces) {
      let px = 0
      let py = 0
      let scale = 0
      // small pieces hang closer to the wall, so their shadows stay with them
      const depth = unit / 74
      const rest = piece.z * depth - (1 - depth) * 90
      let z = rest
      let turn = time * piece.spin * 0.35 + piece.seed * 6.28

      if (tunnel && y < tunnel.top + tunnel.height) {
        const travel = Math.max(1, tunnel.height - h)
        const t = clamp01((y - tunnel.top) / travel)
        const out = Math.max(0, y - tunnel.top - travel) // stage sliding away
        // arrive from above, staggered, then hang in the air
        const drop = 1 - Math.pow(1 - clamp01(this.intro * 1.7 - piece.seed * 0.7), 4)
        const fly = t * t
        const spread = 1 + fly * 1.5
        // placed where it is seen, not where perspective would push it
        const seen = 1 - rest / CAMERA
        px = piece.x * w * 0.47 * spread * seen
        py = -piece.y * h * 0.5 * spread * seen + (1 - drop) * h * 0.9 + Math.sin(time * 0.7 + piece.seed * 9) * 7 + out
        z = rest + fly * 1300 * (0.55 + piece.seed * 0.6)
        // sway around a readable pose; tumble only on arrival and on the way out
        turn = Math.sin(time * 0.45 * piece.spin + piece.seed * 6.28) * 0.5 + (piece.seed - 0.5) * 0.9 + t * 6 * (piece.seed - 0.3) + (1 - drop) * 4
        scale = unit * piece.size * 1.12 * (z > CAMERA - 160 ? 0 : 1) * (1 - smooth(0.62, 0.95, t))
      }

      this.p.set(px, py, z)
      this.q.setFromAxisAngle(piece.axis, turn)
      this.q.multiply(FACING)
      this.s.setScalar(Math.max(0.0001, scale))
      this.m.compose(this.p, this.q, this.s)
      this.put(piece, this.v.multiplyMatrices(ON_WALL, this.m))
    }
    this.updateShelf(y, dt)
    for (const mesh of [...this.meshes, ...this.shadows]) mesh.instanceMatrix.needsUpdate = true
    // the service cards fly in front of the wall: no shadows on top of them
    const cards = tunnel ? smooth(0, 0.1, (y - tunnel.top) / Math.max(1, tunnel.height - h)) * (1 - smooth(0.9, 1.35, (y - tunnel.top) / Math.max(1, tunnel.height - h))) : 0
    this.shadowMaterial.opacity = this.shadow * (1 - cards)

    for (const { rect, mesh } of this.walls) {
      const screenTop = rect.top - y
      mesh.visible = screenTop < h + 80 && screenTop + rect.height > -80
      if (!mesh.visible) continue
      const u = mesh.material.uniforms
      const amp = Math.min(rect.height * 0.13, 78)
      const pad = amp * 1.5 + u.uSize.value * 1.5
      // the front enters with the wall's bottom edge and leaves the screen with
      // its top edge, so it crosses the whole viewport and no wall stays empty
      const q = Math.min(1.7, Math.max(0, (h - rect.height - screenTop) / Math.max(rect.height * 0.5, h - rect.height)))
      u.uFront.value = rect.height + pad - (rect.height + pad * 2) * q
      u.uAmp.value = amp
      u.uTime.value = time
      u.uOrigin.value.set(rect.left - w / 2, h / 2 - screenTop)
    }
  }

  private updateShelf(y: number, dt: number) {
    const { w, h, visual, studio, ledge, phone } = this
    if (!visual || !studio) return
    const wide = w >= 1024
    const size = wide ? Math.min(88, Math.max(58, visual.width * 0.096)) : Math.min(64, ledge * 0.92, w / 7.8)
    const ground = studio.top - ledge * 0.6 // page y of the middle of the ledge's top
    const seen = ground - y < h
    if (seen && this.land < 1) {
      this.land = Math.min(1, this.land + dt / 1.5)
      this.moving = true
    }
    // leaves when the ledge is well inside the screen, arrives before the studio pins
    const goal = wide ? clamp01((0.68 - (studio.top - y) / h) / 0.56) : 0
    if (this.flight < 0) this.flight = goal
    this.flight += (goal - this.flight) * (1 - Math.exp(-9 * dt))
    if (Math.abs(goal - this.flight) < 0.0005) this.flight = goal
    else this.moving = true

    this.shelf.forEach((piece, i) => {
      const l = clamp01(this.land * 1.55 - i * 0.11)
      const drop = Math.pow(1 - l, 3) * Math.abs(Math.cos(l * Math.PI * 2.5)) * 190
      const q = clamp01((this.flight - i * 0.09) / 0.55)
      // the whole row stays on screen, also where the workstation hugs the edge
      const half = size * 3.85
      const middle = Math.min(w - half, Math.max(half, visual.left + visual.width * 0.5))
      const x0 = middle + piece.x * size
      // straight up first, clear of its neighbours, then over and down into the phone
      const x = x0 + (phone.x - x0) * smooth(0.42, 1, q)
      const page = ground + (phone.y - ground) * q * q * (2.9 * q - 1.9)
      const scale = size * smooth(0, 0.12, l) * (1 - smooth(0.78, 1, q))
      const stand = (py: number, pz: number) => this.v.makeTranslation(x - w / 2, h / 2 - (py - y), pz).multiply(LEDGE_VIEW)

      // tumbles around its own middle
      this.q.setFromAxisAngle(this.s.set(0.5, 0.3, i % 2 ? -0.8 : 0.8).normalize(), smooth(0.12, 1, q) * 5.5)
      this.spin.compose(this.p.set(0, 0.42, 0), this.q, this.s.setScalar(1)).multiply(this.m.makeTranslation(0, -0.42, 0))
      this.m.copy(stand(page - drop, Math.sin(q * Math.PI) * 230)).scale(this.s.setScalar(Math.max(0.0001, scale))).multiply(this.spin).multiply(piece.pose)

      // on the ledge first, on the wall once it is in the air
      if (q < 0.16) {
        const near = (1 - drop / 190) * (1 - smooth(0, 0.16, q))
        this.put(piece, stand(ground, 0).scale(this.s.setScalar(Math.max(0.0001, scale * near))).multiply(ON_LEDGE).multiply(piece.pose))
      } else this.put(piece, this.v.multiplyMatrices(ON_WALL, this.m).scale(this.s.setScalar(Math.max(0.0001, smooth(0.16, 0.4, q)))))
    })
  }

  dispose() {
    if (this.disposed) return
    this.disposed = true
    cancelAnimationFrame(this.raf)
    this.cleanups.forEach((c) => c())
    this.meshes.forEach((m) => m.geometry.dispose())
    ;(this.meshes[0]?.material as THREE.Material | undefined)?.dispose()
    this.shadowMaterial.dispose()
    this.walls.forEach(({ mesh }) => {
      mesh.geometry.dispose()
      mesh.material.dispose()
    })
    this.env?.dispose()
    this.renderer.dispose()
    this.renderer.forceContextLoss()
  }
}
