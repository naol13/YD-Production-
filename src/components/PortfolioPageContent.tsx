"use client";

import { PortfolioExplorer } from "@/components/PortfolioExplorer";
import { VisualDiaryCarousel } from "@/components/VisualDiaryCarousel";
import { PageHero } from "@/components/PageHero";
import { BottomHorizonCta } from "@/components/BottomHorizonCta";
import { useLanguage } from "@/components/LanguageProvider";

export function PortfolioPageContent({ category }: { category?: string }) {
  const { lang, t } = useLanguage();

  return (
    <div>
      <PageHero
        key={lang}
        eyebrow={t.portfolioPage.eyebrow}
        title={t.portfolioPage.title}
        description=""
      />

      <section className="bg-white py-16 text-[#09090b] dark:bg-[#050507] dark:text-white sm:py-20">
        <VisualDiaryCarousel />

        <div className="yd-container mt-20 border-t border-zinc-200 pt-16 dark:border-white/10">
          <PortfolioExplorer initialCategory={category} />
        </div>
      </section>

      <BottomHorizonCta />
    </div>
  );
}
