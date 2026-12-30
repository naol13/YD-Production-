"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Check, ChevronDown, Phone, MessageCircle, Send } from "lucide-react";
import { useSiteContent } from "@/components/SiteContentProvider";
import { useLanguage } from "@/components/LanguageProvider";
import { PageHero } from "@/components/PageHero";
import { formatEtbDisplay, type PublicPricingData } from "@/lib/pricing";

interface PricingPageContentProps {
  overridePricing?: PublicPricingData;
  isAdminPreview?: boolean;
}

export function PricingPageContent({
  overridePricing,
  isAdminPreview = false,
}: PricingPageContentProps) {
  const { lang, t } = useLanguage();
  const siteContent = useSiteContent();
  const pricing = overridePricing ?? siteContent.pricing;
  const pt = t.pricingPage;

  const categories = pricing.categories;
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(
    categories[0]?.id || ""
  );
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);

  const activeCategory = useMemo(
    () =>
      categories.find((c) => c.id === selectedCategoryId) || categories[0] || null,
    [categories, selectedCategoryId]
  );

  const visiblePackages = useMemo(() => {
    if (!activeCategory) return [];
    return pricing.packages
      .filter((p) => p.categoryId === activeCategory.id)
      .slice(0, 3);
  }, [pricing.packages, activeCategory]);

  const visibleAddons = useMemo(() => {
    if (!activeCategory) return pricing.addons;
    return pricing.addons.filter(
      (a) => !a.categoryId || a.categoryId === activeCategory.id
    );
  }, [pricing.addons, activeCategory]);

  const introTitle =
    lang === "am" && pricing.settings.introTitleAm
      ? pricing.settings.introTitleAm
      : pricing.settings.introTitle;
  const disclaimerText =
    lang === "am" && pricing.settings.disclaimerTextAm
      ? pricing.settings.disclaimerTextAm
      : pricing.settings.disclaimerText;

  const telegramChannel = siteContent.contacts.socialChannels.find(
    (c) => c.id === "telegram"
  );
  const whatsappChannel = siteContent.contacts.socialChannels.find(
    (c) => c.id === "whatsapp"
  );

  return (
    <div className="bg-[#fafafa] text-[#09090b] dark:bg-[#050507] dark:text-white">
      {isAdminPreview && (
        <div className="border-b border-[#ff4d00]/30 bg-[#ff4d00]/10 px-4 py-2.5 text-center text-xs font-semibold text-[#ff4d00] dark:text-[#ff8f5c]">
          {pt.previewBanner}
        </div>
      )}

      {/* Left-aligned Page Hero matching all other pages */}
      <PageHero
        key={lang}
        eyebrow={pt.eyebrow || (lang === "am" ? "ዋጋዎች" : "Pricing")}
        title={introTitle || pt.title}
        description=""
      >
        {pricing.settings.showEffectiveDate &&
          pricing.settings.effectiveDate && (
            <p className="text-xs text-zinc-400 dark:text-zinc-500">
              {pt.effectiveLabel}: {pricing.settings.effectiveDate}
            </p>
          )}
      </PageHero>

      {/* Main Airy Pricing Section */}
      <section className="relative overflow-hidden py-16 sm:py-20">
        {/* Subtle single ambient spotlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-24 h-[420px] w-[760px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(255,77,0,0.06),transparent_70%)] blur-3xl dark:bg-[radial-gradient(ellipse_at_center,rgba(255,77,0,0.14),transparent_70%)]"
        />

        <div className="yd-container relative z-10">
          {/* Clean Category Switcher */}
          {categories.length > 0 && (
            <div className="flex justify-start">
              <div
                role="tablist"
                aria-label="Service pricing categories"
                className="inline-flex max-w-full flex-wrap justify-start gap-1 rounded-full border border-zinc-200/90 bg-white p-1 dark:border-white/10 dark:bg-white/[0.04]"
              >
                {categories.map((cat) => {
                  const isActive = cat.id === activeCategory?.id;
                  const catLabel =
                    lang === "am" && cat.nameAm ? cat.nameAm : cat.name;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setSelectedCategoryId(cat.id)}
                      className={`whitespace-nowrap shrink-0 rounded-full px-5 py-2 text-xs font-semibold transition-colors ${
                        isActive
                          ? "bg-[#ff4d00] text-white"
                          : "text-zinc-600 hover:text-[#09090b] dark:text-zinc-400 dark:hover:text-white"
                      }`}
                    >
                      {catLabel}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Generously Spaced Package Cards */}
          {visiblePackages.length > 0 ? (
            <div
              className={`mt-12 grid items-stretch gap-8 sm:mt-14 ${
                visiblePackages.length === 1
                  ? "max-w-sm grid-cols-1"
                  : visiblePackages.length === 2
                  ? "max-w-3xl grid-cols-1 md:grid-cols-2"
                  : "grid-cols-1 lg:grid-cols-3"
              }`}
            >
              {visiblePackages.map((pkg) => {
                const isPopular = Boolean(pkg.isMostPopular);
                const isUnavailable = pkg.availability === "UNAVAILABLE";
                const pkgName =
                  lang === "am" && pkg.nameAm ? pkg.nameAm : pkg.name;
                const pkgDesc =
                  lang === "am" && pkg.shortDescriptionAm
                    ? pkg.shortDescriptionAm
                    : pkg.shortDescription;
                const pkgCond =
                  lang === "am" && pkg.exclusionsAm
                    ? pkg.exclusionsAm
                    : pkg.exclusions;

                const priceDisplay = formatEtbDisplay(
                  {
                    priceType: pkg.priceType,
                    amount: pkg.amount,
                    amountMax: pkg.amountMax,
                  },
                  lang
                );

                const optionalSpecs = [
                  pkg.coverageHours,
                  pkg.crewSize,
                  pkg.editedPhotos,
                  pkg.videoDuration,
                  pkg.deliveryTimeframe,
                ].filter((v) => v && v.trim().length > 0);

                const featureLines = [...pkg.features]
                  .sort((a, b) => a.sortOrder - b.sortOrder)
                  .map((f) => (lang === "am" && f.textAm ? f.textAm : f.text));

                const bulletItems = [...optionalSpecs, ...featureLines];

                const serviceQuery = activeCategory?.linkedServiceId
                  ? `service=${encodeURIComponent(activeCategory.linkedServiceId)}&`
                  : "";
                const activeCatLabel =
                  lang === "am" && activeCategory?.nameAm
                    ? activeCategory.nameAm
                    : activeCategory?.name || "";
                const bookingHref = `/booking?${serviceQuery}package=${encodeURIComponent(
                  `${activeCatLabel} — ${pkgName}`.trim()
                )}`;

                const ctaText =
                  lang === "am"
                    ? pkg.ctaLabelAm ||
                      (pkg.ctaLabel && pkg.ctaLabel !== "Request a Quote"
                        ? pkg.ctaLabel
                        : pt.requestQuoteBtn)
                    : pkg.ctaLabel || pt.requestQuoteBtn;

                return (
                  <article
                    key={pkg.id}
                    className={`flex flex-col justify-between rounded-3xl border p-8 transition-colors duration-200 sm:p-9 ${
                      isPopular
                        ? "border-[#ff4d00]/80 bg-white shadow-[0_24px_64px_-28px_rgba(255,77,0,0.28)] dark:border-[#ff4d00]/70 dark:bg-[#0c0d12] dark:shadow-[0_24px_64px_-28px_rgba(255,77,0,0.34)]"
                        : "border-zinc-200/80 bg-white dark:border-white/10 dark:bg-white/[0.025]"
                    } ${isUnavailable ? "opacity-60" : ""}`}
                  >
                    <div>
                      {/* Title & Optional Popular Tag */}
                      <div className="flex items-baseline justify-between gap-3">
                        <h2 className="font-display text-lg font-semibold text-[#09090b] dark:text-white">
                          {pkgName}
                        </h2>
                        {isPopular && (
                          <span className="shrink-0 text-xs font-semibold text-[#ff4d00] dark:text-[#ff7b3b]">
                            {pt.mostPopular}
                          </span>
                        )}
                      </div>

                      {pkgDesc && (
                        <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400">
                          {pkgDesc}
                        </p>
                      )}

                      {/* ETB Price / Quote */}
                      <div className="mt-8">
                        <p className="font-display text-3xl font-semibold tracking-tight text-[#09090b] tabular-nums dark:text-white">
                          {priceDisplay.primary}
                        </p>
                        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                          {priceDisplay.typeBadge}
                        </p>
                      </div>

                      {/* Hairline Separator */}
                      <div className="my-7 border-t border-zinc-100 dark:border-white/8" />

                      {/* Concise Inclusions */}
                      {bulletItems.length > 0 && (
                        <ul className="space-y-3.5">
                          {bulletItems.map((line, index) => (
                            <li
                              key={`${pkg.id}-line-${index}`}
                              className="flex items-start gap-2.5 text-sm text-zinc-700 dark:text-zinc-300"
                            >
                              <Check
                                className="mt-0.5 h-4 w-4 shrink-0 text-[#ff4d00] dark:text-[#ff7b3b]"
                                aria-hidden="true"
                              />
                              <span>{line}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {/* Concise Exclusion + Single Primary CTA */}
                    <div className="mt-8">
                      {pkgCond && (
                        <p className="mb-4 text-xs text-zinc-400 dark:text-zinc-500">
                          {pkgCond}
                        </p>
                      )}

                      {isUnavailable ? (
                        <span className="inline-flex w-full items-center justify-center rounded-full border border-zinc-200 py-3 text-xs font-semibold text-zinc-500 dark:border-white/10 dark:text-zinc-400">
                          {pt.availability.unavailable}
                        </span>
                      ) : (
                        <Link
                          href={bookingHref}
                          className={`inline-flex w-full items-center justify-center rounded-full px-5 py-3 text-sm font-semibold transition-colors whitespace-nowrap ${
                            isPopular
                              ? "bg-[#ff4d00] text-white hover:bg-[#ff621f]"
                              : "bg-[#09090b] text-white hover:bg-zinc-800 dark:bg-white dark:text-[#09090b] dark:hover:bg-zinc-200"
                          }`}
                        >
                          {ctaText}
                        </Link>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <p className="mx-auto mt-16 max-w-md text-center text-sm text-zinc-500 dark:text-zinc-400">
              {pt.emptyCategory}
            </p>
          )}

          {/* Clean Direct Contact Links */}
          <div className="mt-14 flex flex-wrap items-center justify-center gap-x-7 gap-y-3 text-xs text-zinc-500 dark:text-zinc-400">
            <Link
              href="/booking"
              className="font-semibold text-[#ff4d00] underline-offset-4 hover:underline dark:text-[#ff7b3b]"
            >
              {pt.requestQuoteBtn}
            </Link>
            {siteContent.contacts.phones[0] && (
              <a
                href={siteContent.contacts.phones[0].href}
                className="inline-flex items-center gap-1.5 hover:text-[#09090b] dark:hover:text-white"
              >
                <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="tabular-nums">
                  {siteContent.contacts.phones[0].display}
                </span>
              </a>
            )}
            {whatsappChannel?.url && (
              <a
                href={whatsappChannel.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 hover:text-[#09090b] dark:hover:text-white"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{lang === "am" ? "ዋትስአፕ" : "WhatsApp"}</span>
              </a>
            )}
            {telegramChannel?.url && (
              <a
                href={telegramChannel.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 hover:text-[#09090b] dark:hover:text-white"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{lang === "am" ? "ቴሌግራም" : "Telegram"}</span>
              </a>
            )}
          </div>
        </div>
      </section>

      {/* Optional Add-Ons (Rendered only when admin publishes extras) */}
      {visibleAddons.length > 0 && (
        <section className="border-t border-zinc-200/70 py-20 dark:border-white/8">
          <div className="yd-container max-w-3xl">
            <h2 className="font-display text-lg font-semibold text-[#09090b] dark:text-white sm:text-xl">
              {pt.addonsTitle}
            </h2>

            <div className="mt-6 divide-y divide-zinc-200/80 border-y border-zinc-200/80 dark:divide-white/8 dark:border-white/8">
              {visibleAddons.map((addon) => {
                const addonPrice = formatEtbDisplay(
                  {
                    priceType: addon.priceType,
                    amount: addon.amount,
                  },
                  lang
                );
                return (
                  <div
                    key={addon.id}
                    className="flex items-center justify-between gap-4 py-4"
                  >
                    <div>
                      <p className="text-sm font-medium text-[#09090b] dark:text-white">
                        {lang === "am" && addon.nameAm ? addon.nameAm : addon.name}
                      </p>
                      {addon.description && (
                        <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                          {lang === "am" && addon.descriptionAm
                            ? addon.descriptionAm
                            : addon.description}
                        </p>
                      )}
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-semibold text-[#ff4d00] tabular-nums dark:text-[#ff7b3b]">
                        {addonPrice.primary}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Quiet Collapsible FAQs + Single Short Footnote */}
      {(pricing.faqs.length > 0 ||
        (pricing.settings.disclaimerEnabled && disclaimerText) ||
        pricing.settings.quotationValidityNote ||
        pricing.settings.generalTerms) && (
        <section className="border-t border-zinc-200/70 py-20 dark:border-white/8">
          <div className="yd-container max-w-2xl space-y-12">
            {pricing.faqs.length > 0 && (
              <div>
                <h2 className="font-display text-lg font-semibold text-[#09090b] dark:text-white sm:text-xl">
                  {pt.faqTitle}
                </h2>
                <div className="mt-5 divide-y divide-zinc-200/80 border-y border-zinc-200/80 dark:divide-white/8 dark:border-white/8">
                  {pricing.faqs.map((faq) => {
                    const isOpen = openFaqId === faq.id;
                    const qText =
                      lang === "am" && faq.questionAm
                        ? faq.questionAm
                        : faq.question;
                    const aText =
                      lang === "am" && faq.answerAm ? faq.answerAm : faq.answer;

                    return (
                      <div key={faq.id} className="py-4">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenFaqId((prev) =>
                              prev === faq.id ? null : faq.id
                            )
                          }
                          aria-expanded={isOpen}
                          className="flex w-full items-center justify-between gap-4 text-left text-sm font-medium text-[#09090b] dark:text-white"
                        >
                          <span>{qText}</span>
                          <ChevronDown
                            className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-150 ${
                              isOpen ? "rotate-180 text-[#ff4d00]" : ""
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                        {isOpen && (
                          <p className="mt-2.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                            {aText}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {((pricing.settings.disclaimerEnabled && disclaimerText) ||
              pricing.settings.quotationValidityNote ||
              pricing.settings.generalTerms) && (
              <div className="space-y-1.5 text-center text-xs leading-relaxed text-zinc-400 dark:text-zinc-500">
                {pricing.settings.disclaimerEnabled && disclaimerText && (
                  <p>{disclaimerText}</p>
                )}
                {pricing.settings.quotationValidityNote && (
                  <p>{pricing.settings.quotationValidityNote}</p>
                )}
                {pricing.settings.generalTerms && (
                  <p>{pricing.settings.generalTerms}</p>
                )}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
