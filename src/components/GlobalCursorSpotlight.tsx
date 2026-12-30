"use client";

import { useEffect, useRef } from "react";
import { useTheme } from "./ThemeProvider";

/**
 * Ambient cursor-tracking burnt-orange spotlight rendered strictly BEHIND page elements (z-0)
 * in dark mode only. Completely disabled in light mode, on coarse/touch pointers, and under
 * prefers-reduced-motion so photos and content are never washed out or distracted.
 */
export function GlobalCursorSpotlight() {
  const { theme } = useTheme();
  const glowRef = useRef<HTMLDivElement | null>(null);
  const coreRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (theme !== "dark") return;

    const glow = glowRef.current;
    const core = coreRef.current;
    if (!glow || !core) return;

    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const coarse = window.matchMedia?.("(pointer: coarse)").matches;
    if (reduced || coarse) {
      glow.style.opacity = "0";
      core.style.opacity = "0";
      return;
    }

    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 2;
    let currentX = targetX;
    let currentY = targetY;
    let active = false;
    let rafId: number | null = null;
    let lastTs: number | null = null;

    const render = (ts: number) => {
      if (lastTs === null) lastTs = ts;
      const dt = Math.min(0.05, Math.max(0, ts - lastTs) / 1000);
      lastTs = ts;

      const damp = 1 - Math.exp(-dt / 0.11);
      currentX += (targetX - currentX) * damp;
      currentY += (targetY - currentY) * damp;

      glow.style.transform = `translate3d(${currentX}px, ${currentY}px, 0) translate(-50%, -50%)`;
      core.style.transform = `translate3d(${currentX}px, ${currentY}px, 0) translate(-50%, -50%)`;

      const settled =
        Math.abs(targetX - currentX) < 0.25 && Math.abs(targetY - currentY) < 0.25;
      if (active || !settled) {
        rafId = requestAnimationFrame(render);
      } else {
        rafId = null;
        lastTs = null;
      }
    };

    const ensureLoop = () => {
      if (rafId === null) {
        lastTs = null;
        rafId = requestAnimationFrame(render);
      }
    };

    const handleMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      targetX = event.clientX;
      targetY = event.clientY;
      if (!active) {
        active = true;
        glow.style.opacity = "1";
        core.style.opacity = "1";
      }
      ensureLoop();
    };

    const handleLeave = () => {
      active = false;
      glow.style.opacity = "0";
      core.style.opacity = "0";
    };

    window.addEventListener("pointermove", handleMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", handleLeave);
    window.addEventListener("blur", handleLeave);

    return () => {
      window.removeEventListener("pointermove", handleMove);
      document.documentElement.removeEventListener("pointerleave", handleLeave);
      window.removeEventListener("blur", handleLeave);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [theme]);

  if (theme !== "dark") {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <div
        ref={glowRef}
        style={{
          width: 520,
          height: 520,
          opacity: 0,
          background:
            "radial-gradient(circle, rgba(255, 77, 0, 0.22) 0%, rgba(255, 107, 43, 0.08) 40%, rgba(255, 77, 0, 0) 70%)",
          transition: "opacity 280ms ease",
          willChange: "transform, opacity",
        }}
        className="absolute left-0 top-0 rounded-full"
      />
      <div
        ref={coreRef}
        style={{
          width: 220,
          height: 220,
          opacity: 0,
          background:
            "radial-gradient(circle, rgba(255, 123, 59, 0.16) 0%, rgba(255, 77, 0, 0.05) 48%, transparent 72%)",
          transition: "opacity 220ms ease",
          willChange: "transform, opacity",
        }}
        className="absolute left-0 top-0 rounded-full"
      />
    </div>
  );
}
