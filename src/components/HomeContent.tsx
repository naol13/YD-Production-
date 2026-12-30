"use client";

import Image from "next/image";
import Link from "next/link";
import {
  Camera,
  Film,
  Layers,
  Sparkles,
  ArrowRight,
  MapPin,
  HeartHandshake,
  Baby,
  GraduationCap,
  Users,
  Building2,
  UserCheck,
  ChevronDown,
} from "lucide-react";
import {
  AnimatedHeadline,
  ParallaxLayer,
  Reveal,
  ScaleIn,
  ScrollTextReveal,
  SpotlightCard,
} from "@/components/MotionPrimitives";
import { HeroApertureVisual } from "@/components/HeroApertureVisual";
import { VisualDiaryCarousel } from "@/components/VisualDiaryCarousel";
import { StudioLocationCard } from "@/components/StudioLocationCard";
import { HorizontalScrollGallery } from "@/components/HorizontalScrollGallery";
import { ShowcaseTabs } from "@/components/ShowcaseTabs";
import { FaqAccordion } from "@/components/FaqAccordion";
import { BottomHorizonCta } from "@/components/BottomHorizonCta";
import { useLanguage } from "@/components/LanguageProvider";
import { useTheme } from "@/components/ThemeProvider";

const serviceOrder = [
  { id: "photography", slug: "photography", icon: Camera },
  { id: "videography", slug: "videography", icon: Film },
  { id: "event-coverage", slug: "event-coverage", icon: Layers },
  { id: "post-production", slug: "post-production", icon: Sparkles },
] as const;

const occasionIcons = [
  HeartHandshake,
  Users,
  Baby,
  GraduationCap,
  Building2,
  UserCheck,
];

