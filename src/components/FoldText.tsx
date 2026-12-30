"use client";

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  type CSSProperties,
} from "react";
import "./FoldText.css";

const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

export type FoldTextStyle = "paper" | "blinds" | "flip";
export type FoldTextSplitBy = "char" | "word" | "line";
export type FoldTextHinge = "top" | "bottom" | "left" | "right";
export type FoldTextTrigger = "mount" | "hover" | "scroll" | "loop";
export type FoldTextStaggerFrom = "start" | "center" | "end" | "edges" | "random";

export interface FoldTextProps {
  text?: string;
  splitBy?: FoldTextSplitBy;
  hinge?: FoldTextHinge;
  foldStyle?: FoldTextStyle;
  duration?: number;
  stagger?: number;
  staggerFrom?: FoldTextStaggerFrom;
  foldAngle?: number;
  ease?: string;
  perspective?: number;
  creaseShading?: number;
  trigger?: FoldTextTrigger;
  loopDelay?: number;
  hoverRefold?: boolean;
  refoldRadius?: number;
  refoldAngle?: number;
  fontSize?: string | number;
  fontWeight?: string | number;
  color?: string;
  className?: string;
  style?: CSSProperties;
}

const HINGES: Record<
  FoldTextHinge,
  { origin: string; axis: "rotateX" | "rotateY"; sign: number }
> = {
  top: { origin: "50% 0%", axis: "rotateX", sign: -1 },
  bottom: { origin: "50% 100%", axis: "rotateX", sign: 1 },
  left: { origin: "0% 50%", axis: "rotateY", sign: 1 },
  right: { origin: "100% 50%", axis: "rotateY", sign: -1 },
};

const SLATS: Record<
  "rotateX" | "rotateY",
  { origins: [string, string]; clips: [string, string] }
> = {
  rotateX: {
    origins: ["50% 25%", "50% 75%"],
    clips: ["inset(-40% -20% 50% -20%)", "inset(50% -20% -40% -20%)"],
  },
  rotateY: {
    origins: ["25% 50%", "75% 50%"],
    clips: ["inset(-40% 50% -40% -20%)", "inset(-40% -20% -40% 50%)"],
  },
};

const FOLD_STYLES: FoldTextStyle[] = ["paper", "blinds", "flip"];
const SLAT_DELAY = 0.24;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

function getEaseFn(name: string): (t: number) => number {
  switch (name) {
    case "power1.out":
      return (t) => 1 - (1 - t) ** 2;
    case "power1.in":
      return (t) => t ** 2;
    case "power2.out":
      return (t) => 1 - (1 - t) ** 3;
    case "power2.in":
      return (t) => t ** 3;
    case "power4.out":
      return (t) => 1 - (1 - t) ** 4;
    case "none":
    case "linear":
      return (t) => t;
    case "power3.out":
    default:
      return (t) => 1 - (1 - t) ** 3;
  }
}

function computeDelays(
  count: number,
  each: number,
  from: FoldTextStaggerFrom
): number[] {
  if (count <= 1 || each <= 0) return Array(count).fill(0);
  if (from === "end") {
    return Array.from({ length: count }, (_, i) => (count - 1 - i) * each);
  }
  if (from === "center") {
    const mid = (count - 1) / 2;
    return Array.from({ length: count }, (_, i) => Math.abs(i - mid) * each);
  }
  if (from === "edges") {
    const mid = (count - 1) / 2;
    return Array.from(
      { length: count },
      (_, i) => (mid - Math.abs(i - mid)) * each
    );
  }
  if (from === "random") {
    const order = Array.from({ length: count }, (_, i) => i);
    for (let i = count - 1; i > 0; i--) {
      const j = (i * 7 + 3) % (i + 1);
      [order[i], order[j]] = [order[j], order[i]];
    }
    const delays = Array(count).fill(0);
    order.forEach((idx, rank) => {
      delays[idx] = rank * each;
    });
    return delays;
  }
  return Array.from({ length: count }, (_, i) => i * each);
}

interface FoldPieceState {
  element: HTMLElement;
  parts: HTMLElement[];
  t: number;
  f: number;
  r: number;
  aim: number;
  delay: number;
}

