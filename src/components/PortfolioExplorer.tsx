"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, FolderOpen, Phone } from "lucide-react";
import { siteContent } from "@/content/siteContent";
import { Reveal, ScaleIn, SpotlightCard } from "./MotionPrimitives";
import { SmartVideoThumb } from "./SmartVideoThumb";
import { useLanguage } from "./LanguageProvider";
import { categoryLabelAmharicMap } from "@/lib/i18n";

interface PortfolioExplorerProps {
  initialCategory?: string;
}

export function PortfolioExplorer({ initialCategory = "all" }: PortfolioExplorerProps) {
  const { lang, t } = useLanguage();
  const validIds = new Set<string>(siteContent.portfolioCategories.map((c) => c.id));
  const [activeCategory, setActiveCategory] = useState<string>(
    validIds.has(initialCategory) ? initialCategory : "all"
  );

  const filteredProjects =
    activeCategory === "all"
      ? siteContent.portfolioProjects
      : siteContent.portfolioProjects.filter(
          (project) => project.categoryId === activeCategory
        );

  const getCategoryLabel = (id: string, fallback: string) =>
    lang === "am" ? categoryLabelAmharicMap[id] || fallback : fallback;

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
                className={`rounded-full px-4 py-2 text-sm font-semibold transition-all duration-200 ${
                  isSelected
                    ? "-translate-y-0.5 bg-[#09090b] text-white shadow-md ring-1 ring-[#ff4d00]"
                    : "border border-zinc-200 bg-[#fafafa] text-zinc-700 hover:-translate-y-0.5 hover:border-[#ff4d00]/50 hover:text-[#09090b]"
                }`}
              >
                {getCategoryLabel(category.id, category.label)}
              </button>
            );
          })}
        </div>
      </Reveal>

      {/* Portfolio Grid: actual video frame + auto portrait/landscape sizing */}
      {filteredProjects.length > 0 ? (
        <div
          key={activeCategory}
          className="mt-8 grid items-start gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        >
          {filteredProjects.map((project, index) => {
            const isBrand = project.categoryId === "brand-identity";
            const isVideo = project.mediaType === "video";

            return (
              <ScaleIn key={project.slug} delayMs={Math.min(index * 45, 320)}>
                <SpotlightCard
                  theme="light"
                  className="flex flex-col overflow-hidden rounded-3xl border border-zinc-200 bg-[#fafafa] shadow-sm hover:-translate-y-1 hover:border-[#ff4d00]/45 hover:bg-white hover:shadow-lg"
                >
                  <article className="flex flex-col">
                    <Link
                      href={`/portfolio/${project.slug}`}
                      className={`relative block w-full overflow-hidden bg-[#0b0c10] ${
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
                        />
                      ) : (
                        <Image
                          src={project.mediaUrl}
                          alt={project.mediaAlt}
                          fill
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                          className="object-cover object-top transition-transform duration-500 group-hover:scale-[1.04]"
                        />
                      )}
                    </Link>

                    <div className="flex flex-col justify-between p-5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#ff4d00]">
                          {getCategoryLabel(project.categoryId, project.categoryLabel)}
                        </span>
                        <span className="rounded-full border border-zinc-200 bg-white px-2.5 py-0.5 text-[10px] font-semibold text-zinc-600">
                          {isVideo
                            ? t.portfolioPage.videoBadge
                            : t.portfolioPage.photoBadge}
                        </span>
                      </div>

                      <h2 className="font-display mt-2 line-clamp-1 text-base font-semibold text-[#09090b]">
                        <Link
                          href={`/portfolio/${project.slug}`}
                          className="hover:text-[#ff4d00]"
                        >
                          {project.title}
                        </Link>
                      </h2>

                      <div className="mt-4 flex items-center justify-between border-t border-zinc-200/80 pt-3">
                        <span className="text-[11px] font-medium text-zinc-500">
                          {t.brand.location}
                        </span>
                        <Link
                          href={`/portfolio/${project.slug}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#09090b] hover:text-[#ff4d00]"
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
              </ScaleIn>
            );
          })}
        </div>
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
    </div>
  );
}
