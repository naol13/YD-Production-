import type { Metadata } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import { siteContent } from "@/content/siteContent";
import { getPublicSiteContent } from "@/lib/public-content";
import { LanguageProvider } from "@/components/LanguageProvider";
import { ThemeProvider } from "@/components/ThemeProvider";
import { SiteContentProvider } from "@/components/SiteContentProvider";
import { AppChrome } from "@/components/AppChrome";
import "./globals.css";

export const dynamic = "force-dynamic";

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

const themeInitScript = `(function(){try{var t=localStorage.getItem('yd_theme');var mode=(t==='light'||t==='dark')?t:'dark';var r=document.documentElement;r.setAttribute('data-theme',mode);if(mode==='dark'){r.classList.add('dark');}else{r.classList.remove('dark');}var l=localStorage.getItem('yd_lang');if(l==='am'||l==='en'){r.lang=l;}}catch(e){}})();`;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const publicContent = await getPublicSiteContent();

  return (
    <html
      lang="en"
      data-theme="dark"
      data-scroll-behavior="smooth"
      className="dark"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="flex min-h-screen flex-col bg-[#f6f6f8] text-[#09090b] transition-colors duration-200 dark:bg-[#050507] dark:text-[#fafafa]">
        <ThemeProvider>
          <LanguageProvider>
            <SiteContentProvider value={publicContent}>
              <AppChrome>{children}</AppChrome>
            </SiteContentProvider>
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
