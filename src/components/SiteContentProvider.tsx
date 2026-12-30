"use client";

import { createContext, useContext, type ReactNode } from "react";
import { siteContent } from "@/content/siteContent";
import type { PublicSiteContent } from "@/lib/public-content";
import { getDefaultPricingStore, toPublicPricingData } from "@/lib/pricing";

const defaultPublicContent: PublicSiteContent = {
  brand: {
    ...siteContent.brand,
    aboutHeadline: siteContent.brand.name,
    aboutStory: [...siteContent.brand.aboutStory],
  },
  contacts: {
    phones: siteContent.contacts.phones.map((p) => ({
      display: p.display,
      href: p.href,
      label: p.label,
    })),
    socialChannels: siteContent.contacts.socialChannels.map((c) => ({ ...c })),
    addressNote: siteContent.contacts.addressNote,
    mapUrl: siteContent.contacts.mapUrl,
    mapEmbedUrl: null,
  },
  services: siteContent.services.map((s) => ({ ...s, idealFor: [...s.idealFor] })),
  portfolioCategories: siteContent.portfolioCategories.map((c) => ({
    id: c.id,
    label: c.label,
    description: c.description,
  })),
  portfolioProjects: siteContent.portfolioProjects.map((p) => ({ ...p })),
  pricing: toPublicPricingData(getDefaultPricingStore()),
  eventTypes: siteContent.eventTypes,
};

const SiteContentContext = createContext<PublicSiteContent>(defaultPublicContent);

export function SiteContentProvider({
  value,
  children,
}: {
  value: PublicSiteContent;
  children: ReactNode;
}) {
  return (
    <SiteContentContext.Provider value={value}>
      {children}
    </SiteContentContext.Provider>
  );
}

export function useSiteContent(): PublicSiteContent {
  return useContext(SiteContentContext);
}