export function FoldText({
  text = "Design unfolds",
  splitBy = "char",
  hinge = "top",
  foldStyle = "paper",
  duration = 0.65,
  stagger = 0.045,
  staggerFrom = "start",
  foldAngle = 92,
  ease = "power3.out",
  perspective = 700,
  creaseShading = 0.55,
  trigger = "mount",
  loopDelay = 1.4,
  hoverRefold = false,
  refoldRadius = 140,
  refoldAngle = 45,
  fontSize = "inherit",
  fontWeight = "inherit",
  color = "currentColor",
  className = "",
  style = {},
}: FoldTextProps) {
  const rootRef = useRef<HTMLSpanElement | null>(null);
  const safeHinge: FoldTextHinge = HINGES[hinge] ? hinge : "top";
  const hingeConfig = HINGES[safeHinge];
  const safeStyle: FoldTextStyle = FOLD_STYLES.includes(foldStyle)
    ? foldStyle
    : "paper";
  const safeCrease = clamp(creaseShading, 0, 1);
  const safeAngle = clamp(foldAngle, 0, 180);
  const safeStagger = Math.max(0, stagger);
  const safeDelay = Math.max(0, loopDelay);
  const safeRadius = Math.max(1, refoldRadius);
  const safeRefold = clamp(refoldAngle, 0, 180);
  const startsFolded = trigger !== "hover";

  const segments = useMemo(() => {
    const renderPiece = (content: string, key: string, isLine = false) => (
      <span
        className="fold-text-segment"
        data-fold-split={isLine ? "line" : undefined}
        key={key}
      >
        {safeStyle === "blinds" ? (
          <span
            className="fold-text-piece"
            data-fold-hinge={safeHinge}
            data-fold-style="blinds"
            style={startsFolded ? { opacity: 0 } : undefined}
          >
            <span className="fold-text-slat" data-fold-text={content}>
              {content}
            </span>
            <span
              className="fold-text-slat"
              data-fold-slat="b"
              data-fold-text={content}
            >
              {content}
            </span>
          </span>
        ) : (
          <span
            className="fold-text-piece"
            data-fold-hinge={safeHinge}
            data-fold-style={safeStyle}
            data-fold-text={content}
            style={startsFolded ? { opacity: 0 } : undefined}
          >
            {content}
          </span>
        )}
      </span>
    );

    if (splitBy === "line") {
      return text
        .split("\n")
        .map((line, index) => renderPiece(line || "\u00A0", `line-${index}`, true));
    }

    return text.split(/(\s+)/).flatMap((part, partIndex) => {
      if (!part) return [];

      if (/^\s+$/.test(part)) {
        return part
          .split("\n")
          .flatMap((spaces, lineIndex) => [
            lineIndex > 0 ? <br key={`br-${partIndex}-${lineIndex}`} /> : null,
            spaces,
          ])
          .filter(Boolean);
      }

      if (splitBy === "word") return [renderPiece(part, `word-${partIndex}`)];

      return [
        <span className="fold-text-word" key={`word-${partIndex}`}>
          {Array.from(part).map((char, charIndex) =>
            renderPiece(char, `char-${partIndex}-${charIndex}`)
          )}
        </span>,
      ];
    });
  }, [text, splitBy, safeHinge, safeStyle, startsFolded]);

  useIsomorphicLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;

    const elements = Array.from(
      root.querySelectorAll<HTMLElement>(".fold-text-piece")
    );
    if (!elements.length) return undefined;

    const reduceMotion =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const { axis, sign, origin } = hingeConfig;
    const slats = SLATS[axis];
    const unfoldEase = getEaseFn(reduceMotion ? "power1.out" : ease);
    const foldEase = getEaseFn(reduceMotion ? "power1.in" : "power2.in");
    const angle = reduceMotion ? 0 : safeStyle === "flip" ? 180 : safeAngle;
    const crease = reduceMotion ? 0 : safeCrease;
    const refold = hoverRefold && !reduceMotion ? safeRefold : 0;
    const lift = safeStyle === "flip" && !reduceMotion ? 0.45 : 0;
    const unfoldDuration = Math.max(
      0.01,
      reduceMotion ? Math.min(duration, 0.22) : duration
    );
    const eachDelay = reduceMotion ? Math.min(safeStagger, 0.02) : safeStagger;
    const delays = computeDelays(elements.length, eachDelay, staggerFrom);
    const maxDelay = delays.length ? Math.max(...delays) : 0;
    const unfoldTotal = maxDelay + unfoldDuration;
    const closeDuration = unfoldDuration * 0.75;
    const closeStart = unfoldTotal + safeDelay;
    const closeTotal = closeStart + maxDelay + closeDuration + 0.35;

    const pieces: FoldPieceState[] = elements.map((element, index) => {
      const parts =
        safeStyle === "blinds"
          ? (Array.from(element.children) as HTMLElement[])
          : [element];
      if (safeStyle === "blinds") {
        element.style.opacity = "1";
        parts.forEach((part, idx) => {
          part.style.transformOrigin = slats.origins[idx];
          if (idx > 0) part.style.clipPath = slats.clips[idx];
        });
      } else {
        element.style.transformOrigin =
          safeStyle === "flip" ? "50% 50%" : origin;
        element.style.backfaceVisibility =
          safeStyle === "flip" ? "visible" : "";
      }
      return {
        element,
        parts,
        t: reduceMotion || !startsFolded ? 1 : 0,
        f: 0,
        r: 0,
        aim: 0,
        delay: delays[index] ?? 0,
      };
    });

    const shade = (progress: number, tilt: number) =>
      String(crease * clamp(1 - progress + tilt / 90, 0, 1));

    const render = () => {
      pieces.forEach((piece) => {
        const tilt = piece.r * refold;

        if (safeStyle === "blinds") {
          let resting = tilt < 0.05;
          piece.parts.forEach((part, index) => {
            const offset = index * SLAT_DELAY;
            const open = unfoldEase(
              clamp((piece.t - offset) / (1 - SLAT_DELAY), 0, 1)
            );
            const close = foldEase(
              clamp((piece.f - offset) / (1 - SLAT_DELAY), 0, 1)
            );
            const progress = open * (1 - close);
            if (Math.abs(1 - progress) > 0.002) resting = false;
            part.style.transform = `${axis}(${sign * ((1 - progress) * angle + tilt)}deg)`;
            part.style.opacity = String(clamp(progress, 0, 1));
            part.style.setProperty("--fold-crease", shade(progress, tilt));
          });
          piece.parts[0].style.clipPath = resting ? "none" : slats.clips[0];
          piece.parts[1].style.visibility = resting ? "hidden" : "visible";
          return;
        }

        const progress = unfoldEase(piece.t) * (1 - foldEase(piece.f));
        const rise = lift * Math.sin(Math.PI * clamp(progress, 0, 1));
        const turn = `${axis}(${sign * ((1 - progress) * angle + tilt)}deg)`;
        piece.element.style.transform =
          rise > 0.001 ? `translateZ(${rise}em) ${turn}` : turn;
        piece.element.style.opacity = String(clamp(progress, 0, 1));
        piece.element.style.setProperty("--fold-crease", shade(progress, tilt));
      });
    };

    let rafId: number | null = null;
    let lastTs: number | null = null;
    let animStartTs: number | null = null;
    let animActive = false;
    let animLoop = false;
    let relaxing = false;
    let played = false;
    let observer: IntersectionObserver | null = null;

    const tick = (ts: number) => {
      if (lastTs === null) lastTs = ts;
      const dt = Math.min(0.064, Math.max(0, ts - lastTs) / 1000);
      lastTs = ts;

      let keepRunning = false;

      if (animActive) {
        if (animStartTs === null) animStartTs = ts;
        let elapsed = (ts - animStartTs) / 1000;
        if (animLoop && elapsed >= closeTotal) {
          animStartTs = ts;
          elapsed = 0;
        }
        pieces.forEach((piece) => {
          piece.t = clamp((elapsed - piece.delay) / unfoldDuration, 0, 1);
          piece.f = animLoop
            ? clamp((elapsed - closeStart - piece.delay) / closeDuration, 0, 1)
            : 0;
        });
        if (animLoop || elapsed < unfoldTotal) {
          keepRunning = true;
        } else {
          animActive = false;
          pieces.forEach((piece) => {
            piece.t = 1;
            piece.f = 0;
          });
        }
      }

      if (relaxing) {
        let moving = false;
        pieces.forEach((piece) => {
          const rate = piece.aim > piece.r ? 14 : 6;
          piece.r += (piece.aim - piece.r) * (1 - Math.exp(-rate * dt));
          if (Math.abs(piece.aim - piece.r) > 0.001) moving = true;
          else piece.r = piece.aim;
        });
        if (moving) keepRunning = true;
        else relaxing = false;
      }

      render();

      if (keepRunning) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = null;
        lastTs = null;
      }
    };

    const ensureLoop = () => {
      if (rafId === null) {
        lastTs = null;
        rafId = requestAnimationFrame(tick);
      }
    };

    const play = (loop: boolean) => {
      played = true;
      animLoop = loop;
      animActive = true;
      animStartTs = null;
      pieces.forEach((piece) => {
        piece.t = 0;
        piece.f = 0;
      });
      render();
      ensureLoop();
    };

    const handleEnter = () => {
      if (trigger === "scroll" && played) return;
      play(false);
    };

    if (reduceMotion) {
      render();
    } else if (trigger === "hover") {
      render();
      root.addEventListener("mouseenter", handleEnter);
    } else if (trigger === "scroll") {
      render();
      const rect = root.getBoundingClientRect();
      if (rect.top <= window.innerHeight * 0.92 && rect.bottom >= 0) {
        play(false);
      } else if (typeof IntersectionObserver !== "undefined") {
        observer = new IntersectionObserver(
          (entries) => {
            if (entries.some((entry) => entry.isIntersecting)) {
              handleEnter();
              observer?.disconnect();
            }
          },
          { threshold: 0.05, rootMargin: "0px 0px 40px 0px" }
        );
        observer.observe(root);
      } else {
        play(false);
      }
    } else {
      play(trigger === "loop");
    }

    let pointer: { x: number; y: number } | null = null;
    let centers: { x: number; y: number }[] | null = null;
    let measured: { width: number; height: number } | null = null;

    const measure = (box: DOMRect) => {
      centers = pieces.map((piece) => {
        const parent = piece.element.parentElement;
        const rect = parent
          ? parent.getBoundingClientRect()
          : piece.element.getBoundingClientRect();
        return {
          x: rect.left - box.left + rect.width / 2,
          y: rect.top - box.top + rect.height / 2,
        };
      });
      measured = { width: box.width, height: box.height };
    };

    const aim = () => {
      const box = root.getBoundingClientRect();
      const near =
        pointer !== null &&
        pointer.x > box.left - safeRadius &&
        pointer.x < box.right + safeRadius &&
        pointer.y > box.top - safeRadius &&
        pointer.y < box.bottom + safeRadius;
      if (
        near &&
        (!centers ||
          !measured ||
          Math.abs(box.width - measured.width) +
            Math.abs(box.height - measured.height) >
            1)
      ) {
        measure(box);
      }
      let changed = false;
      pieces.forEach((piece, index) => {
        let value = 0;
        if (near && centers && pointer) {
          const center = centers[index];
          const distance =
            Math.hypot(
              box.left + center.x - pointer.x,
              box.top + center.y - pointer.y
            ) / safeRadius;
          if (distance < 1) {
            value = 1 - distance * distance * (3 - 2 * distance);
          }
        }
        if (value !== piece.aim) changed = true;
        piece.aim = value;
      });
      if (changed) {
        relaxing = true;
        ensureLoop();
      }
    };

    const handleMove = (event: PointerEvent) => {
      pointer = { x: event.clientX, y: event.clientY };
      aim();
    };

    const handleLeave = () => {
      pointer = null;
      aim();
    };

    const handleScroll = () => {
      if (pointer) aim();
    };

    if (refold) {
      window.addEventListener("pointermove", handleMove, { passive: true });
      window.addEventListener("scroll", handleScroll, {
        passive: true,
        capture: true,
      });
      document.documentElement.addEventListener("pointerleave", handleLeave);
    }

    return () => {
      root.removeEventListener("mouseenter", handleEnter);
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("scroll", handleScroll, { capture: true });
      document.documentElement.removeEventListener("pointerleave", handleLeave);
      observer?.disconnect();
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [
    segments,
    hingeConfig,
    safeStyle,
    duration,
    safeStagger,
    staggerFrom,
    safeAngle,
    ease,
    safeCrease,
    trigger,
    safeDelay,
    hoverRefold,
    safeRadius,
    safeRefold,
    startsFolded,
  ]);

  const rootStyle = {
    "--fold-text-font-size":
      typeof fontSize === "number" ? `${fontSize}px` : fontSize,
    "--fold-text-font-weight": fontWeight,
    "--fold-text-color": color,
    "--fold-perspective": `${Math.max(120, perspective)}px`,
    ...style,
  } as CSSProperties;

  return (
    <span
      ref={rootRef}
      className={`fold-text ${className}`.trim()}
      style={rootStyle}
    >
      <span className="fold-text-sr-only">{text}</span>
      <span className="fold-text-visual" aria-hidden="true">
        {segments}
      </span>
    </span>
  );
}

export default FoldText;
