"use client";

import { ShieldCheck, Clock, Phone } from "lucide-react";
import { useSiteContent } from "@/components/SiteContentProvider";
import { BookingForm } from "@/components/BookingForm";
import { PageHero } from "@/components/PageHero";
import { Reveal, SpotlightCard } from "@/components/MotionPrimitives";
import { BottomHorizonCta } from "@/components/BottomHorizonCta";
import { useLanguage } from "@/components/LanguageProvider";
import { useTheme } from "@/components/ThemeProvider";

export function BookingPageContent({
  initialService,
  initialPackage,
}: {
  initialService?: string;
  initialPackage?: string;
}) {
  const { lang, t } = useLanguage();
  const { theme } = useTheme();
  const siteContent = useSiteContent();

  return (
    <div>
      <PageHero
        key={lang}
        eyebrow={t.booking.eyebrow}
        title={t.booking.title}
        description=""
      />

      <section className="bg-white py-16 text-[#09090b] dark:bg-[#050507] dark:text-white sm:py-20">
        <div className="yd-container grid gap-10 lg:grid-cols-12">
          <Reveal className="lg:col-span-8">
            <BookingForm
              initialService={initialService}
              initialPackage={initialPackage}
            />
          </Reveal>

          <Reveal delayMs={120} className="space-y-6 lg:col-span-4">
            <SpotlightCard
              theme={theme}
              className="rounded-3xl border border-zinc-200 bg-[#fafafa] p-7 shadow-sm hover:-translate-y-0.5 hover:border-[#ff4d00]/40 hover:bg-white dark:border-white/10 dark:bg-[#0b0c10] dark:hover:bg-[#101218]"
            >
              <Clock className="h-5 w-5 text-[#ff4d00] dark:text-[#ff7b3b]" aria-hidden="true" />
              <h2 className="font-display mt-4 text-lg font-semibold text-[#09090b] dark:text-white">
                {t.booking.policyTitle}
              </h2>
              <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{t.booking.policyDesc}</p>
            </SpotlightCard>

            <SpotlightCard
              theme={theme}
              className="rounded-3xl border border-zinc-200 bg-[#fafafa] p-7 shadow-sm hover:-translate-y-0.5 hover:border-[#ff4d00]/40 hover:bg-white dark:border-white/10 dark:bg-[#0b0c10] dark:hover:bg-[#101218]"
            >
              <ShieldCheck className="h-5 w-5 text-[#ff4d00] dark:text-[#ff7b3b]" aria-hidden="true" />
              <h2 className="font-display mt-4 text-lg font-semibold text-[#09090b] dark:text-white">
                {t.booking.linesTitle}
              </h2>
              <div className="mt-4 space-y-2.5">
                {siteContent.contacts.phones.map((phone) => (
                  <a
                    key={phone.display}
                    href={phone.href}
                    className="flex items-center gap-2.5 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#09090b] transition-colors hover:border-[#ff4d00] dark:border-white/10 dark:bg-[#050507] dark:text-white"
                  >
                    <Phone className="h-4 w-4 text-[#ff4d00] dark:text-[#ff7b3b]" aria-hidden="true" />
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
