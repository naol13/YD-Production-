"use client";

import { useEffect, useRef, useState } from "react";
import { YD_BLADE_PATHS, YD_OUTER_PATHS, YD_WORD_PATHS } from "./ydLogoPaths";

interface AnimatedLogoMarkProps {
  /** "mark" = circular aperture emblem only; "lockup" = full emblem + YD PRODUCTION wordmark */
  variant?: "mark" | "lockup";
  className?: string;
  ariaLabel?: string;
}

/**
 * Interactive vector logo animation extracted from the supplied YD Production
 * animation asset. Plays a stroke-draw, blade spin, solid fill, wordmark focus
 * pull (lockup variant), and soft camera flash on mount. Hovering rotates the
 * lens blades and clicking triggers a tactile shutter snap + flash.
 */
export function AnimatedLogoMark({
  variant = "mark",
  className = "h-40 w-40 text-white",
  ariaLabel = "YD Production, photography and video",
}: AnimatedLogoMarkProps) {
  const [clicking, setClicking] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const triggerShutter = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    setClicking(false);
    // Force reflow so rapid consecutive clicks restart the CSS animation
    if (rootRef.current) {
      void rootRef.current.offsetWidth;
    }
    requestAnimationFrame(() => {
      setClicking(true);
      timerRef.current = setTimeout(() => {
        setClicking(false);
      }, 1050);
    });
  };

  const viewBox = variant === "lockup" ? "94 279 780 407" : "347 285 275 275";

  return (
    <div
      ref={rootRef}
      role="button"
      tabIndex={0}
      aria-label={ariaLabel}
      onClick={triggerShutter}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          triggerShutter();
        }
      }}
      className={`yd-anim-logo focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff7b3b] focus-visible:ring-offset-4 focus-visible:ring-offset-transparent ${
        variant === "lockup" ? "aspect-[780/407] rounded-2xl" : "aspect-square rounded-full"
      } ${clicking ? "is-clicking" : ""} ${className}`}
    >
      <svg viewBox={viewBox} aria-hidden="true">
        <g className="yd-mark">
          {YD_OUTER_PATHS.map((d, i) => (
            <path key={`outer-${i}`} pathLength={1} d={d} />
          ))}
          <g className="yd-lens">
            <g className="yd-blades">
              {YD_BLADE_PATHS.map((d, i) => (
                <path key={`blade-${i}`} pathLength={1} d={d} />
              ))}
            </g>
          </g>
        </g>
        {variant === "lockup" && (
          <g className="yd-words">
            {YD_WORD_PATHS.map((d, i) => (
              <path key={`word-${i}`} pathLength={1} d={d} />
            ))}
          </g>
        )}
      </svg>
      <span className="yd-flash" aria-hidden="true" />
    </div>
  );
}
