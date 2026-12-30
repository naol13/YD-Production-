"use client";

import Link from "next/link";
import { Camera, Film, Layers, Sparkles, ArrowRight, Info } from "lucide-react";
import { PageHero } from "@/components/PageHero";
import { Reveal, SpotlightCard } from "@/components/MotionPrimitives";
import { BottomHorizonCta } from "@/components/BottomHorizonCta";
import { useLanguage } from "@/components/LanguageProvider";
import { useTheme } from "@/components/ThemeProvider";
import { useSiteContent } from "@/components/SiteContentProvider";

function getServiceIcon(category: string, id: string) {
  const key = `${id} ${category}`.toLowerCase();
  if (key.includes("video")) return Film;
  if (key.includes("event") || key.includes("combined")) return Layers;
  if (key.includes("post") || key.includes("edit")) return Sparkles;
  return Camera;
}

export function ServicesContent() {
  const { lang, t } = useLanguage();
  const { theme } = useTheme();
  const siteContent = useSiteContent();

  return (
    <div>
      <PageHero
        key={lang}
        eyebrow={t.servicesPage.eyebrow}
        title={t.servicesPage.title}
        description=""
      />

      <section className="bg-white py-20 text-[#09090b] dark:bg-[#050507] dark:text-white sm:py-24">
        <div className="yd-container">
          {siteContent.services.length > 0 ? (
            <div className="grid gap-8 md:grid-cols-2">
              {siteContent.services.map((svc, index) => {
                const Icon = getServiceIcon(svc.category, svc.id);
                const localized =
                  lang === "am"
                    ? t.servicesSection.items[
                        svc.id as keyof typeof t.servicesSection.items
                      ]
                    : undefined;

                const title = localized?.title || svc.title;
                const categoryLabel = localized?.category || svc.category;
                const details = localized?.details || svc.details || svc.shortDescription;
                const tags = localized?.tags || svc.idealFor;
                const pricing = localized?.pricing || svc.pricingNote;

                return (
                  <Reveal key={svc.id} delayMs={index * 80}>
                    <SpotlightCard
                      theme={theme}
                      className="h-full rounded-3xl border border-zinc-200/90 bg-[#fafafa] p-8 shadow-sm hover:-translate-y-1 hover:border-[#ff4d00]/45 hover:bg-white hover:shadow-lg dark:border-white/10 dark:bg-[#0b0c10] dark:hover:bg-[#101218]"
                    >
                      <article
                        id={svc.slug}
                        className="flex h-full flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-4">
                            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-[#ff4d00]/25 bg-[#050507] text-[#ff7b3b] dark:bg-white/10">
                              <Icon className="h-6 w-6" aria-hidden="true" />
                            </span>
                            <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                              {categoryLabel}
                            </span>
                          </div>
                          <h2 className="font-display mt-6 text-2xl font-semibold text-[#09090b] dark:text-white">
                            {title}
                          </h2>
                          <p className="mt-3 text-base text-zinc-700 dark:text-zinc-300">{details}</p>
                          {tags.length > 0 && (
                            <div className="mt-6">
                              <h3 className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                                {t.servicesPage.occasionsLabel}
                              </h3>
                              <p className="mt-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                                {tags.join(" · ")}
                              </p>
                            </div>
                          )}
                        </div>

                        <div className="mt-8 border-t border-zinc-200/80 pt-5 dark:border-white/10">
                          <p className="text-xs text-zinc-500 dark:text-zinc-400">{pricing}</p>
                          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                            <Link
                              href={`/booking?service=${encodeURIComponent(svc.id)}`}
                              className="inline-flex items-center gap-2 rounded-lg bg-[#ff4d00] px-5 py-2.5 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-[#ff621f]"
                            >
                              <span>{t.servicesPage.requestBtn}</span>
                              <ArrowRight className="h-4 w-4" aria-hidden="true" />
                            </Link>
                            <Link
                              href="/portfolio"
                              className="text-sm font-semibold text-[#09090b] underline decoration-zinc-300 underline-offset-4 hover:text-[#ff4d00] dark:text-zinc-200 dark:decoration-white/25 dark:hover:text-[#ff7b3b]"
                            >
                              {t.servicesPage.viewPortfolio}
                            </Link>
                          </div>
                        </div>
                      </article>
                    </SpotlightCard>
                  </Reveal>
                );
              })}
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-zinc-300 bg-[#fafafa] p-12 text-center dark:border-white/15 dark:bg-[#0b0c10]">
              <p className="text-base font-medium text-zinc-700 dark:text-zinc-300">
                Service details are currently being updated. Please contact us directly for availability.
              </p>
            </div>
          )}

          <Reveal delayMs={180}>
            <div className="mt-12 flex items-center gap-4 rounded-2xl border border-zinc-200 bg-[#f6f6f8] p-6 dark:border-white/10 dark:bg-[#0b0c10]">
              <Info className="h-5 w-5 shrink-0 text-[#ff4d00] dark:text-[#ff7b3b]" aria-hidden="true" />
              <div>
                <h2 className="font-display text-base font-semibold text-[#09090b] dark:text-white">
                  {t.servicesPage.pricingTitle}
                </h2>
                <p className="mt-0.5 text-sm text-zinc-600 dark:text-zinc-400">
                  {t.servicesPage.pricingDesc}
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <BottomHorizonCta />
    </div>
  );
}
