"use client";

import Link from "next/link";
import { MapPin, Camera, Phone, Navigation, ArrowUpRight } from "lucide-react";
import { useSiteContent } from "@/components/SiteContentProvider";
import { useLanguage } from "@/components/LanguageProvider";
import { useTheme } from "@/components/ThemeProvider";
import { BrandMark } from "@/components/BrandMark";
import { Reveal } from "@/components/MotionPrimitives";

export function StudioLocationCard() {
  const { lang, t } = useLanguage();
  const { theme } = useTheme();
  const siteContent = useSiteContent();

  const phones = siteContent.contacts.phones;
  const primaryPhone = phones[0];
  const secondaryPhone = phones[1];
  const mapEmbedUrl = siteContent.contacts.mapEmbedUrl;
  const mapUrl = siteContent.contacts.mapUrl;

  // Prefer the confirmed landmark copy in Amharic, or live CMS addressNote when customized in English
  const landmarkText =
    lang === "am"
      ? t.locationCard.landmark
      : siteContent.contacts.addressNote &&
        !siteContent.contacts.addressNote.toLowerCase().includes("pending")
      ? siteContent.contacts.addressNote
      : t.locationCard.landmark;

  return (
    <div className="yd-container">
      <Reveal className="mx-auto max-w-5xl">
        <div className="mb-8 text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#ff4d00] dark:text-[#ff7b3b]">
            {t.locationCard.eyebrow}
          </p>
          <h2 className="font-display mt-2.5 text-3xl font-semibold text-[#09090b] dark:text-white sm:text-4xl">
            {t.locationCard.sectionTitle}
          </h2>
        </div>

        {/* Horizontal profile-style location card inspired by reference */}
        <article className="relative overflow-hidden rounded-[28px] border border-zinc-200/90 bg-white shadow-[0_18px_50px_-24px_rgba(9,9,11,0.18)] dark:border-white/10 dark:bg-[#0e0f13] dark:shadow-[0_24px_60px_-24px_rgba(0,0,0,0.65)]">
          <div className="grid grid-cols-1 md:grid-cols-12 md:min-h-[340px]">
            {/* Left content column */}
            <div className="relative z-10 flex flex-col justify-between bg-white p-7 dark:bg-[#0e0f13] sm:p-9 md:col-span-6 md:bg-transparent md:pr-4 dark:md:bg-transparent">
              <div>
                <BrandMark
                  size="lg"
                  tone={theme === "dark" ? "dark" : "light"}
                  className="ring-4 ring-zinc-100 dark:ring-white/5"
                />

                <h3 className="font-display mt-5 text-2xl font-semibold tracking-tight text-[#09090b] dark:text-white sm:text-[26px]">
                  {t.brand.name}
                </h3>

                <p className="mt-1.5 text-sm font-medium text-zinc-700 dark:text-zinc-200">
                  {landmarkText}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                  <span className="inline-flex items-center gap-1.5">
                    <Camera className="h-3.5 w-3.5 text-[#ff4d00] dark:text-[#ff7b3b]" aria-hidden="true" />
                    <span>{t.locationCard.role}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-[#ff4d00] dark:text-[#ff7b3b]" aria-hidden="true" />
                    <span>{t.locationCard.city}</span>
                  </span>
                </div>

                {/* Inline compact stats row separated by clean hairlines */}
                <div className="mt-6 flex flex-wrap items-stretch gap-y-3 border-t border-zinc-100 pt-5 dark:border-white/10">
                  {primaryPhone && (
                    <a
                      href={primaryPhone.href}
                      className="group pr-5 transition-colors hover:text-[#ff4d00] dark:hover:text-[#ff7b3b]"
                    >
                      <span className="block font-display text-sm font-bold tabular-nums text-[#09090b] group-hover:text-[#ff4d00] dark:text-white dark:group-hover:text-[#ff7b3b]">
                        {primaryPhone.display}
                      </span>
                      <span className="mt-0.5 block text-[11px] text-zinc-500 dark:text-zinc-400">
                        {t.locationCard.primaryLabel}
                      </span>
                    </a>
                  )}

                  {secondaryPhone && (
                    <a
                      href={secondaryPhone.href}
                      className="group border-l border-zinc-200 px-5 transition-colors hover:text-[#ff4d00] dark:border-white/12 dark:hover:text-[#ff7b3b]"
                    >
                      <span className="block font-display text-sm font-bold tabular-nums text-[#09090b] group-hover:text-[#ff4d00] dark:text-white dark:group-hover:text-[#ff7b3b]">
                        {secondaryPhone.display}
                      </span>
                      <span className="mt-0.5 block text-[11px] text-zinc-500 dark:text-zinc-400">
                        {t.locationCard.secondaryLabel}
                      </span>
                    </a>
                  )}

                  <div className="border-l border-zinc-200 pl-5 dark:border-white/12">
                    <span className="block font-display text-sm font-bold text-[#09090b] dark:text-white">
                      {t.locationCard.cityShort}
                    </span>
                    <span className="mt-0.5 block text-[11px] text-zinc-500 dark:text-zinc-400">
                      {t.locationCard.cityLabel}
                    </span>
                  </div>
                </div>
              </div>

              {/* Bottom left utility row */}
              <div className="mt-7 flex flex-wrap items-center gap-4">
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-2 text-xs font-semibold text-[#09090b] underline decoration-zinc-300 underline-offset-4 transition-colors hover:text-[#ff4d00] hover:decoration-[#ff4d00] dark:text-zinc-100 dark:decoration-white/25 dark:hover:text-[#ff7b3b]"
                >
                  <Phone className="h-3.5 w-3.5 text-[#ff4d00] dark:text-[#ff7b3b]" aria-hidden="true" />
                  <span>{t.locationCard.getInTouch}</span>
                </Link>
              </div>
            </div>

            {/* Right interactive Google Maps view with soft left feather */}
            <div className="relative min-h-[280px] overflow-hidden bg-zinc-100 dark:bg-[#14161c] md:col-span-6 md:min-h-full">
              {mapEmbedUrl ? (
                <iframe
                  src={mapEmbedUrl}
                  title={`${t.brand.name} — ${landmarkText}`}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                  className="h-full min-h-[280px] w-full border-0 dark:brightness-95 dark:contrast-105 md:absolute md:inset-0 md:min-h-full"
                />
              ) : (
                <div className="flex h-full min-h-[280px] w-full flex-col items-center justify-center p-6 text-center text-zinc-500 dark:text-zinc-400">
                  <MapPin className="h-8 w-8 text-[#ff4d00] dark:text-[#ff7b3b]" aria-hidden="true" />
                  <p className="mt-2 text-xs font-medium">{landmarkText}</p>
                </div>
              )}

              {/* Smooth edge fade echoing the reference card while keeping map interactive */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 hidden w-28 bg-gradient-to-r from-white via-white/70 to-transparent dark:from-[#0e0f13] dark:via-[#0e0f13]/70 md:block"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-white/70 to-transparent dark:from-[#0e0f13]/70 md:hidden"
              />

              {/* Top-right floating directions icon button */}
              {mapUrl && (
                <a
                  href={mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={t.locationCard.directions}
                  title={t.locationCard.directions}
                  className="absolute right-4 top-4 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full border border-zinc-200/80 bg-white/95 text-[#09090b] shadow-md backdrop-blur-sm transition-transform hover:-translate-y-0.5 hover:text-[#ff4d00] dark:border-white/15 dark:bg-[#111216]/90 dark:text-white dark:hover:text-[#ff7b3b]"
                >
                  <Navigation className="h-4 w-4" aria-hidden="true" />
                </a>
              )}

              {/* Bottom-right floating action pill echoing "Get in touch" button in reference */}
              {mapUrl ? (
                <a
                  href={mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="absolute bottom-4 right-4 z-10 inline-flex items-center gap-1.5 rounded-full border border-zinc-200/80 bg-white/95 px-5 py-2.5 text-xs font-semibold text-[#09090b] shadow-lg backdrop-blur-sm transition-all hover:-translate-y-0.5 hover:bg-[#ff4d00] hover:border-[#ff4d00] hover:text-white dark:border-white/15 dark:bg-[#111216]/95 dark:text-white dark:hover:bg-[#ff4d00] dark:hover:border-[#ff4d00]"
                >
                  <span>{t.locationCard.openMap}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              ) : (
                <Link
                  href="/contact"
                  className="absolute bottom-4 right-4 z-10 inline-flex items-center gap-1.5 rounded-full border border-zinc-200/80 bg-white/95 px-5 py-2.5 text-xs font-semibold text-[#09090b] shadow-lg backdrop-blur-sm transition-all hover:-translate-y-0.5 hover:bg-[#ff4d00] hover:border-[#ff4d00] hover:text-white dark:border-white/15 dark:bg-[#111216]/95 dark:text-white"
                >
                  <span>{t.locationCard.getInTouch}</span>
                </Link>
              )}
            </div>
          </div>
        </article>
      </Reveal>
    </div>
  );
}
