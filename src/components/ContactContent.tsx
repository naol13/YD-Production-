"use client";

import Link from "next/link";
import { Phone, MapPin, AtSign, ArrowRight, Clock } from "lucide-react";
import { useSiteContent } from "@/components/SiteContentProvider";
import { PageHero } from "@/components/PageHero";
import { Reveal, SpotlightCard } from "@/components/MotionPrimitives";
import { BottomHorizonCta } from "@/components/BottomHorizonCta";
import { useLanguage } from "@/components/LanguageProvider";
import { useTheme } from "@/components/ThemeProvider";

export function ContactContent() {
  const { lang, t } = useLanguage();
  const { theme } = useTheme();
  const siteContent = useSiteContent();

  return (
    <div>
      <PageHero
        key={lang}
        eyebrow={t.contact.eyebrow}
        title={t.contact.title}
        description=""
      />

      <section className="bg-white py-20 text-[#09090b] dark:bg-[#050507] dark:text-white sm:py-24">
        <div className="yd-container grid gap-8 lg:grid-cols-12">
          <Reveal className="space-y-6 lg:col-span-7">
            <SpotlightCard
              theme={theme}
              className="rounded-3xl border border-zinc-200 bg-[#fafafa] p-8 shadow-sm hover:border-[#ff4d00]/40 hover:bg-white dark:border-white/10 dark:bg-[#0b0c10] dark:hover:bg-[#101218]"
            >
              <h2 className="font-display text-2xl font-semibold text-[#09090b] dark:text-white">
                {t.contact.phonesTitle}
              </h2>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {siteContent.contacts.phones.map((phone, idx) => (
                  <a
                    key={phone.display}
                    href={phone.href}
                    className="group/phone flex items-center gap-4 rounded-2xl border border-zinc-200 bg-white p-5 transition-all hover:-translate-y-0.5 hover:border-[#ff4d00] hover:shadow-md dark:border-white/10 dark:bg-[#050507]"
                  >
                    <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#050507] text-[#ff7b3b] dark:bg-white/10">
                      <Phone className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="font-display text-lg font-semibold text-[#09090b] group-hover/phone:text-[#ff4d00] dark:text-white dark:group-hover/phone:text-[#ff7b3b]">
                        {phone.display}
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        {idx === 0 ? t.footer.primaryLine : t.footer.secondaryLine}
                      </p>
                    </div>
                  </a>
                ))}
              </div>
            </SpotlightCard>

            <SpotlightCard
              theme={theme}
              className="rounded-3xl border border-zinc-200 bg-[#fafafa] p-8 shadow-sm hover:border-[#ff4d00]/40 hover:bg-white dark:border-white/10 dark:bg-[#0b0c10] dark:hover:bg-[#101218]"
            >
              <h2 className="font-display text-2xl font-semibold text-[#09090b] dark:text-white">
                {t.contact.socialTitle}
              </h2>

              <div className="mt-6 space-y-3">
                {siteContent.contacts.socialChannels.map((channel) => (
                  <div
                    key={channel.id}
                    className="flex flex-col justify-between gap-2 rounded-2xl border border-zinc-200 bg-white px-5 py-4 dark:border-white/10 dark:bg-[#050507] sm:flex-row sm:items-center"
                  >
                    <div className="flex items-center gap-3">
                      <AtSign className="h-5 w-5 text-[#ff4d00] dark:text-[#ff7b3b]" aria-hidden="true" />
                      <div>
                        <p className="text-sm font-semibold text-[#09090b] dark:text-white">
                          {channel.label}
                        </p>
                        <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                          {channel.handle}
                        </p>
                      </div>
                    </div>

                    {channel.url ? (
                      <a
                        href={channel.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#ff4d00] underline underline-offset-4 hover:text-[#e04400] dark:text-[#ff7b3b]"
                      >
                        <span>{t.contact.openChannel}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    ) : (
                      <span className="text-xs text-zinc-500 dark:text-zinc-400">
                        {t.contact.verifiedHandle}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </SpotlightCard>
          </Reveal>

          <Reveal delayMs={120} className="space-y-6 lg:col-span-5">
            <SpotlightCard
              theme={theme}
              className="rounded-3xl border border-zinc-200 bg-[#fafafa] p-8 shadow-sm hover:border-[#ff4d00]/40 hover:bg-white dark:border-white/10 dark:bg-[#0b0c10] dark:hover:bg-[#101218]"
            >
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#050507] text-[#ff7b3b] dark:bg-white/10">
                <MapPin className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="font-display mt-5 text-2xl font-semibold text-[#09090b] dark:text-white">
                {t.contact.locationTitle}
              </h2>
              <p className="mt-2 text-base font-semibold text-zinc-800 dark:text-zinc-200">
                {lang === "am"
                  ? `${t.locationCard.landmark}፣ ${t.locationCard.city}`
                  : siteContent.contacts.addressNote || t.brand.location}
              </p>
              {siteContent.contacts.mapEmbedUrl && (
                <div className="mt-5 overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-100 shadow-inner dark:border-white/10 dark:bg-black">
                  <iframe
                    src={siteContent.contacts.mapEmbedUrl}
                    title={t.contact.locationTitle}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    allowFullScreen
                    className="h-56 w-full border-0"
                  />
                </div>
              )}
              {siteContent.contacts.mapUrl && (
                <a
                  href={siteContent.contacts.mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#09090b] px-4 py-2 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-[#ff4d00] dark:bg-white dark:text-[#09090b] dark:hover:bg-[#ff4d00] dark:hover:text-white"
                >
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                  <span>{t.contact.openMap}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
              )}
            </SpotlightCard>

            <div className="relative overflow-hidden rounded-3xl border border-zinc-200 bg-[#09090b] p-8 text-white shadow-lg dark:border-white/10 dark:bg-[#0b0c10]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-10 -right-10 h-40 w-40 rounded-full bg-[#ff4d00]/30 blur-2xl"
              />
              <div className="relative">
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#ff7b3b]">
                  <Clock className="h-4 w-4" aria-hidden="true" />
                  <span>{t.contact.onlineTitle}</span>
                </div>
                <p className="mt-3 text-base text-zinc-300">{t.contact.onlineDesc}</p>
                <Link
                  href="/booking"
                  className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#ff4d00] px-6 py-3 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-[#ff621f]"
                >
                  <span>{t.cta.button}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <BottomHorizonCta />
    </div>
  );
}
