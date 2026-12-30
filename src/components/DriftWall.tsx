"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import "./DriftWall.css";

export interface DriftWallDefaultItem {
  image: string;
  title?: string;
  href?: string;
}

export interface DriftWallProps<T = DriftWallDefaultItem> {
  items: T[];
  renderItem?: (item: T, index: number, isClone: boolean) => ReactNode;
  getKey?: (item: T, index: number) => string;
  columns?: number;
  gap?: number;
  radius?: number;
  viewportHeight?: number;
  tilt?: number;
  turn?: number;
  roll?: number;
  perspective?: number;
  depth?: number;
  speed?: number;
  direction?: "up" | "down";
  variance?: number;
  parallax?: number;
  pauseOnHover?: boolean;
  lift?: number;
  fade?: number;
  dim?: number;
  grayscale?: boolean;
  overlayColor?: string;
  overlayOpacity?: number;
  pausedKey?: string | null;
  onItemClick?: (item: T, index: number) => void;
  className?: string;
  style?: CSSProperties;
  ariaLabel?: string;
}

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const columnFactor = (index: number, variance: number) => {
  const pseudo = ((index * 0.6180339887 + 0.35) % 1) * 2 - 1;
  return 1 + variance * pseudo;
};

export function DriftWall<T = DriftWallDefaultItem>({
  items,
  renderItem,
  getKey,
  columns = 5,
  gap = 20,
  radius = 24,
  viewportHeight = 820,
  tilt = 5,
  turn = -4,
  roll = 0,
  perspective = 1500,
  depth = 28,
  speed = 26,
  direction = "up",
  variance = 0.38,
  parallax = 0.35,
  pauseOnHover = false,
  lift = 30,
  fade = 0.14,
  dim = 0.86,
  grayscale = false,
  overlayColor = "#050507",
  overlayOpacity = 0.08,
  pausedKey = null,
  onItemClick,
  className = "",
  style,
  ariaLabel = "Drifting wall of portfolio items",
}: DriftWallProps<T>) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const planeRef = useRef<HTMLDivElement | null>(null);
  const trackRefs = useRef<(HTMLDivElement | null)[]>([]);
  const copyZeroRefs = useRef<(HTMLDivElement | null)[]>([]);
  const rafRef = useRef<number | null>(null);
  const getKeyRef = useRef(getKey);
  getKeyRef.current = getKey;

  const offsetsRef = useRef<number[]>([]);
  const velocitiesRef = useRef<number[]>([]);
  const hoveredColRef = useRef<number>(-1);
  const pausedColRef = useRef<number>(-1);
  const wallHoveredRef = useRef<boolean>(false);
  const pointerRef = useRef({ x: 0, y: 0 });
  const pointerDampedRef = useRef({ x: 0, y: 0 });
  const lastTsRef = useRef<number | null>(null);
  const copyHeightsRef = useRef<number[]>([]);

  const [copyCounts, setCopyCounts] = useState<number[]>(() =>
    Array.from({ length: columns }, () => 2)
  );
  const [activeId, setActiveId] = useState<string | null>(null);
  const [pausedCol, setPausedCol] = useState<number>(-1);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    setReduced(prefersReducedMotion());
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const columnItems = useMemo(() => {
    const cols: { item: T; originalIndex: number }[][] = Array.from(
      { length: columns },
      () => []
    );
    items.forEach((item, i) => cols[i % columns].push({ item, originalIndex: i }));
    return cols;
  }, [items, columns]);

  // Measure the true rendered height of copy 0 in every column so mixed aspect-ratio
  // cards (3:4 portraits, 4:3 brand identity, auto-aspect videos) wrap seamlessly.
  useLayoutEffect(() => {
    if (reduced) return;

    const recalc = () => {
      const nextCounts: number[] = [];
      let changed = false;

      for (let c = 0; c < columns; c++) {
        const el = copyZeroRefs.current[c];
        const measured = el ? el.getBoundingClientRect().height : 0;
        if (measured > 0) {
          copyHeightsRef.current[c] = measured;
          const needed = Math.max(2, Math.ceil((viewportHeight * 1.9) / measured) + 1);
          nextCounts[c] = Math.min(needed, 5);
        } else {
          nextCounts[c] = copyCounts[c] || 2;
        }
        if (nextCounts[c] !== copyCounts[c]) {
          changed = true;
        }
      }

      if (changed) {
        setCopyCounts(nextCounts);
      }
    };

    recalc();

    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(recalc);
    for (let c = 0; c < columns; c++) {
      const el = copyZeroRefs.current[c];
      if (el) ro.observe(el);
    }
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [columns, items, viewportHeight, reduced]);

  const baseVelocities = useMemo(() => {
    const dirSign = direction === "up" ? 1 : -1;
    return columnItems.map((_, c) => {
      const altSign = c % 2 === 0 ? 1 : -1;
      return speed * columnFactor(c, variance) * dirSign * altSign;
    });
  }, [columnItems, speed, direction, variance]);

  // Keep only the column containing the focused/clicked item frozen while the rest drift
  useEffect(() => {
    if (!pausedKey) {
      pausedColRef.current = -1;
      setPausedCol(-1);
      return;
    }
    const keyFn = getKeyRef.current;
    let found = -1;
    for (let c = 0; c < columnItems.length; c++) {
      const hit = columnItems[c].some(({ item, originalIndex }) => {
        const key = keyFn ? keyFn(item, originalIndex) : `${originalIndex}`;
        return key === pausedKey;
      });
      if (hit) {
        found = c;
        break;
      }
    }
    pausedColRef.current = found;
    setPausedCol(found);
    if (found >= 0) {
      velocitiesRef.current[found] = 0;
    }
    hoveredColRef.current = -1;
    wallHoveredRef.current = false;
    pointerRef.current = { x: 0, y: 0 };
    setActiveId(null);
  }, [pausedKey, columnItems]);

  // Seed calm staggered initial offsets per column so rows feel organically offset
  useEffect(() => {
    offsetsRef.current = columnItems.map((_, c) => {
      const height = copyHeightsRef.current[c] || 480;
      const frac = [0.06, 0.28, 0.14, 0.36, 0.21][c % 5] ?? (c * 0.23) % 1;
      return height * frac;
    });
    velocitiesRef.current = columnItems.map(() => 0);
  }, [columnItems]);

  const applyPlaneTransform = useCallback(
    (px: number, py: number) => {
      const plane = planeRef.current;
      if (!plane) return;
      if (reduced) {
        plane.style.transform = "none";
        return;
      }
      plane.style.transform =
        `rotateX(${tilt + py}deg) rotateY(${turn + px}deg) rotateZ(${roll}deg) ` +
        `translateZ(${-depth}px)`;
    },
    [tilt, turn, roll, depth, reduced]
  );

  useEffect(() => {
    if (reduced) {
      applyPlaneTransform(0, 0);
      for (let c = 0; c < trackRefs.current.length; c++) {
        const el = trackRefs.current[c];
        if (el) el.style.transform = "translate3d(0, 0, 0)";
      }
      return;
    }

    const animate = (ts: number) => {
      if (lastTsRef.current === null) lastTsRef.current = ts;
      const dt = Math.min(0.05, Math.max(0, ts - lastTsRef.current) / 1000);
      lastTsRef.current = ts;

      const maxTilt = parallax * 7;
      const targetX = pointerRef.current.x * maxTilt;
      const targetY = -pointerRef.current.y * maxTilt;
      const damp = 1 - Math.exp(-dt / 0.14);
      pointerDampedRef.current.x += (targetX - pointerDampedRef.current.x) * damp;
      pointerDampedRef.current.y += (targetY - pointerDampedRef.current.y) * damp;
      applyPlaneTransform(pointerDampedRef.current.x, pointerDampedRef.current.y);

      for (let c = 0; c < trackRefs.current.length; c++) {
        const el = trackRefs.current[c];
        if (!el) continue;

        const copyHeight = copyHeightsRef.current[c] || 0;
        if (copyHeight <= 0) continue;

        const paused = wallHoveredRef.current && pauseOnHover;
        const factor =
          paused || pausedColRef.current === c || hoveredColRef.current === c ? 0 : 1;
        const target = baseVelocities[c] * factor;

        const ease = 1 - Math.exp(-dt / (target === 0 ? 0.14 : 0.28));
        if (pausedColRef.current === c) {
          velocitiesRef.current[c] = 0;
        } else {
          velocitiesRef.current[c] =
            (velocitiesRef.current[c] ?? 0) +
            (target - (velocitiesRef.current[c] ?? 0)) * ease;
        }

        let next = (offsetsRef.current[c] ?? 0) + velocitiesRef.current[c] * dt;
        next = ((next % copyHeight) + copyHeight) % copyHeight;
        offsetsRef.current[c] = next;

        el.style.transform = `translate3d(0, ${-next}px, 0)`;
      }

      rafRef.current = requestAnimationFrame(animate);
    };

    rafRef.current = requestAnimationFrame(animate);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      lastTsRef.current = null;
    };
  }, [baseVelocities, pauseOnHover, parallax, reduced, applyPlaneTransform]);

  const handlePointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (pausedColRef.current !== -1) return;
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect || parallax <= 0 || reduced) return;
      pointerRef.current = {
        x: (e.clientX - rect.left) / rect.width - 0.5,
        y: (e.clientY - rect.top) / rect.height - 0.5,
      };
    },
    [parallax, reduced]
  );

  const handlePointerLeaveWall = useCallback(() => {
    wallHoveredRef.current = false;
    hoveredColRef.current = -1;
    pointerRef.current = { x: 0, y: 0 };
    setActiveId(null);
  }, []);

  const edgeTop = `${Math.max(2, Math.min(20, fade * 60))}%`;
  const edgeBottom = `${Math.max(76, Math.min(96, 100 - fade * 70))}%`;

  const cssVars = useMemo(
    () =>
      ({
        "--dw-gap": `${gap}px`,
        "--dw-radius": `${radius}px`,
        "--dw-height": `${viewportHeight}px`,
        "--dw-perspective": `${perspective}px`,
        "--dw-lift": `${lift}px`,
        "--dw-dim": dim,
        "--dw-gray": grayscale ? 1 : 0,
        "--dw-overlay": overlayColor,
        "--dw-overlay-opacity": overlayOpacity,
        "--dw-edge-top": edgeTop,
        "--dw-edge-bottom": edgeBottom,
        ...style,
      }) as CSSProperties,
    [
      gap,
      radius,
      viewportHeight,
      perspective,
      lift,
      dim,
      grayscale,
      overlayColor,
      overlayOpacity,
      edgeTop,
      edgeBottom,
      style,
    ]
  );

  const renderTileContent = (
    item: T,
    originalIndex: number,
    isClone: boolean
  ) => {
    if (renderItem) {
      return renderItem(item, originalIndex, isClone);
    }
    const def = item as unknown as DriftWallDefaultItem;
    const img = (
      <span className="drift-wall__default-card">
        <img
          src={def.image}
          alt={def.title ?? ""}
          loading="lazy"
          decoding="async"
          draggable={false}
        />
      </span>
    );
    if (def.href) {
      return (
        <a href={def.href} target="_blank" rel="noreferrer noopener">
          {img}
        </a>
      );
    }
    return img;
  };

  const rootClass = [
    "drift-wall",
    reduced ? "drift-wall--reduced" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      ref={containerRef}
      className={rootClass}
      style={cssVars}
      onPointerMove={handlePointerMove}
      onPointerEnter={() => {
        if (pausedColRef.current === -1) wallHoveredRef.current = true;
      }}
      onPointerLeave={handlePointerLeaveWall}
      role="group"
      aria-label={ariaLabel}
    >
      <div className="drift-wall__viewport">
        <div ref={planeRef} className="drift-wall__plane">
          {columnItems.map((col, c) => {
            const copies = reduced ? 1 : Math.max(2, copyCounts[c] || 2);
            const isColPaused = pausedCol === c;
            return (
              <div
                className={`drift-wall__col${isColPaused ? " is-paused" : ""}`}
                data-paused-col={isColPaused ? "true" : undefined}
                key={`col-${c}`}
                onPointerEnter={() => {
                  if (pausedColRef.current === -1) hoveredColRef.current = c;
                }}
                onPointerLeave={() => {
                  if (hoveredColRef.current === c) hoveredColRef.current = -1;
                  setActiveId(null);
                }}
              >
                <div
                  className="drift-wall__track"
                  ref={(el) => {
                    trackRefs.current[c] = el;
                  }}
                >
                  {Array.from({ length: copies }).map((_, copyIndex) => (
                    <div
                      key={`copy-${c}-${copyIndex}`}
                      className="drift-wall__copy"
                      aria-hidden={copyIndex > 0 ? true : undefined}
                      ref={
                        copyIndex === 0
                          ? (el) => {
                              copyZeroRefs.current[c] = el;
                            }
                          : undefined
                      }
                    >
                      {col.map(({ item, originalIndex }, itemIndex) => {
                        const baseKey = getKey
                          ? getKey(item, originalIndex)
                          : `${originalIndex}`;
                        const tileId = `${c}-${copyIndex}-${itemIndex}-${baseKey}`;
                        const isActive = activeId === tileId;
                        const isFocused = Boolean(pausedKey && baseKey === pausedKey);

                        return (
                          <div
                            key={tileId}
                            className={`drift-wall__tile${isActive ? " is-active" : ""}${
                              isFocused ? " is-focused" : ""
                            }`}
                            onPointerEnter={() => {
                              if (pausedColRef.current !== -1) return;
                              hoveredColRef.current = c;
                              setActiveId(tileId);
                            }}
                            onPointerLeave={() => {
                              setActiveId((prev) => (prev === tileId ? null : prev));
                            }}
                            onPointerDown={() => {
                              if (pausedColRef.current !== -1) return;
                              hoveredColRef.current = c;
                              velocitiesRef.current[c] = 0;
                            }}
                            onClick={(e) => {
                              if (!onItemClick) return;
                              const target = e.target as HTMLElement | null;
                              if (target?.closest("a")) return;
                              onItemClick(item, originalIndex);
                            }}
                            onBlur={(e) => {
                              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                                if (hoveredColRef.current === c) {
                                  hoveredColRef.current = -1;
                                }
                                setActiveId((prev) => (prev === tileId ? null : prev));
                              }
                            }}
                          >
                            <div
                              className={`drift-wall__inner${
                                grayscale ? " drift-wall__inner--gray" : ""
                              }`}
                            >
                              {renderTileContent(item, originalIndex, copyIndex > 0)}
                              <span className="drift-wall__overlay" aria-hidden="true" />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default DriftWall;