export function HomeContent() {
  const { lang, t } = useLanguage();
  const { theme } = useTheme();

  return (
    <div>
      {/* 1. FULL-SCREEN LANDING HERO with smooth sunset camera background */}
      <section className="hero-photo-section relative flex min-h-[calc(100svh-64px)] flex-col justify-between overflow-hidden bg-[#050507] text-white">
        {/* Smooth drifting full-bleed background image */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <Image
            src="/images/hero-camera-sunset.jpg"
            alt=""
            fill
            priority
            sizes="100vw"
            className="animate-hero-bg-drift object-cover object-center"
          />
          {/* Subtle atmospheric readability gradients keeping sunset & camera vivid */}
          <div className="absolute inset-0 bg-gradient-to-b from-[#050507]/75 via-[#050507]/42 to-[#050507]/90" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(5,5,7,0.22),rgba(5,5,7,0.68)_85%)]" />
        </div>

        {/* Centered Hero Content */}
        <div className="yd-container relative z-10 flex flex-1 flex-col items-center justify-center py-12 text-center sm:py-16">
          <div className="animate-fade-in-up inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/35 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#ffb085] backdrop-blur-md">
            <MapPin className="h-3.5 w-3.5 text-[#ff7b3b]" aria-hidden="true" />
            <span>
              {t.brand.name} &bull; {t.brand.location}
            </span>
          </div>

          <AnimatedHeadline
            key={lang}
            text={t.brand.tagline}
            as="h1"
            syncWithAperture
            className="font-display mx-auto mt-6 max-w-5xl text-4xl font-semibold leading-[1.05] text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.45)] sm:text-6xl lg:text-7xl"
          />

          {/* Short Hero Supporting Text (landing page only) */}
          <p
            style={{ animationDelay: "280ms" }}
            className="animate-fade-in-up mx-auto mt-5 max-w-2xl text-base font-medium leading-relaxed text-zinc-100 drop-shadow-[0_2px_12px_rgba(0,0,0,0.65)] sm:text-lg"
          >
            {t.hero.subtitle}
          </p>

          <Reveal delayMs={150} className="w-full">
            <HeroApertureVisual />
          </Reveal>
        </div>

        {/* Scroll-to-explore cue anchored at the bottom of the viewport */}
        <div className="relative z-10 flex justify-center pb-5">
          <a
            href="#visual-diary"
            className="group inline-flex flex-col items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-white/80 transition-colors hover:text-white"
          >
            <span>{t.hero.scrollHint}</span>
            <ChevronDown
              className="animate-scroll-cue h-4 w-4 text-[#ff7b3b]"
              aria-hidden="true"
            />
          </a>
        </div>
      </section>

      {/* 2. VISUAL DIARY GALLERY: Stacked 3D carousel (reveals on scroll) */}
      <section
        id="visual-diary"
        className="scroll-mt-16 bg-white py-20 text-[#09090b] dark:bg-[#050507] dark:text-white sm:py-24"
      >
        <VisualDiaryCarousel />
      </section>

      {/* 3. STICKY + PARALLAX STUDIO STORY */}
      <section className="relative border-t border-zinc-200 bg-white py-20 text-[#09090b] dark:border-white/10 dark:bg-[#050507] dark:text-white sm:py-24">
        <div className="yd-container grid items-start gap-12 lg:grid-cols-12">
          <div className="lg:sticky lg:top-28 lg:col-span-5">
            <Reveal>
              <span className="inline-flex items-center rounded-full border border-zinc-200 bg-zinc-50 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-[#ff4d00] dark:border-white/10 dark:bg-white/[0.04] dark:text-[#ff7b3b]">
                {t.workflow.eyebrow}
              </span>
              <ScrollTextReveal
                key={lang}
                text={t.workflow.title}
                as="h2"
                className="font-display mt-4 text-3xl font-semibold text-[#09090b] dark:text-white sm:text-5xl"
              />

              <div className="mt-8 space-y-4">
                {t.workflow.steps.map((item, idx) => (
                  <Reveal key={item.step} delayMs={idx * 90}>
                    <div className="flex gap-4 rounded-2xl border border-zinc-200 bg-[#fafafa] p-4 dark:border-white/10 dark:bg-[#0b0c10]">
                      <span className="font-display text-lg font-bold text-[#ff4d00] dark:text-[#ff7b3b]">
                        {item.step}
                      </span>
                      <div>
                        <h3 className="text-sm font-semibold text-[#09090b] dark:text-white">
                          {item.title}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                          {item.body}
                        </p>
                      </div>
                    </div>
                  </Reveal>
                ))}
              </div>
            </Reveal>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:col-span-7">
            <ParallaxLayer speed={0.12}>
              <ScaleIn>
                <Link
                  href="/portfolio/wedding-couple-garden-embrace"
                  className="group relative block aspect-[3/4] overflow-hidden rounded-3xl border border-zinc-200 bg-[#0b0c10] dark:border-white/15"
                >
                  <Image
                    src="/portfolio/weddings/Screenshot_20261218_160828_TikTok.jpg"
                    alt="Outdoor wedding portrait by YD Production"
                    fill
                    sizes="(max-width: 1024px) 100vw, 400px"
                    className="object-cover object-top transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent p-5">
                    <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#ff7b3b]">
                      {t.diary.tabs.weddings}
                    </span>
                  </div>
                </Link>
              </ScaleIn>
            </ParallaxLayer>

            <ParallaxLayer speed={-0.1} className="sm:mt-14">
              <ScaleIn delayMs={120}>
                <Link
                  href="/portfolio/shimglina-traditional-bride-portrait"
                  className="group relative block aspect-[3/4] overflow-hidden rounded-3xl border border-zinc-200 bg-[#0b0c10] dark:border-white/15"
                >
                  <Image
                    src="/portfolio/shimglna/Screenshot_20261218_161532_TikTok.jpg"
                    alt="Shimglina celebration portrait by YD Production"
                    fill
                    sizes="(max-width: 1024px) 100vw, 400px"
                    className="object-cover object-top transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent p-5">
                    <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#ff7b3b]">
                      {t.diary.tabs.shimglina}
                    </span>
                  </div>
                </Link>
              </ScaleIn>
            </ParallaxLayer>

            <ParallaxLayer speed={0.09}>
              <ScaleIn delayMs={80}>
                <Link
                  href="/portfolio/nikah-groom-throne-portrait"
                  className="group relative block aspect-[3/4] overflow-hidden rounded-3xl border border-zinc-200 bg-[#0b0c10] dark:border-white/15"
                >
                  <Image
                    src="/portfolio/nikah/06bb31b97ac0ee8b78c6cb5933f1b1d5.webp"
                    alt="Nikah ceremony groom portrait by YD Production"
                    fill
                    sizes="(max-width: 1024px) 100vw, 400px"
                    className="object-cover object-top transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent p-5">
                    <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#ff7b3b]">
                      {t.diary.tabs.nikah}
                    </span>
                  </div>
                </Link>
              </ScaleIn>
            </ParallaxLayer>

            <ParallaxLayer speed={-0.08} className="sm:mt-14">
              <ScaleIn delayMs={180}>
                <Link
                  href="/portfolio/studio-portrait-pedestal-minimal"
                  className="group relative block aspect-[3/4] overflow-hidden rounded-3xl border border-zinc-200 bg-[#0b0c10] dark:border-white/15"
                >
                  <Image
                    src="/portfolio/portrait/Screenshot_20261218_160902_TikTok.jpg"
                    alt="Studio portrait by YD Production"
                    fill
                    sizes="(max-width: 1024px) 100vw, 400px"
                    className="object-cover object-top transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent p-5">
                    <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#ff7b3b]">
                      {t.diary.tabs.portraits}
                    </span>
                  </div>
                </Link>
              </ScaleIn>
            </ParallaxLayer>
          </div>
        </div>
      </section>

      {/* 4. BENTO SPOTLIGHT GRID: Clean Services */}
      <section className="relative overflow-hidden border-t border-zinc-200 bg-[#f6f6f8] py-20 text-[#09090b] dark:border-white/10 dark:bg-[#050507] dark:text-white sm:py-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(ellipse_at_top,rgba(255,77,0,0.08),transparent_65%)] dark:bg-[radial-gradient(ellipse_at_top,rgba(255,77,0,0.16),transparent_65%)]"
        />

        <div className="yd-container relative">
          <Reveal className="mx-auto max-w-4xl text-center">
            <span className="inline-flex items-center rounded-full border border-zinc-200 bg-white px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-[#ff4d00] dark:border-white/10 dark:bg-white/[0.04] dark:text-[#ff7b3b]">
              {t.servicesSection.eyebrow}
            </span>
            <ScrollTextReveal
              key={lang}
              text={t.servicesSection.title}
              as="h2"
              className="font-display mt-4 text-3xl font-semibold text-[#09090b] dark:text-white sm:text-5xl"
            />
          </Reveal>

          <div className="mt-12 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
            {serviceOrder.map((svc, index) => {
              const Icon = svc.icon;
              const copy = t.servicesSection.items[svc.id];
              return (
                <Reveal key={svc.id} delayMs={index * 90}>
                  <SpotlightCard
                    theme={theme}
                    className="h-full rounded-3xl border border-zinc-200 bg-white p-6 hover:-translate-y-1 hover:border-[#ff4d00]/45 hover:shadow-md dark:border-white/10 dark:bg-[#0b0c10]"
                  >
                    <div className="flex h-full flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between gap-3">
                          <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-[#ff4d00]/25 bg-[#ff4d00]/10 text-[#ff4d00] dark:border-[#ff4d00]/30 dark:text-[#ff7b3b]">
                            <Icon className="h-5 w-5" aria-hidden="true" />
                          </span>
                          <span className="rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-[11px] font-medium text-zinc-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-400">
                            {copy.category}
                          </span>
                        </div>

                        <h3 className="font-display mt-5 text-xl font-semibold text-[#09090b] dark:text-white">
                          {copy.title}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                          {copy.short}
                        </p>

                        <ul className="mt-4 flex flex-wrap gap-1.5">
                          {copy.tags.map((tag) => (
                            <li
                              key={tag}
                              className="rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-[11px] text-zinc-700 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-300"
                            >
                              {tag}
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="mt-7 flex items-center justify-between border-t border-zinc-100 pt-4 dark:border-white/10">
                        <Link
                          href={`/services#${svc.slug}`}
                          className="text-xs font-semibold text-zinc-600 transition-colors hover:text-[#09090b] dark:text-zinc-300 dark:hover:text-white"
                        >
                          {t.servicesSection.details}
                        </Link>
                        <Link
                          href={`/booking?service=${svc.id}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#ff4d00] transition-colors hover:text-[#ff621f] dark:text-[#ff7b3b] dark:hover:text-[#ff9c6e]"
                        >
                          <span>{t.servicesSection.requestQuote}</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </SpotlightCard>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. AUTOMATIC HORIZONTAL SCROLL RAIL */}
      <section className="border-t border-zinc-200 bg-white py-16 text-[#09090b] dark:border-white/10 dark:bg-[#050507] dark:text-white sm:py-20">
        <HorizontalScrollGallery />
      </section>

      {/* 6. INTERACTIVE SHOWCASE + 6-CARD OCCASION GRID */}
      <section className="border-t border-zinc-200 bg-[#f6f6f8] py-20 text-[#09090b] dark:border-white/10 dark:bg-[#0b0c10]/60 dark:text-white sm:py-24">
        <div className="yd-container">
          <Reveal className="mx-auto max-w-4xl text-center">
            <span className="inline-flex items-center rounded-full border border-zinc-200 bg-white px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-[#ff4d00] dark:border-white/10 dark:bg-white/[0.04] dark:text-[#ff7b3b]">
              {t.showcase.eyebrow}
            </span>
            <ScrollTextReveal
              key={lang}
              text={t.showcase.title}
              as="h2"
              className="font-display mt-4 text-3xl font-semibold text-[#09090b] dark:text-white sm:text-5xl"
            />
          </Reveal>

          <Reveal delayMs={90} className="mt-10">
            <ShowcaseTabs />
          </Reveal>

          <div className="mt-20">
            <Reveal className="text-center">
              <h3 className="font-display text-2xl font-semibold text-[#09090b] dark:text-white sm:text-4xl">
                {t.occasions.title}
              </h3>
            </Reveal>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {t.occasions.items.map((card, index) => {
                const Icon = occasionIcons[index] || Camera;
                return (
                  <Reveal key={card.title} delayMs={index * 70}>
                    <SpotlightCard
                      theme={theme}
                      className="h-full rounded-2xl border border-zinc-200/80 bg-white p-6 hover:-translate-y-0.5 hover:border-[#ff4d00]/40 hover:shadow-md dark:border-white/10 dark:bg-[#0b0c10]"
                    >
                      <Icon className="h-5 w-5 text-[#ff4d00] dark:text-[#ff7b3b]" aria-hidden="true" />
                      <h4 className="font-display mt-4 text-lg font-semibold text-[#09090b] dark:text-white">
                        {card.title}
                      </h4>
                      <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">{card.desc}</p>
                    </SpotlightCard>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 7. FAQ ACCORDION */}
      <section className="border-t border-zinc-200 bg-white py-20 text-[#09090b] dark:border-white/10 dark:bg-[#050507] dark:text-white sm:py-24">
        <div className="yd-container">
          <div className="mx-auto max-w-4xl">
            <Reveal className="text-center">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#ff4d00] dark:text-[#ff7b3b]">
                {t.faq.eyebrow}
              </p>
              <ScrollTextReveal
                key={lang}
                text={t.faq.title}
                as="h2"
                className="font-display mt-3 text-3xl font-semibold text-[#09090b] dark:text-white sm:text-4xl"
              />
            </Reveal>

            <Reveal delayMs={90} className="mt-10">
              <FaqAccordion />
            </Reveal>
          </div>
        </div>
      </section>

      {/* 8. STUDIO LOCATION CARD */}
      <section className="border-t border-zinc-200 bg-[#f6f6f8] py-20 text-[#09090b] dark:border-white/10 dark:bg-[#050507] dark:text-white sm:py-24">
        <StudioLocationCard />
      </section>

      {/* 9. BOTTOM HORIZON WAVE CTA */}
      <BottomHorizonCta />
    </div>
  );
}
