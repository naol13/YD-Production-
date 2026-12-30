"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Pause, Play as PlayIcon, ArrowRight } from "lucide-react";
import { useSiteContent } from "./SiteContentProvider";
import { SmartVideoThumb } from "./SmartVideoThumb";
import { useLanguage } from "./LanguageProvider";
import { categoryLabelAmharicMap } from "@/lib/i18n";

/**
 * 04 Horizontal scroll: Seamless automatic continuous horizontal marquee rail.
 */
export function HorizontalScrollGallery() {
  const { lang, t } = useLanguage();
  const siteContent = useSiteContent();
  const [paused, setPaused] = useState(false);

  const showcaseItems = siteContent.portfolioProjects
    .filter((p) => p.categoryId !== "brand-identity")
    .slice(0, 12);

  const trackItems = [...showcaseItems, ...showcaseItems];

  const getCatLabel = (id: string, fallback: string) =>
    lang === "am"
      ? siteContent.portfolioCategories.find((c) => c.id === id)?.labelAm?.trim() ||
        categoryLabelAmharicMap[id] ||
        fallback
      : fallback;

  return (
    <div className="overflow-hidden">
      <div className="yd-container flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-zinc-50 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-[#ff4d00] dark:border-white/10 dark:bg-white/[0.04] dark:text-[#ff7b3b]">
            {t.stories.eyebrow}
          </span>
          <h2 className="font-display mt-3 text-2xl font-semibold text-[#09090b] dark:text-white sm:text-4xl">
            {t.stories.title}
          </h2>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setPaused((prev) => !prev)}
            aria-pressed={paused}
            aria-label={paused ? t.stories.play : t.stories.pause}
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 transition-colors hover:border-[#ff4d00] hover:text-[#09090b] dark:border-white/15 dark:bg-white/[0.04] dark:text-zinc-200 dark:hover:text-white"
          >
            {paused ? (
              <>
                <PlayIcon className="h-3.5 w-3.5 text-[#ff4d00] dark:text-[#ff7b3b]" aria-hidden="true" />
                <span>{t.stories.play}</span>
              </>
            ) : (
              <>
                <Pause className="h-3.5 w-3.5 text-[#ff4d00] dark:text-[#ff7b3b]" aria-hidden="true" />
                <span>{t.stories.pause}</span>
              </>
            )}
          </button>

          <Link
            href="/portfolio"
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 bg-white px-4 py-2 text-xs font-semibold text-[#09090b] transition-colors hover:border-[#ff4d00] hover:bg-[#ff4d00]/10 dark:border-white/15 dark:bg-white/[0.04] dark:text-white dark:hover:bg-[#ff4d00]/15"
          >
            <span>{t.stories.all}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Automatic infinite horizontal stream */}
      <div className="marquee-wrapper relative mt-8 w-full overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-white to-transparent dark:from-[#050507] sm:w-20"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-white to-transparent dark:from-[#050507] sm:w-20"
        />

        <div
          style={paused ? { animationPlayState: "paused" } : undefined}
          className="animate-marquee-track gap-5 px-2 py-2"
        >
          {trackItems.map((item, index) => {
            const isClone = index >= showcaseItems.length;

            return (
              <Link
                key={`${item.slug}-${index}`}
                href={`/portfolio/${item.slug}`}
                tabIndex={isClone ? -1 : undefined}
                aria-hidden={isClone ? true : undefined}
                className="group relative aspect-[3/4] w-56 shrink-0 overflow-hidden rounded-2xl border border-zinc-200 bg-[#0b0c10] transition-all duration-300 hover:-translate-y-1 hover:border-[#ff4d00]/60 dark:border-white/10 sm:w-64 lg:w-72"
              >
                {item.mediaType === "video" ? (
                  <SmartVideoThumb
                    src={item.mediaUrl}
                    alt={isClone ? "" : item.mediaAlt}
                    hoverPlay={!isClone}
                    playBadgeSize="sm"
                  />
                ) : (
                  <Image
                    src={item.mediaUrl}
                    alt={isClone ? "" : item.mediaAlt}
                    fill
                    sizes="(max-width: 640px) 224px, (max-width: 1024px) 256px, 288px"
                    className="object-cover object-top transition-transform duration-500 group-hover:scale-105"
                  />
                )}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/85 via-black/30 to-transparent"
                />
                <div className="absolute inset-x-3.5 bottom-3.5">
                  <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#ff7b3b]">
                    {getCatLabel(item.categoryId, item.categoryLabel)}
                  </span>
                  <p className="mt-0.5 line-clamp-1 text-sm font-semibold text-white">
                    {item.title}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
