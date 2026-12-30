"use client";

import Link from "next/link";
import { ArrowRight, Phone } from "lucide-react";
import { useSiteContent } from "./SiteContentProvider";
import { Reveal, ScrollTextReveal } from "./MotionPrimitives";
import { useLanguage } from "./LanguageProvider";

interface BottomHorizonCtaProps {
  title?: string;
}

export function BottomHorizonCta({ title }: BottomHorizonCtaProps) {
  const { t } = useLanguage();
  const siteContent = useSiteContent();

  return (
    <section className="relative overflow-hidden border-t border-zinc-200 bg-[#f6f6f8] pb-20 pt-16 text-[#09090b] dark:border-white/10 dark:bg-[#050507] dark:text-white sm:pb-24 sm:pt-24">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -bottom-16 h-64 bg-[radial-gradient(ellipse_75%_65%_at_50%_100%,rgba(255,95,20,0.28),rgba(255,77,0,0.12)_45%,transparent_75%)] blur-xl dark:bg-[radial-gradient(ellipse_75%_65%_at_50%_100%,rgba(255,95,20,0.75),rgba(255,77,0,0.32)_45%,transparent_75%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#ff4d00]/12 via-orange-500/5 to-transparent dark:from-[#ff4d00]/25 dark:via-orange-500/10"
      />

      <div className="yd-container relative text-center">
        <ScrollTextReveal
          text={title || t.cta.title}
          as="h2"
          className="font-display mx-auto max-w-4xl text-3xl font-semibold text-[#09090b] dark:text-white sm:text-5xl"
        />
        <Reveal>
          <div className="mt-8 flex flex-wrap justify-center gap-3.5">
            <Link
              href="/booking"
              className="inline-flex items-center gap-2 rounded-full bg-[#ff4d00] px-7 py-3.5 text-sm font-semibold text-white shadow-[0_0_30px_rgba(255,77,0,0.35)] transition-all hover:-translate-y-0.5 hover:bg-[#ff621f]"
            >
              <span>{t.cta.button}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <a
              href={siteContent.contacts.phones[0].href}
              className="inline-flex items-center gap-2 rounded-full border border-zinc-300 bg-white/85 px-6 py-3.5 text-sm font-semibold text-[#09090b] backdrop-blur-md transition-all hover:-translate-y-0.5 hover:bg-white dark:border-white/25 dark:bg-black/55 dark:text-white dark:hover:bg-white/10"
            >
              <Phone className="h-4 w-4 text-[#ff4d00] dark:text-[#ff7b3b]" aria-hidden="true" />
              <span>
                {t.cta.callPrefix} {siteContent.contacts.phones[0].display}
              </span>
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
