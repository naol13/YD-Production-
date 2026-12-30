"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { ScrollProgressBar } from "./ScrollProgressBar";
import { GlobalCursorSpotlight } from "./GlobalCursorSpotlight";

/**
 * Renders public website navigation chrome only on public routes.
 * Admin workspace (/admin/*) and private client delivery links (/delivery/*)
 * render cleanly without unrelated public website navigation or footer links.
 */
export function AppChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");
  const isDeliveryRoute =
    pathname === "/delivery" || pathname.startsWith("/delivery/");

  if (isAdminRoute || isDeliveryRoute) {
    return (
      <>
        <GlobalCursorSpotlight />
        <main id="main-content" className="relative z-10 min-h-screen flex-1">
          {children}
        </main>
      </>
    );
  }

  return (
    <>
      <GlobalCursorSpotlight />
      <ScrollProgressBar />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-amber-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>
      <Header />
      <main id="main-content" className="relative z-10 flex-1">
        {children}
      </main>
      <div className="relative z-10">
        <Footer />
      </div>
    </>
  );
}
