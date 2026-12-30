"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Layers, Sparkles } from "lucide-react";
import { useLanguage } from "./LanguageProvider";

/**
 * Scroll-driven + interactive 3D Exploded View of YD Production's cinema camera & optics.
 * Automatically separates optical elements, sensor, prism, and body as you scroll,
 * and lets visitors scrub or toggle Explode / Assemble manually.
 */
export function ExplodedCameraSection() {
  const { t } = useLanguage();
  const sectionRef = useRef<HTMLDivElement | null>(null);
  const [manualProgress, setManualProgress] = useState<number | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0.55);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const progress = manualProgress !== null ? manualProgress : scrollProgress;

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setScrollProgress(0.85);
      return;
    }

    let raf = 0;
    const update = () => {
      raf = 0;
      const node = sectionRef.current;
      if (!node) return;
      const rect = node.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      // Maps section travel from entering bottom -> centered in viewport to 0..1
      const raw = (vh * 0.85 - rect.top) / (vh * 0.65);
      const clamped = Math.max(0, Math.min(1, raw));
      setScrollProgress(Number(clamped.toFixed(3)));
    };

    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-y * 10).toFixed(2)),
      ry: Number((x * 12).toFixed(2)),
    });
  };

  const handleMouseLeave = () => setTilt({ rx: 0, ry: 0 });

  const toggleExplode = () => {
    const next = progress > 0.5 ? 0 : 1;
    setManualProgress(next);
  };

  // Separation offsets driven by progress (0 = assembled, 1 = fully exploded)
  const p = progress;
  const labelOpacity = Math.max(0, Math.min(1, (p - 0.25) / 0.45));

  return (
    <div ref={sectionRef} className="yd-container">
      <div className="grid items-center gap-10 lg:grid-cols-12">
        {/* Left Controls */}
        <div className="lg:col-span-4">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#ff4d00]/30 bg-[#ff4d00]/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-[#ff4d00] dark:border-[#ff4d00]/35 dark:text-[#ff7b3b]">
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.exploded.eyebrow}</span>
          </span>

          <h2 className="font-display mt-4 text-3xl font-semibold text-[#09090b] dark:text-white sm:text-5xl">
            {t.exploded.title}
          </h2>

          {/* Interactive Controls */}
          <div className="mt-7 space-y-4 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#0b0c10] dark:shadow-none">
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={toggleExplode}
                className="inline-flex items-center gap-2 rounded-full bg-[#ff4d00] px-5 py-2 text-xs font-semibold text-white shadow-[0_0_20px_rgba(255,77,0,0.35)] transition-all hover:bg-[#ff621f]"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {p > 0.5 ? t.exploded.assembleBtn : t.exploded.explodeBtn}
                </span>
              </button>

              <span className="font-mono text-xs font-semibold tabular-nums text-[#ff4d00] dark:text-[#ff7b3b]">
                {Math.round(p * 100)}%
              </span>
            </div>

            <div>
              <label
                htmlFor="exploded-slider"
                className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
              >
                <span>{t.exploded.sliderLabel}</span>
              </label>
              <input
                id="exploded-slider"
                type="range"
                min={0}
                max={100}
                value={Math.round(p * 100)}
                onChange={(e) => setManualProgress(Number(e.target.value) / 100)}
                className="mt-2 w-full accent-[#ff4d00]"
              />
            </div>

            {/* Part Legend */}
            <ul className="grid grid-cols-1 gap-1.5 border-t border-zinc-200 pt-3 text-xs text-zinc-700 dark:border-white/10 dark:text-zinc-300">
              {[
                { num: "01", label: t.exploded.parts.hood },
                { num: "02", label: t.exploded.parts.optics },
                { num: "03", label: t.exploded.parts.sensor },
                { num: "04", label: t.exploded.parts.prism },
                { num: "05", label: t.exploded.parts.chassis },
              ].map((part) => (
                <li key={part.num} className="flex items-center gap-2.5">
                  <span className="font-mono text-[11px] font-bold text-[#ff4d00] dark:text-[#ff7b3b]">
                    {part.num}
                  </span>
                  <span>{part.label}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Right Interactive 3D Exploded Camera Stage */}
        <div
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          className="relative flex min-h-[380px] items-center justify-center overflow-hidden rounded-[2rem] border border-zinc-200 bg-[#070506] p-6 dark:border-white/10 sm:min-h-[460px] lg:col-span-8"
        >
          {/* Burnt-orange atmospheric rim glow */}
          <div
            aria-hidden="true"
            style={{ opacity: 0.35 + p * 0.45 }}
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(255,77,0,0.45),rgba(130,22,4,0.2)_45%,transparent_72%)] transition-opacity duration-300"
          />

          {/* Subtle blueprint grid */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:32px_32px]"
          />

          {/* 3D Layered Hardware Assembly */}
          <div
            style={{
              transform: `perspective(1200px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
            }}
            className="relative z-10 flex h-[320px] w-full max-w-[680px] items-center justify-center transition-transform duration-200 ease-out sm:h-[360px]"
          >
            {/* Central optical axis guide line */}
            <div
              aria-hidden="true"
              style={{ opacity: p * 0.5 }}
              className="pointer-events-none absolute left-10 right-10 top-1/2 h-[1px] -translate-y-1/2 border-t border-dashed border-[#ff7b3b]/60"
            />

            {/* 05: Camera Body Chassis (shifts right & slightly down) */}
            <div
              style={{
                transform: `translate3d(${p * 135}px, ${p * 10}px, 0)`,
              }}
              className="absolute flex flex-col items-center transition-transform duration-150 ease-out"
            >
              <svg viewBox="0 0 180 140" className="h-36 w-44 sm:h-44 sm:w-52" aria-hidden="true">
                <rect x="20" y="26" width="140" height="96" rx="14" fill="#14161d" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
                <rect x="132" y="34" width="22" height="78" rx="8" fill="#1d202a" stroke="rgba(255,255,255,0.12)" strokeWidth="1.5" />
                <circle cx="82" cy="74" r="32" fill="#090a0f" stroke="#ff7b3b" strokeWidth="2.5" />
                <circle cx="82" cy="74" r="24" fill="#050507" stroke="rgba(255,255,255,0.18)" strokeWidth="1.5" />
                <circle cx="143" cy="22" r="9" fill="#ff4d00" />
              </svg>
              <span
                style={{ opacity: labelOpacity }}
                className="mt-1 rounded-full border border-white/15 bg-black/70 px-2.5 py-0.5 text-[10px] font-semibold text-zinc-200 backdrop-blur-sm"
              >
                05 &bull; {t.exploded.parts.chassis}
              </span>
            </div>

            {/* 04: EVF Prism & Top Control Dials (lifts upward) */}
            <div
              style={{
                transform: `translate3d(${p * 95}px, ${-72 - p * 54}px, 0)`,
              }}
              className="absolute flex flex-col items-center transition-transform duration-150 ease-out"
            >
              <svg viewBox="0 0 140 56" className="h-12 w-32 sm:h-14 sm:w-36" aria-hidden="true">
                <path d="M24 44 L42 12 H98 L116 44 Z" fill="#1b1e28" stroke="rgba(255,255,255,0.25)" strokeWidth="2" />
                <rect x="52" y="6" width="36" height="8" rx="3" fill="#ff7b3b" />
                <circle cx="24" cy="36" r="10" fill="#272a36" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" />
                <circle cx="116" cy="36" r="10" fill="#272a36" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" />
              </svg>
              <span
                style={{ opacity: labelOpacity }}
                className="rounded-full border border-white/15 bg-black/70 px-2.5 py-0.5 text-[10px] font-semibold text-zinc-200 backdrop-blur-sm"
              >
                04 &bull; {t.exploded.parts.prism}
              </span>
            </div>

            {/* 03: Full-Frame Iridescent Sensor Plane (center-right) */}
            <div
              style={{
                transform: `translate3d(${p * 32}px, ${p * -4}px, 0)`,
              }}
              className="absolute flex flex-col items-center transition-transform duration-150 ease-out"
            >
              <div className="relative flex h-24 w-24 items-center justify-center rounded-2xl border border-[#ff7b3b]/60 bg-[#0b0c10] shadow-[0_0_32px_rgba(255,77,0,0.35)] sm:h-28 sm:w-28">
                <div className="h-14 w-20 rounded-lg border border-white/25 bg-gradient-to-br from-emerald-400/50 via-violet-500/45 to-orange-500/60 shadow-inner" />
              </div>
              <span
                style={{ opacity: labelOpacity }}
                className="mt-2 rounded-full border border-[#ff4d00]/40 bg-black/75 px-2.5 py-0.5 text-[10px] font-semibold text-[#ff9c6e] backdrop-blur-sm"
              >
                03 &bull; {t.exploded.parts.sensor}
              </span>
            </div>

            {/* 02: 24-105mm G Glass & Aperture Blades (shifts left) */}
            <div
              style={{
                transform: `translate3d(${-p * 78}px, ${p * 4}px, 0)`,
              }}
              className="absolute flex flex-col items-center transition-transform duration-150 ease-out"
            >
              <div className="relative flex h-28 w-28 items-center justify-center rounded-full border-2 border-white/25 bg-gradient-to-br from-[#1b1e28] to-[#08090d] shadow-[0_0_36px_rgba(0,0,0,0.8)] sm:h-32 sm:w-32">
                <svg viewBox="0 0 80 80" className="h-20 w-20" aria-hidden="true">
                  <circle cx="40" cy="40" r="34" stroke="#ff7b3b" strokeWidth="1.5" strokeDasharray="4 4" fill="none" />
                  <circle cx="40" cy="40" r="24" stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" fill="rgba(255,77,0,0.12)" />
                  <path
                    d="M40 16 L49 33 M61 28 L43 37 M56 54 L41 42 M33 60 L38 41 M19 42 L37 39 M26 23 L39 36"
                    stroke="#fafafa"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
              <span
                style={{ opacity: labelOpacity }}
                className="mt-2 rounded-full border border-white/15 bg-black/70 px-2.5 py-0.5 text-[10px] font-semibold text-zinc-200 backdrop-blur-sm"
              >
                02 &bull; {t.exploded.parts.optics}
              </span>
            </div>

            {/* 01: Front Lens Hood & Protective Glass (shifts furthest left) */}
            <div
              style={{
                transform: `translate3d(${-p * 175}px, ${p * -8}px, 0)`,
              }}
              className="absolute flex flex-col items-center transition-transform duration-150 ease-out"
            >
              <div className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-[#ff4d00]/70 bg-gradient-to-tr from-[#ff4d00]/20 via-amber-400/10 to-sky-400/20 backdrop-blur-sm sm:h-28 sm:w-28">
                <div className="h-16 w-16 rounded-full border border-white/30 bg-white/[0.04]" />
              </div>
              <span
                style={{ opacity: labelOpacity }}
                className="mt-2 rounded-full border border-white/15 bg-black/70 px-2.5 py-0.5 text-[10px] font-semibold text-zinc-200 backdrop-blur-sm"
              >
                01 &bull; {t.exploded.parts.hood}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
