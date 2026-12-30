import { useEffect, useRef, useState } from "react";

import type { IconName } from "../Icon";
import { Icon } from "../Icon";

import "./perspective-tunnel-hero.css";

/**
 * Perspective tunnel opening.
 *
 * A brand panel sits dead centre while the page is at the top. Scroll and it
 * dissolves into a corridor: service cards rush past the camera on a golden-
 * angle spiral, the guide rings expand, and the corridor washes out into the
 * hero below.
 *
 * Adapted from the 21st.dev "perspective tunnel" hero for this site:
 *  • no framer-motion — one rAF pass writes transforms, like works-wheel
 *  • no Tailwind — the panel styles live in the co-located CSS file
 *  • page scroll drives it through a sticky stage, so touch, keyboard,
 *    trackpads and the scrollbar all work and nothing is hijacked
 *  • no external images; the panels are built from the site's own service
 *    data, icons and colour tokens
 *  • reduced motion / data-saver callers simply do not mount it
 */

export interface PerspectiveTunnelItem {
  key: string;
  /** The offering itself — the line the reader should take away. */
  title: string;
  /** Category kicker above it (Web, Apps, Documents…). */
  meta: string;
  icon: IconName;
  /** Rendered object shown large on the card; falls back to the icon. */
  image?: string;
  tone?: "ember" | "volt" | "violet";
  /** Extra travel time through the corridor, so the card can be read. */
  linger?: number;
}

interface PerspectiveTunnelProps {
  items: PerspectiveTunnelItem[];
  eyebrow: string;
  tagline: string;
  hint: string;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** 0 before `a`, 1 after `b`, smooth in between. */
const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a || 1));
  return t * t * (3 - 2 * t);
};

const GOLDEN = 137.5 * (Math.PI / 180);

