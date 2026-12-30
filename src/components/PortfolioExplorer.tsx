"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  FolderOpen,
  Phone,
  X,
} from "lucide-react";
import { useSiteContent } from "./SiteContentProvider";
import { Reveal, ScaleIn, SpotlightCard } from "./MotionPrimitives";
import { SmartVideoThumb } from "./SmartVideoThumb";
import { AnimatedLogoMark } from "./AnimatedLogoMark";
import { DriftWall } from "./DriftWall";
import { useLanguage } from "./LanguageProvider";
import { useTheme } from "./ThemeProvider";
import { categoryLabelAmharicMap } from "@/lib/i18n";

interface PortfolioExplorerProps {
  initialCategory?: string;
}

export function PortfolioExplorer({ initialCategory = "all" }: PortfolioExplorerProps) {
  const { lang, t } = useLanguage();
  const { theme } = useTheme();
  const siteContent = useSiteContent();
  const validIds = new Set<string>(siteContent.portfolioCategories.map((c) => c.id));
  const [activeCategory, setActiveCategory] = useState<string>(
    validIds.has(initialCategory) ? initialCategory : "all"
  );
  const [wallCols, setWallCols] = useState<number>(0);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const updateCols = () => {
      const w = window.innerWidth;
      if (w >= 1280) setWallCols(5);
      else if (w >= 1024) setWallCols(4);
      else if (w >= 640) setWallCols(3);
      else setWallCols(0); // Mobile keeps calm native scrolling stack
    };
    updateCols();
    window.addEventListener("resize", updateCols);
    return () => window.removeEventListener("resize", updateCols);
  }, []);

  const filteredProjects =
    activeCategory === "all"
      ? siteContent.portfolioProjects
      : siteContent.portfolioProjects.filter(
          (project) => project.categoryId === activeCategory
        );

  const selectedIndex = selectedSlug
    ? filteredProjects.findIndex((p) => p.slug === selectedSlug)
    : -1;
  const selectedProject = selectedIndex >= 0 ? filteredProjects[selectedIndex] : null;

  const closeLightbox = useCallback(() => {
    setSelectedSlug(null);
  }, []);

  const stepLightbox = useCallback(
    (delta: number) => {
      if (filteredProjects.length <= 1 || selectedIndex < 0) return;
      const nextIndex =
        (selectedIndex + delta + filteredProjects.length) % filteredProjects.length;
      setSelectedSlug(filteredProjects[nextIndex].slug);
    },
    [filteredProjects, selectedIndex]
  );

  useEffect(() => {
    setSelectedSlug(null);
  }, [activeCategory]);

  useEffect(() => {
    if (!selectedProject) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeLightbox();
      else if (event.key === "ArrowRight") stepLightbox(1);
      else if (event.key === "ArrowLeft") stepLightbox(-1);
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [selectedProject, closeLightbox, stepLightbox]);

  const getCategoryLabel = (id: string, fallback: string, labelAm?: string) => {
    if (lang === "am") {
      return labelAm?.trim() || categoryLabelAmharicMap[id] || fallback;
    }
    return fallback;
  };

  const renderProjectCard = (
    project: (typeof filteredProjects)[number],
    isClone = false
  ) => {
    const isBrand = project.categoryId === "brand-identity";
    const isVideo = project.mediaType === "video";
    const isSelected = selectedSlug === project.slug;

    return (
      <SpotlightCard
        theme={theme}
        className={`flex flex-col overflow-hidden rounded-3xl border bg-[#fafafa] shadow-sm transition-colors hover:border-[#ff4d00]/45 hover:bg-white hover:shadow-lg dark:bg-[#0b0c10] dark:hover:bg-[#101218] ${
          isSelected
            ? "border-[#ff4d00] ring-2 ring-[#ff4d00]/35"
            : "border-zinc-200 dark:border-white/10"
        }`}
      >
        <article className="flex flex-col">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedSlug(project.slug);
            }}
            aria-label={`${project.title} — ${t.portfolioPage.view}`}
            className={`relative block w-full cursor-zoom-in select-none overflow-hidden bg-[#0b0c10] text-left focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[#ff4d00] ${
              isVideo
                ? ""
                : isBrand
                ? "aspect-[4/3]"
                : "aspect-[3/4]"
            }`}
          >
            {isVideo ? (
              <SmartVideoThumb
                src={project.mediaUrl}
                alt={project.mediaAlt}
                autoAspect
                hoverPlay
                playBadgeSize="md"
                preloadMode={isClone ? "none" : "metadata"}
              />
            ) : project.mediaUrl.includes("yd-banner-navy") ? (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[#0b0c10] to-[#12141c] p-5">
                <AnimatedLogoMark
                  variant="lockup"
                  ariaLabel={`${project.title}`}
                  className="h-auto w-full max-w-[230px] text-white"
                />
              </div>
            ) : (
              <Image
                src={project.mediaUrl}
                alt={project.mediaAlt}
                fill
                draggable={false}
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 33vw, 20vw"
                className="pointer-events-none select-none object-cover object-top transition-transform duration-500 group-hover:scale-[1.04]"
              />
            )}
          </button>

          <div className="flex flex-col justify-between p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="truncate font-semibold text-[#ff4d00] dark:text-[#ff7b3b]">
                {getCategoryLabel(
                  project.categoryId,
                  project.categoryLabel,
                  siteContent.portfolioCategories.find(
                    (c) => c.id === project.categoryId
                  )?.labelAm
                )}
              </span>
              <span className="shrink-0 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                {isVideo
                  ? t.portfolioPage.videoBadge
                  : t.portfolioPage.photoBadge}
              </span>
            </div>

            <h2 className="font-display mt-2 line-clamp-1 text-sm font-semibold text-[#09090b] dark:text-white sm:text-base">
              <Link
                href={`/portfolio/${project.slug}`}
                className="hover:text-[#ff4d00] dark:hover:text-[#ff7b3b]"
              >
                {project.title}
              </Link>
            </h2>

            <div className="mt-4 flex items-center justify-between border-t border-zinc-200/80 pt-3 dark:border-white/10">
              <span className="truncate text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                {t.brand.location}
              </span>
              <Link
                href={`/portfolio/${project.slug}`}
                className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#09090b] hover:text-[#ff4d00] dark:text-zinc-200 dark:hover:text-[#ff7b3b]"
              >
                <span>
                  {isVideo ? t.portfolioPage.watch : t.portfolioPage.view}
                </span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </article>
      </SpotlightCard>
    );
  };

  const effectiveCols =
    wallCols >= 3 ? Math.min(wallCols, filteredProjects.length) : 0;
  const useDriftWall = effectiveCols >= 3;

  return (
    <div>
      {/* Category Filter Tabs */}
      <Reveal>
        <div
          role="tablist"
          aria-label="Portfolio categories"
          className="flex flex-wrap gap-2.5"
        >
          {siteContent.portfolioCategories.map((category) => {
            const isSelected = activeCategory === category.id;
            return (
              <button
                key={category.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveCategory(category.id)}
                className={`rounded-lg px-4 py-2 text-sm font-semibold whitespace-nowrap transition-all duration-200 ${
                  isSelected
                    ? "bg-[#ff4d00] text-white shadow-sm"
                    : "border border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-[#ff4d00]/50 hover:text-[#09090b] dark:border-white/10 dark:bg-[#0b0c10] dark:text-zinc-300 dark:hover:text-white"
                }`}
              >
                {getCategoryLabel(category.id, category.label, category.labelAm)}
              </button>
            );
          })}
        </div>
      </Reveal>

      {/* Portfolio Grid: 5-column DriftWall on desktop (4 on lg, 3 on sm) with live background drift during focus lightbox */}
      {filteredProjects.length > 0 ? (
        useDriftWall ? (
          <div key={`${activeCategory}-${effectiveCols}`} className="mt-8">
            <DriftWall
              items={filteredProjects}
              getKey={(project) => project.slug}
              renderItem={(project, _index, isClone) =>
                renderProjectCard(project, isClone)
              }
              columns={effectiveCols}
              gap={18}
              viewportHeight={effectiveCols >= 5 ? 860 : effectiveCols >= 4 ? 820 : 760}
              tilt={5}
              turn={-4}
              perspective={1500}
              depth={28}
              speed={26}
              direction="up"
              variance={0.38}
              parallax={0.35}
              pauseOnHover={false}
              pausedKey={selectedSlug}
              onItemClick={(project) => setSelectedSlug(project.slug)}
              lift={22}
              fade={0.14}
              dim={0.86}
              overlayColor={theme === "dark" ? "#050507" : "#ffffff"}
              overlayOpacity={theme === "dark" ? 0.08 : 0.06}
              ariaLabel="Portfolio gallery wall"
            />
          </div>
        ) : (
          <div
            key={activeCategory}
            className="mt-8 grid items-start gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
          >
            {filteredProjects.map((project, index) => (
              <ScaleIn key={project.slug} delayMs={Math.min(index * 45, 320)}>
                {renderProjectCard(project)}
              </ScaleIn>
            ))}
          </div>
        )
      ) : (
        <div
          key={`empty-${activeCategory}`}
          className="animate-fade-in-up mt-8 rounded-3xl border border-dashed border-zinc-300 bg-[#fafafa] p-10 text-center sm:p-14"
        >
          <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[#050507] text-[#ff7b3b]">
            <FolderOpen className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="font-display mt-5 text-2xl font-semibold text-[#09090b]">
            {t.portfolioPage.emptyTitle}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-600">
            {t.portfolioPage.emptyDesc}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setActiveCategory("all")}
              className="rounded-full border border-zinc-300 bg-white px-5 py-2.5 text-sm font-semibold text-[#09090b] hover:bg-zinc-100"
            >
              {t.portfolioPage.showAll}
            </button>
            <a
              href={siteContent.contacts.phones[0].href}
              className="inline-flex items-center gap-2 rounded-full border border-zinc-300 bg-white px-5 py-2.5 text-sm font-semibold text-[#09090b] hover:border-[#ff4d00]"
            >
              <Phone className="h-4 w-4 text-[#ff4d00]" aria-hidden="true" />
              <span>{siteContent.contacts.phones[0].display}</span>
            </a>
          </div>
        </div>
      )}

      {/* Full-size Focus Lightbox (rendered in a portal so background DriftWall keeps moving smoothly) */}
      {mounted &&
        selectedProject &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={selectedProject.title}
            onClick={closeLightbox}
            className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[3px] transition-opacity duration-200 sm:p-8"
          >
            <button
              type="button"
              onClick={closeLightbox}
              aria-label={t.diary.close}
              className="absolute right-4 top-4 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-black/65 text-white transition-colors hover:border-[#ff4d00] hover:bg-[#ff4d00] sm:right-6 sm:top-6"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>

            {filteredProjects.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    stepLightbox(-1);
                  }}
                  aria-label={t.diary.prev}
                  className="absolute left-3 top-1/2 z-10 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/65 text-white transition-colors hover:border-[#ff4d00] hover:bg-[#ff4d00] sm:left-6"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    stepLightbox(1);
                  }}
                  aria-label={t.diary.next}
                  className="absolute right-3 top-1/2 z-10 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/65 text-white transition-colors hover:border-[#ff4d00] hover:bg-[#ff4d00] sm:right-6"
                >
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </>
            )}

            <div
              onClick={(e) => e.stopPropagation()}
              className="animate-fade-in-up relative flex max-h-[92vh] w-full max-w-5xl flex-col items-center gap-4"
            >
              <div className="flex w-full items-center justify-center overflow-hidden rounded-3xl bg-black/60 shadow-[0_32px_90px_-16px_rgba(0,0,0,0.85)]">
                {selectedProject.mediaType === "video" ? (
                  <video
                    key={selectedProject.slug}
                    src={selectedProject.mediaUrl}
                    controls
                    autoPlay
                    playsInline
                    onError={(e) => e.stopPropagation()}
                    className="max-h-[76vh] w-full bg-black object-contain"
                  />
                ) : selectedProject.mediaUrl.includes("yd-banner-navy") ? (
                  <div className="flex aspect-[16/9] w-full max-w-3xl items-center justify-center bg-gradient-to-br from-[#0b0c10] to-[#12141c] p-10">
                    <AnimatedLogoMark
                      variant="lockup"
                      ariaLabel={selectedProject.title}
                      className="h-auto w-full max-w-[420px] text-white"
                    />
                  </div>
                ) : (
                  <img
                    src={selectedProject.mediaUrl}
                    alt={selectedProject.mediaAlt}
                    onError={(e) => e.stopPropagation()}
                    className="max-h-[78vh] w-auto max-w-full object-contain"
                  />
                )}
              </div>

              <div className="flex w-full flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/15 bg-[#0b0c10]/90 px-5 py-3.5 text-white backdrop-blur-md">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-[#ff7b3b]">
                      {getCategoryLabel(
                        selectedProject.categoryId,
                        selectedProject.categoryLabel,
                        siteContent.portfolioCategories.find(
                          (c) => c.id === selectedProject.categoryId
                        )?.labelAm
                      )}
                    </span>
                    <span aria-hidden="true" className="text-zinc-500">
                      ·
                    </span>
                    <span className="text-zinc-300">
                      {selectedProject.mediaType === "video"
                        ? t.portfolioPage.videoBadge
                        : t.portfolioPage.photoBadge}
                    </span>
                  </div>
                  <h2 className="font-display mt-0.5 truncate text-base font-semibold sm:text-lg">
                    {selectedProject.title}
                  </h2>
                </div>

                <Link
                  href={`/portfolio/${selectedProject.slug}`}
                  onClick={closeLightbox}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#ff4d00] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#ff621f] sm:text-sm"
                >
                  <span>{t.diary.detailLink}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
