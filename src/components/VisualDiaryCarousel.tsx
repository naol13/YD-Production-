"use client";

import { useMemo, useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, X, MapPin } from "lucide-react";
import { siteContent, type PortfolioProject } from "@/content/siteContent";
import { ScaleIn, ScrollTextReveal } from "./MotionPrimitives";
import { SmartVideoThumb } from "./SmartVideoThumb";
import { useLanguage } from "./LanguageProvider";
import { categoryLabelAmharicMap } from "@/lib/i18n";

const diaryTabIds = [
  "all",
  "weddings",
  "nikah",
  "shimglina",
  "portraits",
  "highlights",
  "videos",
] as const;

export function VisualDiaryCarousel() {
  const { lang, t } = useLanguage();
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [lightboxItem, setLightboxItem] = useState<PortfolioProject | null>(null);

  const items = useMemo(() => {
    const pool = siteContent.portfolioProjects.filter(
      (p) => p.categoryId !== "brand-identity"
    );
    if (activeCategory === "all") {
      const weddings = pool.filter((p) => p.categoryId === "weddings");
      const nikah = pool.filter((p) => p.categoryId === "nikah");
      const shimglina = pool.filter((p) => p.categoryId === "shimglina");
      const portraits = pool.filter((p) => p.categoryId === "portraits");
      const highlights = pool.filter((p) => p.categoryId === "highlights");
      const videos = pool.filter((p) => p.categoryId === "videos");
      return [
        weddings[0],
        nikah[0],
        shimglina[0],
        videos[0],
        portraits[0],
        highlights[0],
        weddings[1],
        nikah[1],
        videos[1],
        portraits[1],
      ].filter(Boolean) as PortfolioProject[];
    }
    return pool.filter((p) => p.categoryId === activeCategory);
  }, [activeCategory]);

  useEffect(() => {
    setActiveIndex(0);
  }, [activeCategory]);

  useEffect(() => {
    if (!lightboxItem) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setLightboxItem(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxItem]);

  const count = items.length;
  const safeIndex = count > 0 ? ((activeIndex % count) + count) % count : 0;

  const prevSlide = () => setActiveIndex((prev) => prev - 1);
  const nextSlide = () => setActiveIndex((prev) => prev + 1);

  const getWrappedOffset = (index: number): number => {
    let diff = index - safeIndex;
    if (diff > count / 2) diff -= count;
    if (diff < -count / 2) diff += count;
    return diff;
  };

  const getCatLabel = (id: string, fallback: string) =>
    lang === "am" ? categoryLabelAmharicMap[id] || fallback : fallback;

  return (
    <div className="yd-container">
      {/* Clean header — zero clutter text */}
      <div className="mx-auto max-w-3xl text-center">
        <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-zinc-500">
          {t.diary.eyebrow}
        </p>
        <ScrollTextReveal
          key={lang}
          text={t.diary.title}
          as="h2"
          className="font-display mt-3 text-3xl font-semibold text-[#09090b] sm:text-5xl"
        />
      </div>

      {/* Rounded pill category tabs + View More -> */}
      <div className="mt-7 flex flex-wrap items-center justify-center gap-2">
        {diaryTabIds.map((tabId) => {
          const isActive = activeCategory === tabId;
          return (
            <button
              key={tabId}
              type="button"
              onClick={() => setActiveCategory(tabId)}
              className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition-all duration-200 sm:text-sm ${
                isActive
                  ? "border-[#09090b] bg-[#09090b] text-white shadow-sm"
                  : "border-zinc-300 bg-white text-zinc-700 hover:border-[#09090b] hover:text-[#09090b]"
              }`}
            >
              {t.diary.tabs[tabId]}
            </button>
          );
        })}

        <Link
          href={
            activeCategory === "all"
              ? "/portfolio"
              : `/portfolio?category=${activeCategory}`
          }
          className="inline-flex items-center gap-1.5 rounded-full border border-[#09090b] bg-white px-4 py-1.5 text-xs font-semibold text-[#09090b] transition-all hover:bg-[#09090b] hover:text-white sm:text-sm"
        >
          <span>{t.diary.viewMore}</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {/* 3D Stacked / Fanned Carousel */}
      <ScaleIn className="relative mt-10">
        <div className="relative mx-auto h-[390px] w-full max-w-[1320px] overflow-hidden sm:h-[470px]">
          {items.map((item, idx) => {
            const offset = getWrappedOffset(idx);
            const absOffset = Math.abs(offset);

            if (absOffset > 2 && count > 4) return null;

            const isCenter = offset === 0;
            const translateX = offset * 205;
            const scale = isCenter ? 1 : absOffset === 1 ? 0.85 : 0.7;
            const zIndex = isCenter ? 30 : absOffset === 1 ? 20 : 10;
            const opacity = isCenter ? 1 : absOffset === 1 ? 0.95 : 0.75;

            return (
              <div
                key={`${activeCategory}-${item.slug}`}
                style={{
                  transform: `translate3d(calc(-50% + ${translateX}px), -50%, 0) scale(${scale})`,
                  zIndex,
                  opacity,
                }}
                className="absolute left-1/2 top-1/2 w-[235px] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:w-[305px]"
              >
                <button
                  type="button"
                  onClick={() => {
                    if (isCenter) {
                      setLightboxItem(item);
                    } else {
                      setActiveIndex(idx);
                    }
                  }}
                  aria-label={isCenter ? item.title : item.categoryLabel}
                  className={`group relative block aspect-[3/4] w-full overflow-hidden rounded-3xl bg-[#0b0c10] text-left shadow-2xl transition-shadow ${
                    isCenter
                      ? "ring-1 ring-black/10 shadow-[0_24px_60px_rgba(9,9,11,0.28)]"
                      : "cursor-pointer hover:brightness-105"
                  }`}
                >
                  {item.mediaType === "video" ? (
                    <SmartVideoThumb
                      src={item.mediaUrl}
                      alt={item.mediaAlt}
                      hoverPlay={isCenter}
                      playBadgeSize="md"
                    />
                  ) : (
                    <Image
                      src={item.mediaUrl}
                      alt={item.mediaAlt}
                      fill
                      sizes="(max-width: 640px) 235px, 305px"
                      className="object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  )}

                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/80 via-black/30 to-transparent"
                  />

                  {isCenter && (
                    <div className="absolute inset-x-4 bottom-4 pr-10">
                      <span className="inline-block rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white backdrop-blur-md">
                        {getCatLabel(item.categoryId, item.categoryLabel)}
                      </span>
                      <p className="mt-1.5 line-clamp-1 text-sm font-semibold text-white">
                        {item.title}
                      </p>
                    </div>
                  )}
                </button>
              </div>
            );
          })}
        </div>

        {/* Circular prev / next arrow controls */}
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={prevSlide}
            aria-label={t.diary.prev}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-zinc-300 bg-white text-[#09090b] transition-all hover:-translate-x-0.5 hover:border-[#09090b] hover:bg-[#09090b] hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          <span className="min-w-[56px] text-center text-xs font-semibold tabular-nums text-zinc-500">
            {safeIndex + 1} / {count}
          </span>

          <button
            type="button"
            onClick={nextSlide}
            aria-label={t.diary.next}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-zinc-300 bg-white text-[#09090b] transition-all hover:translate-x-0.5 hover:border-[#09090b] hover:bg-[#09090b] hover:text-white"
          >
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </ScaleIn>

      {/* Lightbox Modal */}
      {lightboxItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxItem.title}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          onClick={() => setLightboxItem(null)}
        >
          <div
            className="animate-fade-in-up relative w-full max-w-2xl overflow-hidden rounded-3xl border border-white/15 bg-[#0b0c10] text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#ff7b3b]">
                  {getCatLabel(lightboxItem.categoryId, lightboxItem.categoryLabel)}
                </p>
                <h3 className="font-display text-base font-semibold text-white">
                  {lightboxItem.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setLightboxItem(null)}
                aria-label={t.diary.close}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white hover:bg-white/15"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="relative flex max-h-[70vh] items-center justify-center bg-black p-2">
              {lightboxItem.mediaType === "video" ? (
                <video
                  src={lightboxItem.mediaUrl}
                  controls
                  autoPlay
                  playsInline
                  muted
                  className="max-h-[66vh] w-auto rounded-2xl"
                />
              ) : (
                <div className="relative h-[62vh] w-full">
                  <Image
                    src={lightboxItem.mediaUrl}
                    alt={lightboxItem.mediaAlt}
                    fill
                    sizes="(max-width: 768px) 100vw, 640px"
                    className="object-contain"
                  />
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 px-5 py-3.5 text-xs text-zinc-400">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#ff7b3b]" aria-hidden="true" />
                {t.brand.location}
              </span>
              <div className="flex items-center gap-3">
                <Link
                  href={`/portfolio/${lightboxItem.slug}`}
                  className="font-semibold text-zinc-200 underline underline-offset-4 hover:text-white"
                >
                  {t.diary.detailLink}
                </Link>
                <Link
                  href="/booking"
                  className="rounded-full bg-[#ff4d00] px-4 py-1.5 font-semibold text-white hover:bg-[#ff621f]"
                >
                  {t.diary.bookSimilar}
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
