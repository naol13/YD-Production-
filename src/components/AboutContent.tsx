"use client";

import Link from "next/link";
import { ArrowRight, MapPin, ShieldCheck, Camera } from "lucide-react";
import { useSiteContent } from "@/components/SiteContentProvider";
import { AnimatedLogoMark } from "@/components/AnimatedLogoMark";
import { BrandMark } from "@/components/BrandMark";
import { PageHero } from "@/components/PageHero";
import { Reveal, SpotlightCard } from "@/components/MotionPrimitives";
import { BottomHorizonCta } from "@/components/BottomHorizonCta";
import { useLanguage } from "@/components/LanguageProvider";
import { useTheme } from "@/components/ThemeProvider";

export function AboutContent() {
  const { lang, t } = useLanguage();
  const { theme } = useTheme();
  const siteContent = useSiteContent();
  const aboutParagraphs =
    lang === "en" && siteContent.brand.aboutStory.length > 0
      ? siteContent.brand.aboutStory
      : [t.about.p1, t.about.p2];

  return (
    <div>
      <PageHero
        key={lang}
        eyebrow={t.about.eyebrow}
        title={lang === "en" ? siteContent.brand.aboutHeadline || t.about.title : t.about.title}
        description={t.brand.tagline}
      >
        <div className="inline-flex items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300">
          <MapPin className="h-4 w-4 text-[#ff4d00] dark:text-[#ff7b3b]" aria-hidden="true" />
          <span>
            {lang === "am"
              ? `${t.locationCard.landmark}፣ ${t.locationCard.city}`
              : siteContent.contacts.addressNote || t.brand.location}
          </span>
        </div>
      </PageHero>

      <section className="bg-white py-20 text-[#09090b] dark:bg-[#050507] dark:text-white sm:py-24">
        <div className="yd-container grid items-center gap-12 lg:grid-cols-12">
          <Reveal className="lg:col-span-7">
            <h2 className="font-display text-3xl font-semibold text-[#09090b] dark:text-white sm:text-4xl">
              {t.about.storyTitle}
            </h2>
            <div className="mt-5 space-y-3 text-base leading-relaxed text-zinc-600 dark:text-zinc-300">
              {aboutParagraphs.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              <SpotlightCard
                theme={theme}
                className="rounded-2xl border border-zinc-200/80 bg-[#fafafa] p-5 hover:-translate-y-0.5 hover:border-[#ff4d00]/40 hover:bg-white hover:shadow-md dark:border-white/10 dark:bg-[#0b0c10] dark:hover:bg-[#101218]"
              >
                <Camera className="h-5 w-5 text-[#ff4d00] dark:text-[#ff7b3b]" aria-hidden="true" />
                <h3 className="font-display mt-3 text-base font-semibold text-[#09090b] dark:text-white">
                  {t.about.card1Title}
                </h3>
                <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">{t.about.card1Desc}</p>
              </SpotlightCard>

              <SpotlightCard
                theme={theme}
                className="rounded-2xl border border-zinc-200/80 bg-[#fafafa] p-5 hover:-translate-y-0.5 hover:border-[#ff4d00]/40 hover:bg-white hover:shadow-md dark:border-white/10 dark:bg-[#0b0c10] dark:hover:bg-[#101218]"
              >
                <ShieldCheck className="h-5 w-5 text-[#ff4d00] dark:text-[#ff7b3b]" aria-hidden="true" />
                <h3 className="font-display mt-3 text-base font-semibold text-[#09090b] dark:text-white">
                  {t.about.card2Title}
                </h3>
                <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">{t.about.card2Desc}</p>
              </SpotlightCard>
            </div>

            <div className="mt-8">
              <Link
                href="/services"
                className="inline-flex items-center gap-2 rounded-lg bg-[#09090b] px-6 py-3 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-[#ff4d00] dark:bg-white dark:text-[#09090b] dark:hover:bg-[#ff4d00] dark:hover:text-white"
              >
                <span>{t.about.exploreBtn}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </Reveal>

          <Reveal delayMs={120} className="lg:col-span-5">
            <div className="relative overflow-hidden rounded-3xl border border-zinc-200 bg-[#050507] p-5 text-white shadow-xl dark:border-white/10">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-[#ff4d00]/30 blur-2xl"
              />
              <div className="relative flex aspect-[16/10] items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-[#0b0c10] p-6 sm:p-8">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(255,77,0,0.16),transparent_70%)]"
                />
                <AnimatedLogoMark
                  variant="lockup"
                  ariaLabel={`${t.brand.name} — click to snap shutter`}
                  className="relative z-10 h-auto w-full max-w-[320px] text-white"
                />
              </div>
              <div className="relative mt-6 flex items-center gap-4">
                <BrandMark size="lg" />
                <div>
                  <p className="font-display text-lg font-semibold text-white">
                    {t.brand.name}
                  </p>
                  <p className="text-sm text-zinc-300">{t.brand.tagline}</p>
                  <p className="mt-1 text-xs font-semibold text-[#ff7b3b]">
                    {t.brand.location}
                  </p>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <BottomHorizonCta title={t.about.ctaTitle} />
    </div>
  );
}
