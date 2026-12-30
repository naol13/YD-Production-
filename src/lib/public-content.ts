import { siteContent, type PortfolioProject, type ServiceItem, type SocialChannel } from "@/content/siteContent";
import { getCmsData } from "./admin-repository";
import { toGoogleMapsEmbedUrl } from "./maps";
import {
  mergePricingWithDefaults,
  toPublicPricingData,
  type PublicPricingData,
} from "./pricing";
import { sanitizePublicUrl } from "./supabase-server";

export interface PublicPhone {
  display: string;
  href: string;
  label: string;
}

export interface PublicPortfolioCategory {
  id: string;
  label: string;
  labelAm?: string;
  description: string;
}

export interface PublicSiteContent {
  brand: {
    name: string;
    subtitle: string;
    tagline: string;
    location: string;
    introDescription: string;
    aboutHeadline: string;
    aboutStory: string[];
    logoCircleSrc: string;
    bannerNavySrc: string;
  };
  contacts: {
    phones: PublicPhone[];
    socialChannels: SocialChannel[];
    addressNote: string;
    mapUrl: string | null;
    mapEmbedUrl: string | null;
  };
  services: ServiceItem[];
  portfolioCategories: PublicPortfolioCategory[];
  portfolioProjects: PortfolioProject[];
  pricing: PublicPricingData;
  eventTypes: readonly string[];
}

function toTelHref(display: string): string {
  const digits = display.replace(/[^\d+]/g, "");
  return digits ? `tel:${digits}` : "tel:0916445202";
}

function normalizeServiceCategory(
  raw: string
): ServiceItem["category"] {
  if (
    raw === "Photography" ||
    raw === "Videography" ||
    raw === "Event Coverage" ||
    raw === "Post-Production"
  ) {
    return raw;
  }
  return "Photography";
}

const PUBLIC_CONTENT_TTL_MS = 5000;
let cachedPublicContent: { data: PublicSiteContent; expiresAt: number } | null = null;

export async function getPublicSiteContent(): Promise<PublicSiteContent> {
  const now = Date.now();
  if (cachedPublicContent && cachedPublicContent.expiresAt > now) {
    return cachedPublicContent.data;
  }
  const cms = await getCmsData();

  const publishedServices: ServiceItem[] = cms.services
    .filter((s) => s.published)
    .map((s) => ({
      id: s.id,
      slug: s.slug || s.id,
      title: s.title,
      category: normalizeServiceCategory(s.category),
      shortDescription: s.shortDescription,
      details: s.details,
      idealFor: Array.isArray(s.idealFor) ? s.idealFor : [],
      pricingNote: s.pricingNote,
    }));

  const publishedPortfolio: PortfolioProject[] = cms.portfolio
    .filter((p) => p.published)
    .map((p) => {
      const safeMediaUrl = sanitizePublicUrl(p.mediaUrl) || siteContent.brand.bannerNavySrc;
      return {
        slug: p.slug,
        title: p.title,
        categoryId: p.categoryId,
        categoryLabel: p.categoryLabel,
        summary: p.summary,
        description: p.description,
        location: p.location,
        mediaType: p.mediaType === "video" ? "video" : "image",
        mediaUrl: safeMediaUrl,
        mediaAlt: p.mediaAlt || p.title,
        featuredInDiary: true,
      } as PortfolioProject;
    });

  const phones: PublicPhone[] = (cms.settings.phones || [])
    .filter((p) => p.display?.trim())
    .map((p) => ({
      display: p.display.trim(),
      href: toTelHref(p.display),
      label: p.label?.trim() || "Studio Line",
    }));

  const safePhones =
    phones.length > 0
      ? phones
      : siteContent.contacts.phones.map((p) => ({
          display: p.display,
          href: p.href,
          label: p.label,
        }));

  const socialChannels: SocialChannel[] = [
    {
      id: "tiktok",
      label: "TikTok",
      handle: cms.settings.tiktokHandle || siteContent.contacts.socialChannels[0].handle,
      url: sanitizePublicUrl(cms.settings.tiktokUrl),
      note: siteContent.contacts.socialChannels[0].note,
    },
    {
      id: "telegram",
      label: "Telegram",
      handle:
        cms.settings.telegramHandle || siteContent.contacts.socialChannels[1].handle,
      url: sanitizePublicUrl(cms.settings.telegramUrl),
      note: siteContent.contacts.socialChannels[1].note,
    },
    {
      id: "whatsapp",
      label: "WhatsApp",
      handle:
        cms.settings.whatsappHandle || siteContent.contacts.socialChannels[2].handle,
      url: sanitizePublicUrl(cms.settings.whatsappUrl),
      note: siteContent.contacts.socialChannels[2].note,
    },
  ];

  const safeMapUrl = sanitizePublicUrl(cms.settings.mapUrl);
  const mapEmbedUrl = await toGoogleMapsEmbedUrl(safeMapUrl);
  const pricingStore = mergePricingWithDefaults(cms.pricing);

  const result: PublicSiteContent = {
    brand: {
      ...siteContent.brand,
      aboutHeadline: cms.settings.aboutHeadline?.trim() || siteContent.brand.name,
      aboutStory:
        Array.isArray(cms.settings.aboutStory) &&
        cms.settings.aboutStory.some((line) => line.trim())
          ? cms.settings.aboutStory.filter((line) => line.trim())
          : [...siteContent.brand.aboutStory],
    },
    contacts: {
      phones: safePhones,
      socialChannels,
      addressNote: cms.settings.addressNote?.trim() || siteContent.contacts.addressNote,
      mapUrl: safeMapUrl,
      mapEmbedUrl,
    },
    services: publishedServices,
    portfolioCategories:
      Array.isArray(cms.portfolioCategories) && cms.portfolioCategories.length > 0
        ? cms.portfolioCategories.map((c) => ({
            id: c.id,
            label: c.label,
            labelAm: c.labelAm || undefined,
            description: c.description || "",
          }))
        : siteContent.portfolioCategories.map((c) => ({
            id: c.id,
            label: c.label,
            description: c.description,
          })),
    portfolioProjects: publishedPortfolio,
    pricing: toPublicPricingData(pricingStore),
    eventTypes: siteContent.eventTypes,
  };

  cachedPublicContent = {
    data: result,
    expiresAt: Date.now() + PUBLIC_CONTENT_TTL_MS,
  };
  return result;
}
