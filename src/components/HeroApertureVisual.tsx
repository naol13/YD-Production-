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
import { BrandMark } from "./BrandMark";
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
        className="animate-ambient-pulse pointer-events-none absolute left-1/2 top-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#ff4d00]/22 blur-3xl"
      />

      <div className="relative grid items-center gap-6 px-2 py-4 md:grid-cols-11">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 md:col-span-4 md:grid-cols-1">
          {leftNodes.map((node) => {
            const Icon = node.icon;
            return (
              <Link
                key={node.href + node.label}
                href={node.href}
                className="group flex items-center justify-between gap-3 rounded-2xl border border-white/15 bg-[#0b0c10]/70 px-4 py-3 text-left backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-[#ff4d00]/70 hover:bg-[#12141c]/85"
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

        <div className="relative flex items-center justify-center py-6 md:col-span-3">
          <svg
            viewBox="0 0 280 180"
            fill="none"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 hidden h-full w-full md:block"
          >
            <path d="M0 30 H64 L106 90" stroke="rgba(255,255,255,0.1)" strokeWidth="1.5" />
            <path d="M0 90 H106" stroke="rgba(255,255,255,0.1)" strokeWidth="1.5" />
            <path d="M0 150 H64 L106 90" stroke="rgba(255,255,255,0.1)" strokeWidth="1.5" />
            <path d="M280 30 H216 L174 90" stroke="rgba(255,255,255,0.1)" strokeWidth="1.5" />
            <path d="M280 90 H174" stroke="rgba(255,255,255,0.1)" strokeWidth="1.5" />
            <path d="M280 150 H216 L174 90" stroke="rgba(255,255,255,0.1)" strokeWidth="1.5" />

            <path d="M0 30 H64 L106 90" stroke="#ff4d00" strokeWidth="2" strokeLinecap="round" className="animate-beam-travel" />
            <path d="M0 90 H106" stroke="#ff7b3b" strokeWidth="2" strokeLinecap="round" className="animate-beam-travel" style={{ animationDelay: "0.9s" }} />
            <path d="M0 150 H64 L106 90" stroke="#ff4d00" strokeWidth="2" strokeLinecap="round" className="animate-beam-travel" style={{ animationDelay: "1.7s" }} />
            <path d="M280 30 H216 L174 90" stroke="#ff7b3b" strokeWidth="2" strokeLinecap="round" className="animate-beam-travel" style={{ animationDelay: "0.4s" }} />
            <path d="M280 90 H174" stroke="#ff4d00" strokeWidth="2" strokeLinecap="round" className="animate-beam-travel" style={{ animationDelay: "1.3s" }} />
            <path d="M280 150 H216 L174 90" stroke="#ff7b3b" strokeWidth="2" strokeLinecap="round" className="animate-beam-travel" style={{ animationDelay: "2.1s" }} />
          </svg>

          <div className="relative z-10 flex flex-col items-center rounded-2xl border border-[#ff4d00]/45 bg-[#0b0c10] px-6 py-5 shadow-[0_0_55px_rgba(255,77,0,0.28)]">
            <BrandMark size="lg" />
            <span className="mt-2.5 text-[10px] font-bold uppercase tracking-[0.22em] text-[#ff7b3b]">
              {t.hero.studioLabel}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 md:col-span-4 md:grid-cols-1">
          {rightNodes.map((node) => {
            const Icon = node.icon;
            return (
              <Link
                key={node.href + node.label}
                href={node.href}
                className="group flex items-center justify-between gap-3 rounded-2xl border border-white/15 bg-[#0b0c10]/70 px-4 py-3 text-left backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-[#ff4d00]/70 hover:bg-[#12141c]/85"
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
