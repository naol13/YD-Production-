"use client";

import { useState, type MouseEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { Aperture, ArrowRight, Film, Focus, Sparkles } from "lucide-react";
import { useLanguage } from "./LanguageProvider";

/**
 * Interactive floating 3D camera showcase inspired by the uploaded reference video
 * (warm crimson/burnt-orange rim glow, floating bob, mouse-driven 3D tilt, orbital ring,
 * and subtle shutter flash on click).
 */
export function FloatingCameraShowcase() {
  const { lang, t } = useLanguage();
  const [view, setView] = useState<"rig" | "body">("rig");
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, px: 0, py: 0 });
  const [flashing, setFlashing] = useState(false);

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-y * 14).toFixed(2)),
      ry: Number((x * 16).toFixed(2)),
      px: Number((x * -18).toFixed(1)),
      py: Number((y * -14).toFixed(1)),
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, px: 0, py: 0 });
  };

  const triggerShutter = () => {
    setFlashing(true);
    setTimeout(() => setFlashing(false), 260);
  };

  const copy =
    lang === "am"
      ? {
          eyebrow: "መሳሪያዎቻችን",
          title: "ዘመናዊ ካሜራ እና ሲኒማ ጥራት",
          rigTab: "የቀረጻ ስብስብ",
          bodyTab: "ሶኒ A7 III",
          chips: ["4K ቪዲዮ", "24-105mm G ሌንስ", "ፉል-ፍሬም", "ስቴዲ ሾት"],
          hint: "ካሜራውን ይንኩ ወይም ያንቀሳቅሱ",
        }
      : {
          eyebrow: "GEAR & CRAFT",
          title: "Built for Cinematic Detail",
          rigTab: "Cinema Rig",
          bodyTab: "Sony α7 III",
          chips: ["4K Cinema", "24-105mm G", "Full-Frame", "SteadyShot"],
          hint: "Move cursor or click to trigger shutter",
        };

  return (
    <div className="yd-container">
      <div className="grid items-center gap-12 lg:grid-cols-12">
        {/* Left copy + interactive view switch */}
        <div className="lg:col-span-5">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#ff4d00]/30 bg-[#ff4d00]/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-[#ff4d00] dark:border-[#ff4d00]/35 dark:text-[#ff7b3b]">
            <Aperture className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{copy.eyebrow}</span>
          </span>

          <h2 className="font-display mt-4 text-3xl font-semibold text-[#09090b] dark:text-white sm:text-5xl">
            {copy.title}
          </h2>

          {/* View Switcher */}
          <div className="mt-7 inline-flex rounded-full border border-zinc-200 bg-white p-1 dark:border-white/15 dark:bg-white/[0.04]">
            <button
              type="button"
              onClick={() => setView("rig")}
              aria-pressed={view === "rig"}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
                view === "rig"
                  ? "bg-[#ff4d00] text-white shadow-sm"
                  : "text-zinc-600 hover:text-[#09090b] dark:text-zinc-400 dark:hover:text-white"
              }`}
            >
              {copy.rigTab}
            </button>
            <button
              type="button"
              onClick={() => setView("body")}
              aria-pressed={view === "body"}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
                view === "body"
                  ? "bg-[#ff4d00] text-white shadow-sm"
                  : "text-zinc-600 hover:text-[#09090b] dark:text-zinc-400 dark:hover:text-white"
              }`}
            >
              {copy.bodyTab}
            </button>
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            {copy.chips.map((chip) => (
              <span
                key={chip}
                className="rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300"
              >
                {chip}
              </span>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              href="/booking"
              className="inline-flex items-center gap-2 rounded-full bg-[#ff4d00] px-6 py-3 text-sm font-semibold text-white shadow-[0_0_24px_rgba(255,77,0,0.35)] transition-all hover:-translate-y-0.5 hover:bg-[#ff621f]"
            >
              <span>{t.nav.cta}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <span className="text-xs text-zinc-500">{copy.hint}</span>
          </div>
        </div>

        {/* Right Interactive 3D Floating Camera Stage */}
        <div
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          onClick={triggerShutter}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              triggerShutter();
            }
          }}
          aria-label="Interactive floating camera showcase"
          className="relative flex min-h-[380px] cursor-pointer items-center justify-center overflow-hidden rounded-[2rem] border border-zinc-200 bg-[#070506] p-8 dark:border-white/10 sm:min-h-[460px] lg:col-span-7"
        >
          {/* Warm crimson / burnt-orange glow backdrop echoing the uploaded video */}
          <div
            aria-hidden="true"
            className="animate-ambient-pulse pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_55%_48%,rgba(220,52,12,0.55),rgba(130,22,4,0.28)_42%,transparent_72%)]"
          />

          {/* Orbital dashed ring */}
          <div
            aria-hidden="true"
            className="animate-orbit-slow pointer-events-none absolute h-[320px] w-[320px] rounded-full border border-dashed border-[#ff7b3b]/25 sm:h-[390px] sm:w-[390px]"
          />

          {/* Floating parallax spec badges */}
          <div
            style={{
              transform: `translate3d(${tilt.px * 0.9}px, ${tilt.py * 0.9}px, 0)`,
            }}
            className="pointer-events-none absolute left-5 top-5 z-20 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/55 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-md transition-transform duration-200 sm:left-7 sm:top-7"
          >
            <Film className="h-3.5 w-3.5 text-[#ff7b3b]" aria-hidden="true" />
            <span>4K 24fps</span>
          </div>

          <div
            style={{
              transform: `translate3d(${-tilt.px * 0.7}px, ${-tilt.py * 0.7}px, 0)`,
            }}
            className="pointer-events-none absolute bottom-5 right-5 z-20 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/55 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-md transition-transform duration-200 sm:bottom-7 sm:right-7"
          >
            <Focus className="h-3.5 w-3.5 text-[#ff7b3b]" aria-hidden="true" />
            <span>Sony α7 III</span>
          </div>

          <div
            style={{
              transform: `translate3d(${-tilt.px * 0.5}px, ${tilt.py * 0.5}px, 0)`,
            }}
            className="pointer-events-none absolute right-6 top-6 z-20 hidden items-center gap-1.5 rounded-full border border-[#ff4d00]/35 bg-[#ff4d00]/15 px-3 py-1 text-[11px] font-semibold text-amber-200 backdrop-blur-md transition-transform duration-200 sm:inline-flex"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>FE 24-105mm G</span>
          </div>

          {/* 3D Floating Camera Frame */}
          <div
            style={{
              transform: `perspective(1100px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
            }}
            className="relative z-10 w-full max-w-[380px] transition-transform duration-200 ease-out"
          >
            <div className="animate-camera-float relative">
              {view === "rig" ? (
                <div className="relative aspect-square overflow-hidden rounded-3xl border border-white/20 bg-[#14161a] shadow-[0_32px_70px_rgba(0,0,0,0.75)]">
                  <Image
                    src="/images/sony-flatlay-dark.jpg"
                    alt="Sony Alpha 7 III dark cinema rig with 24-105mm G lens and Deity mic"
                    fill
                    sizes="(max-width: 768px) 320px, 380px"
                    className="object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/10"
                  />
                </div>
              ) : (
                <div className="relative aspect-square overflow-hidden rounded-3xl border border-white/25 bg-white p-4 shadow-[0_32px_70px_rgba(0,0,0,0.75)]">
                  <div className="relative h-full w-full">
                    <Image
                      src="/images/sony-a7iii-front.jpg"
                      alt="Sony Alpha 7 III camera body front view"
                      fill
                      sizes="(max-width: 768px) 320px, 380px"
                      className="object-contain"
                    />
                  </div>
                </div>
              )}

              {/* Subtle shutter flash overlay on click */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 rounded-3xl bg-white transition-opacity duration-200 ${
                  flashing ? "opacity-75" : "opacity-0"
                }`}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