export function PerspectiveTunnel({
  items,
  eyebrow,
  tagline,
  hint,
}: PerspectiveTunnelProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const cardsWrapRef = useRef<HTMLDivElement>(null);
  const visualRef = useRef<HTMLDivElement>(null);
  const centerRef = useRef<HTMLDivElement>(null);
  const ringARef = useRef<HTMLDivElement>(null);
  const ringBRef = useRef<HTMLDivElement>(null);
  const flashRef = useRef<HTMLDivElement>(null);
  const outroRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const cardsRef = useRef<Array<HTMLDivElement | null>>([]);

  const [compact, setCompact] = useState(() =>
    window.matchMedia("(max-width: 1023px)").matches,
  );
  const [size, setSize] = useState({ w: 0, h: 0 });
  // Panels are the bulk of the first render and the opening frame only needs
  // the mark, so they mount after the page is idle — never during a scroll,
  // where a mount would land inside the reader's first frame of movement.
  const [showCards, setShowCards] = useState(false);

  const base = items.slice(0, compact ? 3 : Math.min(items.length, 8));
  const shown = [...base, ...base].map((item, i) => ({
    ...item,
    key: `${item.key}-${i >= base.length ? "b" : "a"}`,
  }));
  const lingerKey = shown.map((item) => item.linger ?? 0).join("|");
  const cardWidth = size.w
    ? Math.round(
        compact
          ? Math.min(172, Math.max(120, size.w * 0.38))
          : Math.min(272, Math.max(178, size.w * 0.17)),
      )
    : 220;

  // Measure once and on resize only. Nothing per-frame reads layout.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const read = () => {
      setSize({ w: stage.clientWidth, h: stage.clientHeight });
      setCompact(window.matchMedia("(max-width: 1023px)").matches);
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(stage);
    return () => ro.disconnect();
  }, []);

  // Mount the corridor after the idle mark. The wrapper stays `display: none`
  // until the first panel needs to move, so this costs no layout or paint.
  useEffect(() => {
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === "function") {
      const id = w.requestIdleCallback(() => setShowCards(true), { timeout: 600 });
      return () => w.cancelIdleCallback?.(id);
    }
    const id = window.setTimeout(() => setShowCards(true), 260);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage || !size.w) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const count = shown.length;
    const lingers = shown.map((item) => item.linger ?? 0);
    const w = size.w;
    const h = size.h;
    const mobile = compact;

    let frame = 0;
    let running = false;
    let onScreen = true;
    let last = 0;
    let target = 0;
    let scrollOut = 0;
    // null until the first measurement, so landing mid-page does not replay
    // the whole tunnel from zero.
    let smooth: number | null = null;

    let pointerX = 0;
    let pointerY = 0;
    let pointerTargetX = 0;
    let pointerTargetY = 0;

    const farZ = mobile ? -1150 : -1650;
    const nearZ = mobile ? 380 : 520;
    const pan = mobile ? 14 : 38;

    const measure = () => {
      const rect = section.getBoundingClientRect();
      const travel = Math.max(1, section.offsetHeight - stage.offsetHeight);
      const scrolled = -rect.top;
      target = clamp01(scrolled / travel);
      // Once the pin releases, the stage starts sliding out. Fade it as it
      // leaves instead of showing a dead glowing band above the hero.
      scrollOut =
        scrolled > travel
          ? clamp01((scrolled - travel) / (stage.offsetHeight * 0.85))
          : 0;
      if (target > 0.002) setShowCards(true);
      if (!running && onScreen && !document.hidden) start();
    };

    const draw = (now: number) => {
      if (!running) return;
      frame = requestAnimationFrame(draw);
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;

      if (smooth === null) {
        smooth = target;
      } else {
        smooth += (target - smooth) * (1 - Math.exp(-10 * dt));
        if (Math.abs(target - smooth) < 0.0002) smooth = target;
      }
      const p = smooth;

      pointerX += (pointerTargetX - pointerX) * (1 - Math.exp(-8 * dt));
      pointerY += (pointerTargetY - pointerY) * (1 - Math.exp(-8 * dt));

      const exitFade = 1 - smoothstep(0.9, 1, p);

      // The panels are the most expensive thing in the first frame (gradients,
      // shadows and 3D layers). Keep them out of the paint until the corridor
      // actually starts moving, so the centred logo is the only LCP candidate.
      if (cardsWrapRef.current) {
        cardsWrapRef.current.style.display = p > 0.005 ? "block" : "none";
      }

      if (visualRef.current) {
        visualRef.current.style.opacity = String(1 - scrollOut);
      }

      if (centerRef.current) {
        // The panel dissolves into the corridor as the first cards arrive.
        const out = 1 - smoothstep(0.08, 0.28, p);
        centerRef.current.style.opacity = String(out);
        centerRef.current.style.transform =
          `translate3d(-50%, calc(-50% - ${p * 56}px), 0) ` +
          `scale(${1 + p * 0.24})`;
      }

      if (ringARef.current) {
        ringARef.current.style.transform =
          `translate(-50%, -50%) rotate(${p * 120}deg) scale(${1 + p * 0.9})`;
      }
      if (ringBRef.current) {
        ringBRef.current.style.transform =
          `translate(-50%, -50%) rotate(${-p * 84}deg) scale(${1 + p * 0.5})`;
      }

      if (flashRef.current) {
        const flash =
          smoothstep(0.58, 0.86, p) * (1 - smoothstep(0.88, 0.98, p));
        flashRef.current.style.opacity = String(flash * (mobile ? 0.34 : 0.45));
        flashRef.current.style.transform =
          `translate(-50%, -50%) scale(${0.25 + flash * 1.6})`;
      }

      if (outroRef.current) {
        const outro = smoothstep(0.8, 0.95, p);
        outroRef.current.style.opacity = String(outro);
        outroRef.current.style.transform =
          `translate3d(-50%, calc(-50% + ${(1 - outro) * 14}px), 0) ` +
          `scale(${0.94 + outro * 0.06})`;
      }

      for (let i = 0; i < count; i++) {
        const card = cardsRef.current[i];
        if (!card) continue;

        // Each panel has its own departure slot, so they stream rather than
        // arrive as one wall. The selected card can ask for a slower pass.
        const start = 0.08 + (i / Math.max(1, count)) * 0.44;
        const local = clamp01((p - start) / (0.44 + (lingers[i] ?? 0)));
        const z = farZ + (nearZ - farZ) * local;

        const angle = i * GOLDEN;
        const radiusX = w * (mobile ? 0.30 + (i % 3) * 0.05 : 0.26 + (i % 3) * 0.07);
        const radiusY = h * (mobile ? 0.17 + (i % 2) * 0.06 : 0.23 + (i % 2) * 0.08);
        const x = Math.cos(angle) * radiusX - pointerX * pan;
        const y = Math.sin(angle) * radiusY - pointerY * pan;
        const rot = (i % 2 === 0 ? 1 : -1) * (2.5 + (i % 5) * 1.8);

        // The panel leaves early enough to stay legible: by the time the
        // perspective pushes it past the frame edge it is almost gone. Phones
        // get an earlier fade because their orbit reaches the edge sooner.
        const fadeIn = local < 0.16 ? local / 0.16 : 1;
        const fadeOutFrom = mobile ? 0.58 : 0.7;
        const fadeOut =
          local > fadeOutFrom ? (1 - local) / (1 - fadeOutFrom) : 1;
        const alpha = clamp01(fadeIn) * clamp01(fadeOut) * exitFade;

        card.style.transform =
          `translate3d(calc(-50% + ${x.toFixed(1)}px), ` +
          `calc(-50% + ${y.toFixed(1)}px), ${z.toFixed(1)}px) ` +
          `rotateZ(${rot}deg)`;
        card.style.opacity = alpha.toFixed(3);
        card.style.zIndex = String(1 + Math.round(local * 100));
      }

      if (hintRef.current) {
        hintRef.current.style.opacity = String(1 - smoothstep(0.02, 0.11, p));
      }

      // Nothing else moves on its own (the hint pulse is CSS), so park the
      // loop once the scroll and pointer have settled. A scroll, resize or
      // pointer move starts it again from `measure`.
      if (
        Math.abs(target - p) < 0.0004 &&
        Math.abs(pointerTargetX - pointerX) < 0.001 &&
        Math.abs(pointerTargetY - pointerY) < 0.001
      ) {
        stop();
      }
    };

    const start = () => {
      if (running || !onScreen || document.hidden) return;
      running = true;
      last = performance.now();
      frame = requestAnimationFrame(draw);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(frame);
    };

    measure();
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);

    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const onPointer = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      pointerTargetX = (event.clientX / window.innerWidth - 0.5) * 2;
      pointerTargetY = (event.clientY / window.innerHeight - 0.5) * 2;
      if (!running && onScreen && !document.hidden) start();
    };
    if (fine) window.addEventListener("pointermove", onPointer, { passive: true });

    const io = new IntersectionObserver(
      ([entry]) => {
        onScreen = entry.isIntersecting;
        if (onScreen) start();
        else stop();
      },
      { rootMargin: "8% 0px" },
    );
    io.observe(section);

    const onVisibility = () => {
      if (document.hidden) stop();
      else start();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      stop();
      io.disconnect();
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [compact, size.w, size.h, shown.length, lingerKey]);

  return (
    <section id="top" ref={sectionRef} className="tunnel" aria-label={eyebrow}>
      <div className="tunnel__sticky">
        <div className="tunnel__visual" ref={visualRef} aria-hidden="true">
          <div className="tunnel__bg" />
          <div className="tunnel__grid" />
          <div className="tunnel__ring tunnel__ring--a" ref={ringARef} />
          <div className="tunnel__ring tunnel__ring--b" ref={ringBRef} />
          <div className="tunnel__flash" ref={flashRef} />

          <div className="tunnel__stage" ref={stageRef}>
            <div className="tunnel__cards" ref={cardsWrapRef}>
              {showCards &&
                shown.map((item, i) => (
                  <div
                    key={item.key}
                    ref={(node) => {
                      cardsRef.current[i] = node;
                    }}
                    className="tunnel__card"
                    data-tone={item.tone ?? "ember"}
                    style={{ width: cardWidth }}
                  >
                    <div className="tunnel__card-inner">
                      <span className="tunnel__card-glow" />
                      <span className="tunnel__card-glyph">
                        {item.image ? (
                          <img src={item.image} width={440} height={440} alt="" decoding="async" />
                        ) : (
                          <Icon name={item.icon} size={112} />
                        )}
                      </span>
                      <span className="tunnel__card-top">
                        <span className="tunnel__card-icon">
                          <Icon name={item.icon} size={18} />
                        </span>
                        <span className="tunnel__card-num mono">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                      </span>
                      <span className="tunnel__card-text">
                        <span className="tunnel__card-kicker mono">{item.meta}</span>
                        <strong>{item.title}</strong>
                      </span>
                    </div>
                  </div>
                ))}
            </div>

            <div className="tunnel__center" ref={centerRef}>
              <span className="tunnel__logo" aria-hidden="true" />
              <span className="tunnel__rule" />
              <p className="tunnel__tagline">{tagline}</p>
              <p className="tunnel__eyebrow mono">{eyebrow}</p>
            </div>

            <div className="tunnel__outro" ref={outroRef}>
              <span className="tunnel__outro-mark mono">++</span>
              <p>{tagline}</p>
            </div>
          </div>

          <div className="tunnel__vignette" />
        </div>

        <div className="tunnel__hint" ref={hintRef} aria-hidden="true">
          <span>{hint}</span>
          <i className="tunnel__hint-line" />
        </div>
      </div>
    </section>
  );
}

export default PerspectiveTunnel;
