import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { getAdminSession, verifySameOriginRequest } from "@/lib/admin-auth";
import { getCmsData, saveCmsData } from "@/lib/admin-repository";
import type { CmsDataStore } from "@/lib/admin-types";
import { sanitizePublicUrl } from "@/lib/supabase-server";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const cms = await getCmsData();
  return NextResponse.json({ ok: true, cms });
}

export async function PUT(request: NextRequest) {
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json(
      { ok: false, error: "Invalid request origin." },
      { status: 403 }
    );
  }
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  let body: { cms?: CmsDataStore };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  if (!body.cms || !Array.isArray(body.cms.services) || !Array.isArray(body.cms.portfolio)) {
    return NextResponse.json(
      { ok: false, error: "Invalid CMS payload." },
      { status: 400 }
    );
  }

  const seenCategoryIds = new Set<string>();
  const sanitizedCategories = Array.isArray(body.cms.portfolioCategories)
    ? body.cms.portfolioCategories
        .map((c) => {
          const id = String(c.id || "")
            .toLowerCase()
            .replace(/[^a-z0-9-]+/g, "-")
            .replace(/(^-|-$)/g, "");
          const label = String(c.label || "").trim();
          const labelAm = String(c.labelAm || "").trim();
          const description = String(c.description || "").trim();
          return { id, label, labelAm, description };
        })
        .filter((c) => {
          if (!c.id || !c.label || seenCategoryIds.has(c.id)) return false;
          seenCategoryIds.add(c.id);
          return true;
        })
    : [];

  if (!seenCategoryIds.has("all")) {
    sanitizedCategories.unshift({
      id: "all",
      label: "All",
      labelAm: "ሁሉም",
      description: "Complete showcase of YD Production photography and video.",
    });
  }

  const existing = await getCmsData();
  const sanitizedCms: CmsDataStore = {
    services: body.cms.services.map((s) => ({
      ...s,
      title: String(s.title || "").trim(),
      shortDescription: String(s.shortDescription || "").trim(),
      details: String(s.details || "").trim(),
      pricingNote: String(s.pricingNote || "").trim(),
      idealFor: Array.isArray(s.idealFor)
        ? s.idealFor.map((item) => String(item).trim()).filter(Boolean)
        : [],
      published: Boolean(s.published),
    })),
    portfolioCategories: sanitizedCategories,
    portfolio: body.cms.portfolio.map((p) => ({
      ...p,
      title: String(p.title || "").trim(),
      summary: String(p.summary || "").trim(),
      description: String(p.description || "").trim(),
      location: String(p.location || "").trim(),
      mediaUrl: sanitizePublicUrl(p.mediaUrl) || "",
      mediaAlt: String(p.mediaAlt || p.title || "").trim(),
      published: Boolean(p.published),
    })),
    settings: {
      aboutHeadline: String(body.cms.settings?.aboutHeadline || "").trim(),
      aboutStory: Array.isArray(body.cms.settings?.aboutStory)
        ? body.cms.settings.aboutStory.map((l) => String(l).trim()).filter(Boolean)
        : [],
      phones: Array.isArray(body.cms.settings?.phones)
        ? body.cms.settings.phones
            .map((p) => ({
              display: String(p.display || "").trim(),
              label: String(p.label || "").trim(),
            }))
            .filter((p) => p.display)
        : [],
      tiktokHandle: String(body.cms.settings?.tiktokHandle || "").trim(),
      tiktokUrl: sanitizePublicUrl(body.cms.settings?.tiktokUrl) || "",
      telegramHandle: String(body.cms.settings?.telegramHandle || "").trim(),
      telegramUrl: sanitizePublicUrl(body.cms.settings?.telegramUrl) || "",
      whatsappHandle: String(body.cms.settings?.whatsappHandle || "").trim(),
      whatsappUrl: sanitizePublicUrl(body.cms.settings?.whatsappUrl) || "",
      addressNote: String(body.cms.settings?.addressNote || "").trim(),
      mapUrl: sanitizePublicUrl(body.cms.settings?.mapUrl) || "",
    },
    pricing: existing.pricing,
  };

  try {
    const saved = await saveCmsData(sanitizedCms);
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true, cms: saved });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Unable to save CMS changes.",
      },
      { status: 500 }
    );
  }
}
