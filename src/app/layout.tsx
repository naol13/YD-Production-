import type { Metadata } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import { siteContent } from "@/content/siteContent";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ScrollProgressBar } from "@/components/ScrollProgressBar";
import { LanguageProvider } from "@/components/LanguageProvider";
import { ThemeProvider } from "@/components/ThemeProvider";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${siteContent.brand.name} | ${siteContent.brand.subtitle} — ${siteContent.brand.location}`,
    template: `%s | ${siteContent.brand.name}`,
  },
  description:
    "YD Creative Hub is the official digital platform of YD Production in Dilla, Ethiopia. Explore photography and video services, view approved studio work, and submit a booking request.",
  openGraph: {
    title: `${siteContent.brand.name} — ${siteContent.brand.subtitle}`,
    description: siteContent.brand.introDescription,
    type: "website",
    locale: "en_US",
    images: [
      {
        url: siteContent.brand.bannerNavySrc,
        width: 1200,
        height: 630,
        alt: "YD Production Photography and Video",
      },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <body className="flex min-h-screen flex-col">
        <ThemeProvider>
          <LanguageProvider>
            <ScrollProgressBar />
            <a
              href="#main-content"
              className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-amber-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
            >
              Skip to main content
            </a>
            <Header />
            <main id="main-content" className="flex-1">
              {children}
            </main>
            <Footer />
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
