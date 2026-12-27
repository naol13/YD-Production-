"use client";

import Link from "next/link";
import { Phone, MapPin, AtSign, ArrowRight, Clock } from "lucide-react";
import { siteContent } from "@/content/siteContent";
import { PageHero } from "@/components/PageHero";
import { Reveal, SpotlightCard } from "@/components/MotionPrimitives";
import { BottomHorizonCta } from "@/components/BottomHorizonCta";
import { useLanguage } from "@/components/LanguageProvider";

export function ContactContent() {
  const { lang, t } = useLanguage();

  return (
    <div>
      <PageHero
        key={lang}
        eyebrow={t.contact.eyebrow}
        title={t.contact.title}
        description=""
      />

      <section className="bg-white py-20 text-[#09090b] sm:py-24">
        <div className="yd-container grid gap-8 lg:grid-cols-12">
          <Reveal className="space-y-6 lg:col-span-7">
            <SpotlightCard
              theme="light"
              className="rounded-3xl border border-zinc-200 bg-[#fafafa] p-8 shadow-sm hover:border-[#ff4d00]/40 hover:bg-white"
            >
              <h2 className="font-display text-2xl font-semibold text-[#09090b]">
                {t.contact.phonesTitle}
              </h2>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {siteContent.contacts.phones.map((phone, idx) => (
                  <a
                    key={phone.display}
                    href={phone.href}
                    className="group/phone flex items-center gap-4 rounded-2xl border border-zinc-200 bg-white p-5 transition-all hover:-translate-y-0.5 hover:border-[#ff4d00] hover:shadow-md"
                  >
                    <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#050507] text-[#ff7b3b]">
                      <Phone className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="font-display text-lg font-semibold text-[#09090b] group-hover/phone:text-[#ff4d00]">
                        {phone.display}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {idx === 0 ? t.footer.primaryLine : t.footer.secondaryLine}
                      </p>
                    </div>
                  </a>
                ))}
              </div>
            </SpotlightCard>

            <SpotlightCard
              theme="light"
              className="rounded-3xl border border-zinc-200 bg-[#fafafa] p-8 shadow-sm hover:border-[#ff4d00]/40 hover:bg-white"
            >
              <h2 className="font-display text-2xl font-semibold text-[#09090b]">
                {t.contact.socialTitle}
              </h2>

              <div className="mt-6 space-y-3">
                {siteContent.contacts.socialChannels.map((channel) => (
                  <div
                    key={channel.id}
                    className="flex flex-col justify-between gap-2 rounded-2xl border border-zinc-200 bg-white px-5 py-4 sm:flex-row sm:items-center"
                  >
                    <div className="flex items-center gap-3">
                      <AtSign className="h-5 w-5 text-[#ff4d00]" aria-hidden="true" />
                      <div>
                        <p className="text-sm font-semibold text-[#09090b]">
                          {channel.label}
                        </p>
                        <p className="text-sm font-medium text-zinc-700">
                          {channel.handle}
                        </p>
                      </div>
                    </div>

                    {channel.url ? (
                      <a
                        href={channel.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#ff4d00] underline underline-offset-4 hover:text-[#e04400]"
                      >
                        <span>{t.contact.openChannel}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    ) : (
                      <span className="text-xs text-zinc-500">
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
              theme="light"
              className="rounded-3xl border border-zinc-200 bg-[#fafafa] p-8 shadow-sm hover:border-[#ff4d00]/40 hover:bg-white"
            >
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#050507] text-[#ff7b3b]">
                <MapPin className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="font-display mt-5 text-2xl font-semibold text-[#09090b]">
                {t.contact.locationTitle}
              </h2>
              <p className="mt-2 text-base font-semibold text-zinc-800">
                {t.brand.location}
              </p>
              {siteContent.contacts.mapUrl && (
                <a
                  href={siteContent.contacts.mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#ff4d00] underline underline-offset-4"
                >
                  <span>{t.contact.openMap}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
              )}
            </SpotlightCard>

            <div className="relative overflow-hidden rounded-3xl bg-[#050507] p-8 text-white shadow-lg">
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
                  className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#ff4d00] px-6 py-3 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-[#ff621f]"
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
