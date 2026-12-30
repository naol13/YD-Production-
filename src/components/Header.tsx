"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, Globe, Sun, Moon } from "lucide-react";
import { BrandMark } from "./BrandMark";
import { useLanguage } from "./LanguageProvider";
import { useTheme } from "./ThemeProvider";
import { RubberSegmentNav } from "./RubberSegment";

export function Header() {
  const pathname = usePathname();
  const { lang, setLang, t } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { label: t.nav.home, href: "/" },
    { label: t.nav.about, href: "/about" },
    { label: t.nav.services, href: "/services" },
    { label: t.nav.pricing, href: "/pricing" },
    { label: t.nav.portfolio, href: "/portfolio" },
    { label: t.nav.booking, href: "/booking" },
    { label: t.nav.contact, href: "/contact" },
  ];

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  return (
    <header className="sticky top-0 z-50 border-b border-zinc-200/80 bg-white/88 backdrop-blur-xl dark:border-white/10 dark:bg-[#050507]/85">
      <div className="yd-container flex items-center justify-between gap-4 py-3">
        <Link
          href="/"
          className="group flex shrink-0 items-center gap-3 text-[#09090b] transition-opacity hover:opacity-90 dark:text-white"
        >
          <BrandMark size="sm" tone={theme} />
          <span className="flex flex-col leading-tight">
            <span className="font-display whitespace-nowrap text-base font-semibold tracking-tight text-[#09090b] dark:text-white">
              {t.brand.name}
            </span>
            <span className="whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-500 dark:text-zinc-400">
              {t.brand.subtitle}
            </span>
          </span>
        </Link>

        <RubberSegmentNav
          ariaLabel="Primary navigation"
          items={navItems.map((item) => ({
            label: item.label,
            href: item.href,
            active:
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href),
          }))}
        />

        <div className="flex items-center gap-2">
          {/* Dark / Light Theme Switcher */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            title={theme === "dark" ? "Light mode" : "Dark mode"}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-zinc-300 bg-zinc-100/80 text-zinc-700 transition-colors hover:border-[#ff4d00]/60 hover:text-[#ff4d00] dark:border-white/15 dark:bg-white/[0.04] dark:text-zinc-200 dark:hover:text-[#ff7b3b]"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          {/* Global EN / አማ Language Switcher */}
          <div
            role="group"
            aria-label="Language switcher"
            className="inline-flex items-center gap-0.5 rounded-full border border-zinc-300 bg-zinc-100/80 p-0.5 text-[11px] font-semibold dark:border-white/15 dark:bg-white/[0.04]"
          >
            <Globe className="ml-2 mr-0.5 hidden h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400 sm:block" aria-hidden="true" />
            <button
              type="button"
              onClick={() => setLang("en")}
              aria-pressed={lang === "en"}
              className={`rounded-full px-2.5 py-1 transition-colors ${
                lang === "en"
                  ? "bg-[#09090b] text-white dark:bg-white dark:text-[#09090b]"
                  : "text-zinc-600 hover:text-[#09090b] dark:text-zinc-400 dark:hover:text-white"
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang("am")}
              aria-pressed={lang === "am"}
              className={`rounded-full px-2.5 py-1 transition-colors ${
                lang === "am"
                  ? "bg-[#ff4d00] text-white"
                  : "text-zinc-600 hover:text-[#09090b] dark:text-zinc-400 dark:hover:text-white"
              }`}
            >
              አማ
            </button>
          </div>

          <Link
            href="/booking"
            className="hidden items-center gap-2 rounded-full bg-[#ff4d00] px-4 py-2 text-xs font-semibold text-white shadow-[0_0_20px_rgba(255,77,0,0.3)] transition-all hover:-translate-y-0.5 hover:bg-[#ff621f] sm:inline-flex"
          >
            <span>{t.nav.cta}</span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            aria-label={mobileOpen ? t.nav.closeMenu : t.nav.openMenu}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-300 bg-zinc-100 text-zinc-900 transition-colors hover:bg-zinc-200 dark:border-white/15 dark:bg-white/5 dark:text-zinc-100 dark:hover:bg-white/10 lg:hidden"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          id="mobile-navigation"
          aria-label="Mobile navigation"
          className="border-t border-zinc-200 bg-white px-4 py-4 dark:border-white/10 dark:bg-[#08090c] lg:hidden"
        >
          <ul className="flex flex-col gap-1">
            {navItems.map((item) => {
              const isActive =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className={`block rounded-xl px-3.5 py-2.5 text-base font-medium transition-colors ${
                      isActive
                        ? "bg-[#ff4d00]/10 text-[#ff4d00] dark:bg-white/10 dark:text-[#ff7b3b]"
                        : "text-zinc-700 hover:bg-zinc-100 hover:text-[#09090b] dark:text-zinc-300 dark:hover:bg-white/5 dark:hover:text-white"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="mt-4 border-t border-zinc-200 pt-4 dark:border-white/10">
            <Link
              href="/booking"
              className="flex w-full items-center justify-center rounded-full bg-[#ff4d00] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#ff621f]"
            >
              {t.nav.cta}
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
