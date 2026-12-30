"use client";

import Link from "next/link";
import {
  Camera,
  Film,
  Layers,
  Sparkles,
  HeartHandshake,
  Baby,
} from "lucide-react";
import { AnimatedLogoMark } from "./AnimatedLogoMark";
import { useLanguage } from "./LanguageProvider";

export function HeroApertureVisual() {
  const { t } = useLanguage();

  const leftNodes = [
    { label: t.hero.nodes.photography, href: "/services#photography", icon: Camera },
    { label: t.hero.nodes.weddings, href: "/booking?service=event-coverage", icon: HeartHandshake },
    { label: t.hero.nodes.combined, href: "/services#event-coverage", icon: Layers },
  ];

  const rightNodes = [
    { label: t.hero.nodes.videography, href: "/services#videography", icon: Film },
    { label: t.hero.nodes.babyShowers, href: "/booking?service=photography", icon: Baby },
    { label: t.hero.nodes.postProduction, href: "/services#post-production", icon: Sparkles },
  ];

  return (
    <div className="relative mx-auto mt-12 w-full">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-3xl bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:36px_36px] [mask-image:radial-gradient(ellipse_at_center,black_40%,transparent_80%)]"
      />

      <div
        aria-hidden="true"
        className="animate-ambient-pulse pointer-events-none absolute left-1/2 top-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#ff4d00]/20 blur-3xl"
      />

      <div className="relative grid items-center gap-6 px-2 py-4 md:grid-cols-11 md:gap-0">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 md:col-span-4 md:grid-cols-1">
          {leftNodes.map((node) => {
            const Icon = node.icon;
            return (
              <Link
                key={node.href + node.label}
                href={node.href}
                className="group relative z-10 flex items-center justify-between gap-3 rounded-2xl border border-white/15 bg-[#0b0c10]/70 px-4 py-3 text-left backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-[#ff4d00]/70 hover:bg-[#12141c]/85"
              >
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-[#ff7b3b] transition-colors group-hover:border-[#ff4d00]/50 group-hover:bg-[#ff4d00]/15">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-semibold text-zinc-200 sm:text-sm">
                    {node.label}
                  </span>
                </div>
                <span className="text-xs text-zinc-500 transition-transform group-hover:translate-x-0.5 group-hover:text-[#ff7b3b]">
                  &rarr;
                </span>
              </Link>
            );
          })}
        </div>

        {/* Center hub: flowing service connector lines + card-sized frameless animated logo */}
        <div className="relative flex min-h-[168px] items-center justify-center py-4 md:col-span-3 md:min-h-[196px]">
          <svg
            viewBox="0 0 300 180"
            fill="none"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 hidden h-full w-full md:block"
          >
            {/* Static subtle connector tracks */}
            <path d="M0 30 H58 L98 90" stroke="rgba(255,255,255,0.16)" strokeWidth="1.25" />
            <path d="M0 90 H94" stroke="rgba(255,255,255,0.16)" strokeWidth="1.25" />
            <path d="M0 150 H58 L98 90" stroke="rgba(255,255,255,0.16)" strokeWidth="1.25" />
            <path d="M300 30 H242 L202 90" stroke="rgba(255,255,255,0.16)" strokeWidth="1.25" />
            <path d="M300 90 H206" stroke="rgba(255,255,255,0.16)" strokeWidth="1.25" />
            <path d="M300 150 H242 L202 90" stroke="rgba(255,255,255,0.16)" strokeWidth="1.25" />

            {/* Flowing orange light beams linking services into the logo */}
            <path d="M0 30 H58 L98 90" stroke="#ff4d00" strokeWidth="2" strokeLinecap="round" className="animate-beam-travel" />
            <path d="M0 90 H94" stroke="#ff7b3b" strokeWidth="2" strokeLinecap="round" className="animate-beam-travel" style={{ animationDelay: "0.9s" }} />
            <path d="M0 150 H58 L98 90" stroke="#ff4d00" strokeWidth="2" strokeLinecap="round" className="animate-beam-travel" style={{ animationDelay: "1.7s" }} />
            <path d="M300 30 H242 L202 90" stroke="#ff7b3b" strokeWidth="2" strokeLinecap="round" className="animate-beam-travel" style={{ animationDelay: "0.4s" }} />
            <path d="M300 90 H206" stroke="#ff4d00" strokeWidth="2" strokeLinecap="round" className="animate-beam-travel" style={{ animationDelay: "1.3s" }} />
            <path d="M300 150 H242 L202 90" stroke="#ff7b3b" strokeWidth="2" strokeLinecap="round" className="animate-beam-travel" style={{ animationDelay: "2.1s" }} />
          </svg>

          <AnimatedLogoMark
            ariaLabel={`${t.hero.studioLabel} — click to snap shutter`}
            className="relative z-10 h-36 w-36 text-white drop-shadow-[0_0_28px_rgba(255,107,43,0.28)] sm:h-40 sm:w-40 lg:h-44 lg:w-44"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 md:col-span-4 md:grid-cols-1">
          {rightNodes.map((node) => {
            const Icon = node.icon;
            return (
              <Link
                key={node.href + node.label}
                href={node.href}
                className="group relative z-10 flex items-center justify-between gap-3 rounded-2xl border border-white/15 bg-[#0b0c10]/70 px-4 py-3 text-left backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-[#ff4d00]/70 hover:bg-[#12141c]/85"
              >
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-[#ff7b3b] transition-colors group-hover:border-[#ff4d00]/50 group-hover:bg-[#ff4d00]/15">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-semibold text-zinc-200 sm:text-sm">
                    {node.label}
                  </span>
                </div>
                <span className="text-xs text-zinc-500 transition-transform group-hover:translate-x-0.5 group-hover:text-[#ff7b3b]">
                  &rarr;
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
