"use client";

// A portfolio index built as a wheel you turn.
//
// At rest the work sits in a ring around a title, each card tangent to the
// circle. The first notch of scroll blows the ring open into a vertical drum:
// the card at the front lies flat and full size, the ones above and below
// rotate away into hard perspective and run off the top and bottom of the
// frame. Keep turning and the drum carries the next piece round to the front.
//
// The whole thing is one number - `turn` - read by a single rAF pass that writes
// transforms straight to the DOM. 0 is the ring, 1 is the drum with item 0 at
// the front, and every whole number after that is one more item turned past.
//
// Adapted for Cyber++: no Tailwind dependency (the site ships its own design
// tokens), cover art can be any React node, and a piece can open a project
// dialog instead of navigating.
import * as React from "react";

import { cn } from "@/lib/utils";

import "./works-wheel.css";

export interface WorksWheelItem {
  /** Stable key. Falls back to the title. */
  key?: string;
  /** Project name. Shown beside the front card and in the index. */
  title: string;
  /** Cover art. Any src an <img> takes. */
  image?: string;
  /** Custom cover, used instead of `image` (e.g. an illustrated preview). */
  preview?: React.ReactNode;
  /** Small label on the card, e.g. the project category. */
  meta?: string;
  /** Optional badge, e.g. "Example". */
  badge?: string;
  /** Where the card links to. Omit when `onSelect` handles the click. */
  href?: string;
}

export interface WorksWheelProps extends Omit<
  React.ComponentPropsWithoutRef<"section">,
  "children" | "onSelect"
> {
  items: WorksWheelItem[];
  /** Sits in the middle of the ring. @default undefined */
  label?: string;
  /** Label on the card's hover affordance. Omit to drop it. @default undefined */
  action?: string;
  /** Small instruction under the index. Omit to drop it. @default undefined */
  hint?: string;
  /** Called when a card is activated with a click, tap, Enter or Space. */
  onSelect?: (index: number) => void;
  /** Drive the wheel from page scroll instead of catching wheel gestures. */
  scrollDriven?: boolean;
  /** In scroll mode, the index asks the page to scroll to a project. */
  onIndexSelect?: (index: number) => void;
}

export interface WorksWheelHandle {
  /** 0 = ring, 1 = last project at the front. Values in between ease there. */
  setProgress: (progress: number) => void;
}

/* Geometry. The card is measured against the stage; everything else is measured
   against the card, so a narrow stage - where the card is capped by width, not
   height - scales the whole wheel down with it instead of leaving a small card
   swinging on a huge drum. The three that matter are tuned together: STEP
   against DRUM sets how hard the neighbours rotate away, and DRUM against LENS
   decides whether they land inside the frame or run off it. */
const CARD_H = 0.38; // front card height, of the stage
const CARD_MAX_W = 0.34; // ... but never wider than this much of the stage
const CARD_RATIO = 1.45; // card width / height
const STEP = 40; // degrees between cards on the drum
const DRUM = 2.22; // drum radius, in card heights - and everything below likewise
const LENS = 2.7; // perspective distance
const RING_R = 1.14; // ring radius
/* The drum alone hangs the work on a plumb line. It isn't one: the strip curves
   away round an arc whose centre sits off to the LEFT, so the piece at the front
   is at the arc's near point - dead centre - and its neighbours have already
   swung back left as well as up and down. BOW is that arc's radius; nothing else
   makes the difference between a stack of cards and a wheel seen side on. */
const BOW = 1.82;
const TITLE = 0.124; // ring label and front-card title
const INDEX = 0.04; // the index down the right-hand side
/** Items either side of the front still worth drawing. Past this a card is
    edge-on, and further round it would stack up on the vanishing point. */
const CULL = 1.6;

/** How much of a wheel-notch or a dragged pixel counts as one item. */
const WHEEL_UNITS = 900;
const DRAG_UNITS = 420;
/** Quiet time after the last wheel event before the wheel settles on an item. */
const SETTLE = 140;
/** Fraction of the remaining distance closed each frame. 1 = no smoothing. */
const EASE = 0.12;

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

type Stage = { w: number; h: number };

const rad = (deg: number) => (deg * Math.PI) / 180;

/** How far left the arc has carried something that has turned `drumDeg` off the
    front. Zero at the front, so the piece being read stays centred. */
const bowAt = (drumDeg: number, bow: number) =>
  -bow * (1 - Math.cos(rad(drumDeg)));

/** Both states in one chain: the ring terms fall away as `m` reaches the drum,
    and the drum terms are still zero while the ring is up. The bow is applied
    first, in the wheel's own plane, so it slides the card sideways rather than
    turning with it - and perspective still shrinks it with distance. */
