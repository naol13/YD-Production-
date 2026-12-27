"use client";

import Link from "next/link";
import { MapPin, Phone, AtSign } from "lucide-react";
import { siteContent } from "@/content/siteContent";
import { BrandMark } from "./BrandMark";
import { useLanguage } from "./LanguageProvider";
import { useTheme } from "./ThemeProvider";

export function Footer() {
  const { t } = useLanguage();
  const { theme } = useTheme();
  const currentYear = new Date().getFullYear();

  const navItems = [
    { label: t.nav.home, href: "/" },
    { label: t.nav.about, href: "/about" },
    { label: t.nav.services, href: "/services" },
    { label: t.nav.portfolio, href: "/portfolio" },
    { label: t.nav.booking, href: "/booking" },
    { label: t.nav.contact, href: "/contact" },
  ];

  return (
    <footer className="border-t border-white/10 bg-[#050507] text-zinc-400">
      <div className="yd-container py-12">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <div className="flex items-center gap-3.5">
              <BrandMark size="md" tone={theme} />
              <div>
                <p className="font-display text-lg font-semibold text-white">
                  {t.brand.name}
                </p>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#ff7b3b]">
                  {t.brand.subtitle}
                </p>
              </div>
            </div>
            <p className="mt-4 text-sm text-zinc-400">{t.brand.tagline}</p>
            <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-zinc-300">
              <MapPin className="h-3.5 w-3.5 text-[#ff7b3b]" aria-hidden="true" />
              <span>{t.brand.location}</span>
            </div>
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
                    className="text-zinc-300 transition-colors hover:text-[#ff7b3b]"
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
                    className="inline-flex items-center gap-2.5 text-zinc-200 transition-colors hover:text-[#ff7b3b]"
                  >
                    <Phone className="h-4 w-4 text-[#ff7b3b]" aria-hidden="true" />
                    <span className="font-medium">{phone.display}</span>
                    <span className="text-xs text-zinc-500">
                      ({idx === 0 ? t.footer.primaryLine : t.footer.secondaryLine})
                    </span>
                  </a>
                </li>
              ))}

              {siteContent.contacts.socialChannels.slice(0, 2).map((channel) => (
                <li key={channel.id} className="flex items-center gap-2.5 text-zinc-400">
                  <AtSign className="h-4 w-4 text-[#ff7b3b]" aria-hidden="true" />
                  {channel.url ? (
                    <a
                      href={channel.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-zinc-200 underline decoration-white/25 underline-offset-4 hover:text-[#ff7b3b]"
                    >
                      {channel.handle}
                    </a>
                  ) : (
                    <span className="font-medium text-white">{channel.handle}</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-white/10 pt-5 text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between">
          <p>
            &copy; {currentYear} {t.brand.name}. {t.footer.rights}
          </p>
          <p>{t.footer.note}</p>
        </div>
      </div>
    </footer>
  );
}
