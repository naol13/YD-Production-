"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, MapPin, ShieldCheck, Camera } from "lucide-react";
import { siteContent } from "@/content/siteContent";
import { BrandMark } from "@/components/BrandMark";
import { PageHero } from "@/components/PageHero";
import { Reveal, SpotlightCard } from "@/components/MotionPrimitives";
import { BottomHorizonCta } from "@/components/BottomHorizonCta";
import { useLanguage } from "@/components/LanguageProvider";

export function AboutContent() {
  const { lang, t } = useLanguage();

  return (
    <div>
      <PageHero
        key={lang}
        eyebrow={t.about.eyebrow}
        title={t.about.title}
        description={t.brand.tagline}
      >
        <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-4 py-1.5 text-sm text-zinc-200">
          <MapPin className="h-4 w-4 text-[#ff7b3b]" aria-hidden="true" />
          <span>{t.brand.location}</span>
        </div>
      </PageHero>

      <section className="bg-white py-20 text-[#09090b] sm:py-24">
        <div className="yd-container grid items-center gap-12 lg:grid-cols-12">
          <Reveal className="lg:col-span-7">
            <h2 className="font-display text-3xl font-semibold text-[#09090b] sm:text-4xl">
              {t.about.storyTitle}
            </h2>
            <div className="mt-5 space-y-3 text-base leading-relaxed text-zinc-600">
              <p>{t.about.p1}</p>
              <p>{t.about.p2}</p>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              <SpotlightCard
                theme="light"
                className="rounded-2xl border border-zinc-200/80 bg-[#fafafa] p-5 hover:-translate-y-0.5 hover:border-[#ff4d00]/40 hover:bg-white hover:shadow-md"
              >
                <Camera className="h-5 w-5 text-[#ff4d00]" aria-hidden="true" />
                <h3 className="font-display mt-3 text-base font-semibold text-[#09090b]">
                  {t.about.card1Title}
                </h3>
                <p className="mt-1.5 text-sm text-zinc-600">{t.about.card1Desc}</p>
              </SpotlightCard>

              <SpotlightCard
                theme="light"
                className="rounded-2xl border border-zinc-200/80 bg-[#fafafa] p-5 hover:-translate-y-0.5 hover:border-[#ff4d00]/40 hover:bg-white hover:shadow-md"
              >
                <ShieldCheck className="h-5 w-5 text-[#ff4d00]" aria-hidden="true" />
                <h3 className="font-display mt-3 text-base font-semibold text-[#09090b]">
                  {t.about.card2Title}
                </h3>
                <p className="mt-1.5 text-sm text-zinc-600">{t.about.card2Desc}</p>
              </SpotlightCard>
            </div>

            <div className="mt-8">
              <Link
                href="/services"
                className="inline-flex items-center gap-2 rounded-full bg-[#09090b] px-6 py-3 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-zinc-800"
              >
                <span>{t.about.exploreBtn}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </Reveal>

          <Reveal delayMs={120} className="lg:col-span-5">
            <div className="relative overflow-hidden rounded-3xl border border-zinc-200 bg-[#050507] p-5 text-white shadow-xl">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-[#ff4d00]/30 blur-2xl"
              />
              <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-[#0b0c10]">
                <Image
                  src={siteContent.brand.bannerNavySrc}
                  alt="YD Production dark navy studio banner"
                  fill
                  sizes="(max-width: 1024px) 100vw, 40vw"
                  className="object-cover"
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