function place(
  ringDeg: number,
  drumDeg: number,
  ringR: number,
  drumR: number,
  bow: number,
  m: number,
) {
  return (
    `translateX(${m * bowAt(drumDeg, bow)}px)` +
    ` rotateZ(${(1 - m) * ringDeg}deg) translateY(${-(1 - m) * ringR}px)` +
    ` rotateX(${m * drumDeg}deg) translateZ(${m * drumR}px)`
  );
}

export const WorksWheel = React.forwardRef<WorksWheelHandle, WorksWheelProps>(
  function WorksWheel(
    {
      items,
      label = "Works '26",
      action = "View",
      hint,
      onSelect,
      scrollDriven = false,
      onIndexSelect,
      className,
      ...props
    },
    ref,
  ) {
  const stageRef = React.useRef<HTMLDivElement>(null);
  const wheelRef = React.useRef<HTMLDivElement>(null);
  const cardRefs = React.useRef<(HTMLElement | null)[]>([]);
  const labelRef = React.useRef<HTMLDivElement>(null);
  const titleRef = React.useRef<HTMLDivElement>(null);
  const drag = React.useRef<number | null>(null);
  const pointerId = React.useRef<number | null>(null);
  const dragged = React.useRef(false);
  const settling = React.useRef(0);
  const rootId = React.useId().replace(/[^a-zA-Z0-9_-]/g, "");

  // The wheel's position, and where it is heading. Only `active` is state -
  // everything else is written to the DOM, so turning the wheel is not a render.
  const turn = React.useRef(0);
  const target = React.useRef(0);
  const [active, setActive] = React.useState(0);
  const [stage, setStage] = React.useState<Stage>({ w: 0, h: 0 });

  const count = items.length;
  const last = Math.max(count - 1, 0);

  // Read after mount, not during render: the server has no matchMedia, and
  // branching on it inline is a hydration mismatch. Reduced motion drops the
  // easing, so the wheel lands where it is put instead of gliding there.
  const [reduced, setReduced] = React.useState(false);
  React.useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const read = () => setReduced(query.matches);
    read();
    query.addEventListener("change", read);
    return () => query.removeEventListener("change", read);
  }, []);

  React.useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const read = () => setStage({ w: el.clientWidth, h: el.clientHeight });
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // A filter change swaps the deck. Put the new first piece at the front.
  React.useEffect(() => {
    turn.current = 0;
    target.current = 0;
  }, [count]);

  const metrics = React.useMemo(() => {
    const { w, h } = stage;
    const maxCardW = w < 640 ? 0.6 : w < 960 ? 0.42 : CARD_MAX_W;
    const cardW = Math.min(h * CARD_H * CARD_RATIO, w * maxCardW);
    const cardH = cardW / CARD_RATIO;
    const drumR = cardH * DRUM;
    // The ring has to clear the stage: pull its radius in when the card is
    // large relative to the frame, then shrink the cards to close the loop.
    const fitHalf = h * 0.45;
    let ringR = Math.max(
      cardH * 0.6,
      Math.min(cardH * RING_R, fitHalf - cardH * 0.5),
    );
    const scaleFor = (radius: number) =>
      count
        ? clamp((((2 * Math.PI * radius) / count) * 0.82) / (cardW || 1), 0.16, 1)
        : 1;
    let ringScale = scaleFor(ringR);
    // Wide cards on a narrow stage also run off the sides once rotated.
    const spread =
      count <= 2 ? 0 : count % 2 === 0 ? 1 : Math.cos(Math.PI / (2 * count));
    const overX =
      ringR * spread + (cardW * ringScale) / 2 - (w * 0.5 - cardH * 0.08);
    if (overX > 0) {
      ringR = Math.max(cardH * 0.5, ringR - overX);
      ringScale = scaleFor(ringR);
    }
    // Close the ring without touching: adjacent card centres are a chord
    // apart, so cap the card at that chord against its full diagonal.
    if (count > 1) {
      const chord = 2 * ringR * Math.sin(Math.PI / count);
      const maxFit = chord / (Math.hypot(cardW, cardH) * 1.06);
      ringScale = Math.min(ringScale, maxFit);
    }
    ringScale = clamp(ringScale, 0.16, 1);
    return {
      cardW,
      cardH,
      ringR,
      ringScale,
      drumR,
      bow: cardH * BOW,
      depth: cardH * LENS,
      title: cardH * TITLE,
      index: cardH * INDEX,
    };
  }, [stage, count]);

  // One pass per frame: ease toward the target, then write every transform.
  // Skip all DOM writes while idle or off-screen; the rAF stays parked so a
  // scroll/target change picks up on the next frame without extra listeners.
  React.useEffect(() => {
    if (!stage.h) return;
    let frame = 0;
    let settled = false;
    let visible = true;
    let lastActive = -1;
    const { ringR, ringScale, drumR, bow } = metrics;

    const draw = () => {
      frame = requestAnimationFrame(draw);
      if (!visible) return;
      const gap = target.current - turn.current;
      if (Math.abs(gap) < 0.0005) {
        if (settled) return;
        turn.current = target.current;
      } else {
        turn.current += gap * (reduced ? 1 : EASE);
        settled = false;
      }

      const t = turn.current;
      const m = clamp(t, 0, 1);
      const pos = Math.max(0, t - 1);

      // The drum is pulled back so its front face lands on the picture plane.
      // That set-back has to arrive with the drum, or the ring would sit at the
      // far side of the perspective and render at half its size.
      if (wheelRef.current) {
        wheelRef.current.style.transform = `translateZ(${-m * drumR}px)`;
      }

      for (let i = 0; i < count; i++) {
        const d = i - pos;
        const drumDeg = d * STEP;
        const card = cardRefs.current[i];
        if (card) {
          card.style.transform = place(
            d * (360 / count),
            drumDeg,
            ringR,
            drumR,
            bow,
            m,
          );
          // Culled by distance, not by angle: at a full turn the far side comes
          // back round to face us, and everything past the neighbours lands on
          // the vanishing point in a heap.
          let alpha = 1;
          if (m > 0.0001 && i !== 0) {
            // The ring folds into the drum along paths that cross in the
            // middle. Fade the side cards out before that crossing, then let
            // them arrive as neighbours once the front card has landed.
            alpha =
              m < 0.5
                ? clamp(1 - m / 0.08, 0, 1)
                : clamp((m - 0.92) / 0.08, 0, 1);
          }
          if (m > 0.5 && Math.abs(d) > CULL) alpha = 0;
          card.style.opacity = String(alpha);
          card.style.zIndex = String(Math.round(100 - Math.abs(d) * 2));
        }
        const face = card?.firstElementChild as HTMLElement | null;
        if (face) face.style.transform = `scale(${lerp(ringScale, 1, m)})`;
      }

      if (labelRef.current)
        labelRef.current.style.opacity = String(clamp(1 - m / 0.25, 0, 1));
      if (titleRef.current)
        titleRef.current.style.opacity = String(clamp((m - 0.8) / 0.2, 0, 1));
      const near = clamp(Math.round(pos), 0, last);
      if (near !== lastActive) {
        lastActive = near;
        setActive(near);
      }
      settled = Math.abs(target.current - turn.current) < 0.0005;
    };

    const host = stageRef.current;
    const io = host
      ? new IntersectionObserver(
          ([entry]) => {
            visible = entry.isIntersecting;
          },
          { rootMargin: "160px" },
        )
      : null;
    if (host && io) io.observe(host);

    frame = requestAnimationFrame(draw);
    return () => {
      io?.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [metrics, stage.h, count, last, reduced]);

  const to = React.useCallback(
    (next: number) => {
      target.current = clamp(next, 0, last + 1);
    },
    [last],
  );

  React.useImperativeHandle(
    ref,
    () => ({
      setProgress(progress: number) {
        target.current = clamp(progress, 0, 1) * (last + 1);
      },
    }),
    [last],
  );

  // Native listener, because the wheel has to be cancellable - and it only
  // cancels while it still has somewhere to go, so the page scrolls on at
  // either end instead of trapping the reader.
  React.useEffect(() => {
    if (scrollDriven) return;
    const el = stageRef.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
      const next = target.current + event.deltaY / WHEEL_UNITS;
      if (next > 0 && next < last + 1) event.preventDefault();
      to(next);
      // A wheel gesture arrives as a burst of events with no end of its own, so
      // the rest position is whatever notch it happened to stop on. Left there
      // the drum sits between two cards - nothing at the front, and the pair
      // either side of the gap both turned half away. Settle onto an item.
      window.clearTimeout(settling.current);
      settling.current = window.setTimeout(
        () => to(Math.round(target.current)),
        SETTLE,
      );
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", onWheel);
      window.clearTimeout(settling.current);
    };
  }, [to, last, scrollDriven]);

  const step = (delta: number) => {
    if (scrollDriven && onIndexSelect) {
      const from = turn.current < 0.5 ? -1 : active;
      onIndexSelect(clamp(from + delta, 0, last));
      return;
    }
    to(Math.round(target.current) + delta);
  };

  return (
    <section
      aria-label={label}
      dir="ltr"
      className={cn(
        "works-wheel",
        scrollDriven && "works-wheel--scroll",
        className,
      )}
      {...props}
    >
      <div
        ref={stageRef}
        tabIndex={0}
        role="listbox"
        aria-label={label}
        aria-activedescendant={`works-wheel-${rootId}-${active}`}
        className="works-wheel__stage"
        style={{ perspective: `${metrics.depth}px` }}
        onPointerDown={
          scrollDriven
            ? undefined
            : (event) => {
                drag.current = event.clientY;
                pointerId.current = event.pointerId;
                dragged.current = false;
              }
        }
        onPointerMove={
          scrollDriven
            ? undefined
            : (event) => {
                if (drag.current === null) return;
                const delta = drag.current - event.clientY;
                if (Math.abs(delta) > 2) {
                  if (!dragged.current && pointerId.current !== null) {
                    // Capture only once a drag actually starts, so a plain tap
                    // still reaches the card underneath and opens the project.
                    event.currentTarget.setPointerCapture(pointerId.current);
                  }
                  dragged.current = true;
                }
                to(target.current + delta / DRAG_UNITS);
                drag.current = event.clientY;
              }
        }
        onPointerUp={
          scrollDriven
            ? undefined
            : () => {
                // Land on an item rather than between two.
                drag.current = null;
                pointerId.current = null;
                if (target.current > 1) to(Math.round(target.current));
              }
        }
        onPointerCancel={
          scrollDriven
            ? undefined
            : () => {
                drag.current = null;
                pointerId.current = null;
              }
        }
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowRight") {
            step(1);
          } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
            step(-1);
          } else if (event.key === "Home") {
            if (scrollDriven && onIndexSelect) onIndexSelect(0);
            else to(1);
          } else if (event.key === "End") {
            if (scrollDriven && onIndexSelect) onIndexSelect(last);
            else to(last + 1);
          } else return;
          event.preventDefault();
        }}
      >
        <div ref={wheelRef} className="works-wheel__drum">
          {items.map((item, i) => {
            const Tag = (item.href ? "a" : "button") as "a";
            return (
              <Tag
                key={item.key ?? item.title}
                id={`works-wheel-${rootId}-${i}`}
                role="option"
                aria-selected={i === active}
                aria-label={
                  onSelect && action ? `${action}: ${item.title}` : item.title
                }
                href={item.href}
                type={item.href ? undefined : "button"}
                tabIndex={i === active ? 0 : -1}
                ref={(node: HTMLElement | null) => {
                  cardRefs.current[i] = node;
                }}
                onClick={() => {
                  if (dragged.current) {
                    dragged.current = false;
                    return;
                  }
                  onSelect?.(i);
                }}
                className="works-wheel__card"
                style={{
                  width: metrics.cardW,
                  height: metrics.cardH,
                  marginLeft: -metrics.cardW / 2,
                  marginTop: -metrics.cardH / 2,
                }}
              >
                <span className="works-wheel__face">
                  <span className="works-wheel__media">
                    {item.preview ??
                      (item.image ? (
                        <img
                          src={item.image}
                          alt=""
                          draggable={false}
                          className="works-wheel__img"
                        />
                      ) : null)}
                  </span>
                  {item.meta ? (
                    <span className="works-wheel__meta">{item.meta}</span>
                  ) : null}
                  {item.badge ? (
                    <span className="works-wheel__badge">{item.badge}</span>
                  ) : null}
                  {action ? (
                    <span className="works-wheel__action">
                      <svg
                        viewBox="0 0 12 12"
                        className="works-wheel__action-icon"
                        aria-hidden="true"
                      >
                        <path
                          d="M3 9 9 3M4 3h5v5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                      {action}
                    </span>
                  ) : null}
                </span>
              </Tag>
            );
          })}
        </div>
      </div>

      {/* Ring title and front-card title trade places across the transition.
          Type is sized off the measured stage, not vh, so the wheel keeps its
          proportions inside a card as well as at full bleed. */}
      <div
        ref={labelRef}
        className="works-wheel__label"
        style={{ fontSize: metrics.title }}
        aria-hidden="true"
      >
        {label}
      </div>
      <div
        ref={titleRef}
        className="works-wheel__title"
        style={{ fontSize: metrics.title }}
        aria-hidden="true"
      >
        {items[active]?.title}
      </div>

      <div className="works-wheel__side">
        <ol
          className="works-wheel__index"
          style={{ fontSize: metrics.index }}
          aria-label={label}
        >
          {items.map((item, i) => (
            <li key={item.key ?? item.title}>
              <button
                type="button"
                onClick={() => {
                  if (onIndexSelect) onIndexSelect(i);
                  else to(i + 1);
                }}
                className={cn(
                  "works-wheel__index-btn",
                  i === active && "is-active",
                )}
              >
                {item.title}
              </button>
            </li>
          ))}
        </ol>
        {hint ? (
          <p className="works-wheel__hint" style={{ fontSize: metrics.index }}>
            {hint}
          </p>
        ) : null}
      </div>
    </section>
  );
});

export default WorksWheel;
