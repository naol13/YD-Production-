"use client";

import Link from "next/link";
import { MapPin, Phone, AtSign } from "lucide-react";
import { useSiteContent } from "./SiteContentProvider";
import { BrandMark } from "./BrandMark";
import { useLanguage } from "./LanguageProvider";
import { useTheme } from "./ThemeProvider";

export function Footer() {
  const { lang, t } = useLanguage();
  const { theme } = useTheme();
  const siteContent = useSiteContent();
  const currentYear = new Date().getFullYear();
  const locationText =
    lang === "am"
      ? `${t.locationCard.landmark}፣ ${t.locationCard.city}`
      : siteContent.contacts.addressNote || t.brand.location;

  const navItems = [
    { label: t.nav.home, href: "/" },
    { label: t.nav.about, href: "/about" },
    { label: t.nav.services, href: "/services" },
    { label: t.nav.pricing, href: "/pricing" },
    { label: t.nav.portfolio, href: "/portfolio" },
    { label: t.nav.booking, href: "/booking" },
    { label: t.nav.contact, href: "/contact" },
  ];

  return (
    <footer className="border-t border-zinc-200 bg-white text-zinc-600 dark:border-white/10 dark:bg-[#050507] dark:text-zinc-400">
      <div className="yd-container py-12">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <div className="flex items-center gap-3.5">
              <BrandMark size="md" tone={theme} />
              <div>
                <p className="font-display text-lg font-semibold text-[#09090b] dark:text-white">
                  {t.brand.name}
                </p>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#ff4d00] dark:text-[#ff7b3b]">
                  {t.brand.subtitle}
                </p>
              </div>
            </div>
            <p className="mt-4 text-sm text-zinc-600 dark:text-zinc-400">{t.brand.tagline}</p>
            {siteContent.contacts.mapUrl ? (
              <a
                href={siteContent.contacts.mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs text-zinc-700 transition-colors hover:border-[#ff4d00]/50 hover:text-[#09090b] dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:text-white"
              >
                <MapPin className="h-3.5 w-3.5 text-[#ff4d00] dark:text-[#ff7b3b]" aria-hidden="true" />
                <span>{locationText}</span>
              </a>
            ) : (
              <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs text-zinc-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300">
                <MapPin className="h-3.5 w-3.5 text-[#ff4d00] dark:text-[#ff7b3b]" aria-hidden="true" />
                <span>{locationText}</span>
              </div>
            )}
          </div>

          <div className="md:col-span-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-500">
              {t.footer.navigation}
            </h2>
            <ul className="mt-4 space-y-2 text-sm">
              {navItems.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-zinc-700 transition-colors hover:text-[#ff4d00] dark:text-zinc-300 dark:hover:text-[#ff7b3b]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-4">
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-500">
              {t.footer.contact}
            </h2>
            <ul className="mt-4 space-y-3 text-sm">
              {siteContent.contacts.phones.map((phone, idx) => (
                <li key={phone.display}>
                  <a
                    href={phone.href}
                    className="inline-flex items-center gap-2.5 text-zinc-800 transition-colors hover:text-[#ff4d00] dark:text-zinc-200 dark:hover:text-[#ff7b3b]"
                  >
                    <Phone className="h-4 w-4 text-[#ff4d00] dark:text-[#ff7b3b]" aria-hidden="true" />
                    <span className="font-medium">{phone.display}</span>
                    <span className="text-xs text-zinc-500">
                      ({idx === 0 ? t.footer.primaryLine : phone.label || t.footer.secondaryLine})
                    </span>
                  </a>
                </li>
              ))}
              {siteContent.contacts.socialChannels.slice(0, 2).map((channel) => (
                <li key={channel.id} className="flex items-center gap-2.5 text-zinc-600 dark:text-zinc-400">
                  <AtSign className="h-4 w-4 text-[#ff4d00] dark:text-[#ff7b3b]" aria-hidden="true" />
                  {channel.url ? (
                    <a
                      href={channel.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-zinc-800 underline decoration-zinc-300 underline-offset-4 hover:text-[#ff4d00] dark:text-zinc-200 dark:decoration-white/25 dark:hover:text-[#ff7b3b]"
                    >
                      {channel.handle}
                    </a>
                  ) : (
                    <span className="font-medium text-[#09090b] dark:text-white">{channel.handle}</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-zinc-200 pt-5 text-xs text-zinc-500 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between">
          <p>
            &copy; {currentYear} {t.brand.name}. {t.footer.rights}
          </p>
          <p>{t.footer.note}</p>
        </div>
      </div>
    </footer>
  );
}
