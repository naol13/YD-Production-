"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Camera, Film, HeartHandshake, Baby, ShieldCheck, ArrowRight } from "lucide-react";
import { siteContent } from "@/content/siteContent";
import { AnimatedLogoMark } from "./AnimatedLogoMark";
import { useLanguage } from "./LanguageProvider";

export function ShowcaseTabs() {
  const { t } = useLanguage();
  const [activeId, setActiveId] = useState<
    "brand" | "weddings" | "nikah" | "shimglina" | "portraits"
  >("brand");

  const showcaseItems = [
    {
      id: "brand" as const,
      icon: ShieldCheck,
      ctaHref: "/booking",
      portfolioHref: "/portfolio?category=brand-identity",
      imageSrc: siteContent.brand.bannerNavySrc,
      imageAlt: "YD Production official animated brand mark and wordmark",
      ...t.showcase.tabs.brand,
    },
    {
      id: "weddings" as const,
      icon: HeartHandshake,
      ctaHref: "/booking?service=event-coverage",
      portfolioHref: "/portfolio?category=weddings",
      imageSrc: "/portfolio/weddings/Screenshot_20261218_160828_TikTok.jpg",
      imageAlt: "YD Production wedding couple portrait",
      ...t.showcase.tabs.weddings,
    },
    {
      id: "nikah" as const,
      icon: Camera,
      ctaHref: "/booking?service=photography",
      portfolioHref: "/portfolio?category=nikah",
      imageSrc: "/portfolio/nikah/06bb31b97ac0ee8b78c6cb5933f1b1d5.webp",
      imageAlt: "YD Production Nikah ceremony portrait",
      ...t.showcase.tabs.nikah,
    },
    {
      id: "shimglina" as const,
      icon: Film,
      ctaHref: "/booking?service=event-coverage",
      portfolioHref: "/portfolio?category=shimglina",
      imageSrc: "/portfolio/shimglna/Screenshot_20261218_161532_TikTok.jpg",
      imageAlt: "YD Production Shimglina celebration portrait",
      ...t.showcase.tabs.shimglina,
    },
    {
      id: "portraits" as const,
      icon: Baby,
      ctaHref: "/booking?service=photography",
      portfolioHref: "/portfolio?category=portraits",
      imageSrc: "/portfolio/portrait/Screenshot_20261218_160902_TikTok.jpg",
      imageAlt: "YD Production studio portrait session",
      ...t.showcase.tabs.portraits,
    },
  ];

  const activeItem =
    showcaseItems.find((item) => item.id === activeId) || showcaseItems[0];

  return (
    <div>
      <div
        role="tablist"
        aria-label="YD Production showcase focus"
        className="mx-auto flex max-w-4xl flex-wrap items-center justify-center gap-2.5"
      >
        {showcaseItems.map((item) => {
          const Icon = item.icon;
          const isActive = item.id === activeId;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveId(item.id)}
              className={`inline-flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-xs font-semibold transition-all duration-200 sm:text-sm ${
                isActive
                  ? "-translate-y-0.5 border-[#ff4d00] bg-[#09090b] text-white shadow-lg dark:bg-[#ff4d00]"
                  : "border-zinc-200 bg-white text-zinc-700 hover:-translate-y-0.5 hover:border-zinc-300 hover:text-[#09090b] hover:shadow-sm dark:border-white/10 dark:bg-[#0b0c10] dark:text-zinc-300 dark:hover:border-white/25 dark:hover:text-white"
              }`}
            >
              <Icon
                className={`h-4 w-4 ${isActive ? "text-[#ff7b3b] dark:text-white" : "text-[#ff4d00] dark:text-[#ff7b3b]"}`}
                aria-hidden="true"
              />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      <div
        key={activeItem.id}
        className="animate-fade-in-up mx-auto mt-8 max-w-6xl overflow-hidden rounded-3xl border border-zinc-200/90 bg-gradient-to-b from-[#fafafa] to-[#f1f1f4] p-6 shadow-sm dark:border-white/10 dark:from-[#0b0c10] dark:to-[#12141c] sm:p-10"
      >
        <div className="grid items-center gap-8 md:grid-cols-12">
          <div className="md:col-span-5">
            {activeItem.id === "brand" ? (
              <div className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-2xl border border-zinc-200 bg-white p-6 dark:border-white/10 dark:bg-[#050507] sm:p-8">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(255,77,0,0.09),transparent_68%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(255,77,0,0.18),transparent_68%)]"
                />
                <AnimatedLogoMark
                  variant="lockup"
                  ariaLabel={`${t.brand.name} — click to snap shutter`}
                  className="relative z-10 h-auto w-full max-w-[300px] text-[#09090b] dark:text-white"
                />
              </div>
            ) : (
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-zinc-200 bg-[#0b0c10] dark:border-white/10">
                <Image
                  src={activeItem.imageSrc}
                  alt={activeItem.imageAlt}
                  fill
                  sizes="(max-width: 768px) 100vw, 440px"
                  className="object-cover object-top"
                />
              </div>
            )}
          </div>

          <div className="text-left md:col-span-7">
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#ff4d00] dark:text-[#ff7b3b]">
              {activeItem.eyebrow}
            </span>
            <h3 className="font-display mt-2 text-2xl font-semibold text-[#09090b] dark:text-white">
              {activeItem.title}
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400 sm:text-base">
              {activeItem.desc}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href={activeItem.ctaHref}
                className="inline-flex items-center gap-2 rounded-full bg-[#ff4d00] px-5 py-2.5 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-[#ff621f]"
              >
                <span>{activeItem.cta}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href={activeItem.portfolioHref}
                className="text-sm font-semibold text-[#09090b] underline decoration-zinc-300 underline-offset-4 hover:text-[#ff4d00] dark:text-zinc-200 dark:decoration-white/25 dark:hover:text-[#ff7b3b]"
              >
                {t.showcase.openCategory}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
