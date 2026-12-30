"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";

export interface RubberSegmentItem {
  label: string;
  href: string;
  active: boolean;
}

interface RubberSegmentNavProps {
  items: RubberSegmentItem[];
  ariaLabel?: string;
  className?: string;
}

const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * Segmented control navigation whose rubber thumb stretches across the gap
 * toward the newly selected route and squashes cleanly into place.
 * Uses the native Web Animations API so the sticky header stays lightweight.
 */
export function RubberSegmentNav({
  items,
  ariaLabel = "Primary navigation",
  className = "",
}: RubberSegmentNavProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const thumbRef = useRef<HTMLSpanElement | null>(null);
  const itemRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const prevIndexRef = useRef<number>(-1);
  const prevBoxRef = useRef<{ left: number; width: number } | null>(null);
  const animRef = useRef<Animation | null>(null);
  const [pendingIndex, setPendingIndex] = useState<number | null>(null);

  const routeActiveIndex = items.findIndex((item) => item.active);
  const activeIndex = pendingIndex !== null ? pendingIndex : routeActiveIndex;
  const labelsKey = items.map((item) => item.label).join("|");

  // Clear optimistic pending selection once route updates
  useEffect(() => {
    setPendingIndex(null);
  }, [routeActiveIndex]);

  useIsomorphicLayoutEffect(() => {
    const track = trackRef.current;
    const thumb = thumbRef.current;
    if (!track || !thumb) return;

    const applyRest = (left: number, width: number) => {
      thumb.style.transform = `translate3d(${left}px, 0, 0) scale(1, 1)`;
      thumb.style.width = `${width}px`;
      thumb.style.opacity = "1";
    };

    const placeThumb = (instant: boolean) => {
      const targetEl = activeIndex >= 0 ? itemRefs.current[activeIndex] : null;
      if (!targetEl) {
        thumb.style.opacity = "0";
        prevBoxRef.current = null;
        prevIndexRef.current = -1;
        return;
      }

      const nextLeft = targetEl.offsetLeft;
      const nextWidth = targetEl.offsetWidth;
      const prevBox = prevBoxRef.current;
      const reduceMotion =
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

      // Let an in-flight stretch-and-squash finish if activeIndex hasn't changed
      if (
        !instant &&
        prevIndexRef.current === activeIndex &&
        animRef.current?.playState === "running"
      ) {
        return;
      }

      animRef.current?.cancel();
      animRef.current = null;

      if (
        instant ||
        !prevBox ||
        reduceMotion ||
        prevIndexRef.current === activeIndex ||
        typeof thumb.animate !== "function"
      ) {
        applyRest(nextLeft, nextWidth);
        prevBoxRef.current = { left: nextLeft, width: nextWidth };
        prevIndexRef.current = activeIndex;
        return;
      }

      const movingRight = nextLeft >= prevBox.left;
      const spanLeft = Math.min(prevBox.left, nextLeft);
      const spanRight = Math.max(prevBox.left + prevBox.width, nextLeft + nextWidth);
      const stretchWidth = Math.max(nextWidth, spanRight - spanLeft);
      const stretchAmount = Math.min(
        0.2,
        Math.max(0.08, (stretchWidth - nextWidth) / 420)
      );
      const midLeft = movingRight
        ? prevBox.left + (nextLeft - prevBox.left) * 0.22
        : nextLeft;
      const midWidth = stretchWidth * 0.86 + nextWidth * 0.14;

      thumb.style.opacity = "1";
      const anim = thumb.animate(
        [
          {
            transform: `translate3d(${prevBox.left}px, 0, 0) scale(1, 1)`,
            width: `${prevBox.width}px`,
            offset: 0,
          },
          {
            transform: `translate3d(${midLeft}px, 0, 0) scale(1, ${1 - stretchAmount})`,
            width: `${midWidth}px`,
            offset: 0.32,
          },
          {
            transform: `translate3d(${nextLeft}px, 0, 0) scale(0.94, ${
              1 + stretchAmount * 0.6
            })`,
            width: `${nextWidth}px`,
            offset: 0.62,
          },
          {
            transform: `translate3d(${nextLeft}px, 0, 0) scale(1.03, 0.96)`,
            width: `${nextWidth}px`,
            offset: 0.82,
          },
          {
            transform: `translate3d(${nextLeft}px, 0, 0) scale(1, 1)`,
            width: `${nextWidth}px`,
            offset: 1,
          },
        ],
        {
          duration: 560,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "forwards",
        }
      );

      animRef.current = anim;
      applyRest(nextLeft, nextWidth);
      prevBoxRef.current = { left: nextLeft, width: nextWidth };
      prevIndexRef.current = activeIndex;
    };

    placeThumb(prevBoxRef.current === null);

    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => placeThumb(true));
    ro.observe(track);
    itemRefs.current.forEach((el) => {
      if (el) ro.observe(el);
    });

    return () => {
      ro.disconnect();
    };
  }, [activeIndex, labelsKey]);

  useEffect(() => {
    return () => {
      animRef.current?.cancel();
    };
  }, []);

  return (
    <nav aria-label={ariaLabel} className={`hidden lg:flex ${className}`}>
      <div
        ref={trackRef}
        className="relative inline-flex items-center gap-0.5 rounded-full border border-zinc-200/90 bg-zinc-100/90 p-1 shadow-inner dark:border-white/10 dark:bg-white/[0.04]"
      >
        <span
          ref={thumbRef}
          aria-hidden="true"
          style={{ opacity: 0, willChange: "transform, width" }}
          className="pointer-events-none absolute left-0 top-1 bottom-1 z-0 origin-center rounded-full bg-[#ff4d00] shadow-[0_6px_20px_-4px_rgba(255,77,0,0.6)] dark:shadow-[0_6px_22px_-4px_rgba(255,77,0,0.72)]"
        />
        {items.map((item, idx) => {
          const isSelected = idx === activeIndex;
          return (
            <Link
              key={item.href}
              ref={(el) => {
                itemRefs.current[idx] = el;
              }}
              href={item.href}
              onClick={() => setPendingIndex(idx)}
              aria-current={item.active ? "page" : undefined}
              className={`relative z-10 shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors duration-200 ${
                isSelected
                  ? "text-white"
                  : "text-zinc-600 hover:text-[#09090b] dark:text-zinc-400 dark:hover:text-white"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
