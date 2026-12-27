"use client";

import { ShieldCheck, Clock, Phone } from "lucide-react";
import { siteContent } from "@/content/siteContent";
import { BookingForm } from "@/components/BookingForm";
import { PageHero } from "@/components/PageHero";
import { Reveal, SpotlightCard } from "@/components/MotionPrimitives";
import { BottomHorizonCta } from "@/components/BottomHorizonCta";
import { useLanguage } from "@/components/LanguageProvider";

export function BookingPageContent({ initialService }: { initialService?: string }) {
  const { lang, t } = useLanguage();

  return (
    <div>
      <PageHero
        key={lang}
        eyebrow={t.booking.eyebrow}
        title={t.booking.title}
        description=""
      />

      <section className="bg-white py-16 text-[#09090b] sm:py-20">
        <div className="yd-container grid gap-10 lg:grid-cols-12">
          <Reveal className="lg:col-span-8">
            <BookingForm initialService={initialService} />
          </Reveal>

          <Reveal delayMs={120} className="space-y-6 lg:col-span-4">
            <SpotlightCard
              theme="light"
              className="rounded-3xl border border-zinc-200 bg-[#fafafa] p-7 shadow-sm hover:-translate-y-0.5 hover:border-[#ff4d00]/40 hover:bg-white"
            >
              <Clock className="h-5 w-5 text-[#ff4d00]" aria-hidden="true" />
              <h2 className="font-display mt-4 text-lg font-semibold text-[#09090b]">
                {t.booking.policyTitle}
              </h2>
              <p className="mt-2 text-sm text-zinc-600">{t.booking.policyDesc}</p>
            </SpotlightCard>

            <SpotlightCard
              theme="light"
              className="rounded-3xl border border-zinc-200 bg-[#fafafa] p-7 shadow-sm hover:-translate-y-0.5 hover:border-[#ff4d00]/40 hover:bg-white"
            >
              <ShieldCheck className="h-5 w-5 text-[#ff4d00]" aria-hidden="true" />
              <h2 className="font-display mt-4 text-lg font-semibold text-[#09090b]">
                {t.booking.linesTitle}
              </h2>
              <div className="mt-4 space-y-2.5">
                {siteContent.contacts.phones.map((phone) => (
                  <a
                    key={phone.display}
                    href={phone.href}
                    className="flex items-center gap-2.5 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#09090b] transition-colors hover:border-[#ff4d00]"
                  >
                    <Phone className="h-4 w-4 text-[#ff4d00]" aria-hidden="true" />
                    <span>{phone.display}</span>
                  </a>
                ))}
              </div>
            </SpotlightCard>
          </Reveal>
        </div>
      </section>

      <BottomHorizonCta />
    </div>
  );
}
