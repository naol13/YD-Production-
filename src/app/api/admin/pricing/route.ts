import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { getAdminSession, verifySameOriginRequest } from "@/lib/admin-auth";
import { getPricingStore, savePricingStore } from "@/lib/admin-repository";
import type { PricingStore } from "@/lib/admin-types";
import {
  mergePricingWithDefaults,
  validatePricingStoreForPublish,
} from "@/lib/pricing";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const pricing = await getPricingStore();
  return NextResponse.json({ ok: true, pricing });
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

  let body: {
    pricing?: PricingStore;
    action?: string;
    affectedItem?: string;
    summary?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  if (!body.pricing || !Array.isArray(body.pricing.categories) || !Array.isArray(body.pricing.packages)) {
    return NextResponse.json(
      { ok: false, error: "Invalid pricing payload." },
      { status: 400 }
    );
  }

  const normalized = mergePricingWithDefaults(body.pricing);

  // Sanitize fields strictly to ETB and safe numeric/string types
  const sanitized: PricingStore = {
    categories: normalized.categories.map((c, idx) => ({
      id: String(c.id || `cat-${idx}`).trim(),
      name: String(c.name || "").trim(),
      nameAm: String(c.nameAm || "").trim(),
      description: String(c.description || "").trim(),
      descriptionAm: String(c.descriptionAm || "").trim(),
      linkedServiceId: c.linkedServiceId ? String(c.linkedServiceId).trim() : undefined,
      sortOrder: typeof c.sortOrder === "number" ? c.sortOrder : idx,
      published: Boolean(c.published),
      archived: Boolean(c.archived),
    })),
    packages: normalized.packages.map((p, idx) => ({
      id: String(p.id || `pkg-${idx}`).trim(),
      categoryId: String(p.categoryId || "").trim(),
      tierLevel:
        p.tierLevel === "BASIC" || p.tierLevel === "PREMIUM" ? p.tierLevel : "STANDARD",
      name: String(p.name || "").trim(),
      nameAm: String(p.nameAm || "").trim(),
      shortDescription: String(p.shortDescription || "").trim(),
      shortDescriptionAm: String(p.shortDescriptionAm || "").trim(),
      priceType:
        p.priceType === "FIXED" ||
        p.priceType === "STARTING_FROM" ||
        p.priceType === "RANGE"
          ? p.priceType
          : "QUOTE",
      amount:
        p.amount !== null && p.amount !== undefined && Number.isFinite(Number(p.amount))
          ? Math.max(0, Number(p.amount))
          : null,
      amountMax:
        p.amountMax !== null &&
        p.amountMax !== undefined &&
        Number.isFinite(Number(p.amountMax))
          ? Math.max(0, Number(p.amountMax))
          : null,
      currency: "ETB",
      isMostPopular: Boolean(p.isMostPopular),
      availability: p.availability === "UNAVAILABLE" ? "UNAVAILABLE" : "AVAILABLE",
      coverageHours: String(p.coverageHours || "").trim(),
      crewSize: String(p.crewSize || "").trim(),
      editedPhotos: String(p.editedPhotos || "").trim(),
      videoDuration: String(p.videoDuration || "").trim(),
      outputFormats: String(p.outputFormats || "").trim(),
      deliveryTimeframe: String(p.deliveryTimeframe || "").trim(),
      features: Array.isArray(p.features)
        ? p.features
            .map((f, fIdx) => ({
              id: String(f.id || `feat-${idx}-${fIdx}`).trim(),
              text: String(f.text || "").trim(),
              textAm: String(f.textAm || "").trim(),
              sortOrder: typeof f.sortOrder === "number" ? f.sortOrder : fIdx,
            }))
            .filter((f) => f.text.length > 0)
        : [],
      exclusions: String(p.exclusions || "").trim(),
      exclusionsAm: String(p.exclusionsAm || "").trim(),
      ctaLabel: String(p.ctaLabel || "").trim() || "Request a Quote",
      sortOrder: typeof p.sortOrder === "number" ? p.sortOrder : idx,
      published: Boolean(p.published),
      archived: Boolean(p.archived),
    })),
    addons: normalized.addons.map((a, idx) => ({
      id: String(a.id || `addon-${idx}`).trim(),
      categoryId: a.categoryId ? String(a.categoryId).trim() : null,
      name: String(a.name || "").trim(),
      nameAm: String(a.nameAm || "").trim(),
      description: String(a.description || "").trim(),
      descriptionAm: String(a.descriptionAm || "").trim(),
      priceType:
        a.priceType === "FIXED" || a.priceType === "STARTING_FROM"
          ? a.priceType
          : "QUOTE",
      amount:
        a.amount !== null && a.amount !== undefined && Number.isFinite(Number(a.amount))
          ? Math.max(0, Number(a.amount))
          : null,
      currency: "ETB",
      availability: a.availability === "UNAVAILABLE" ? "UNAVAILABLE" : "AVAILABLE",
      sortOrder: typeof a.sortOrder === "number" ? a.sortOrder : idx,
      published: Boolean(a.published),
      archived: Boolean(a.archived),
    })),
    faqs: normalized.faqs.map((f, idx) => ({
      id: String(f.id || `faq-${idx}`).trim(),
      question: String(f.question || "").trim(),
      questionAm: String(f.questionAm || "").trim(),
      answer: String(f.answer || "").trim(),
      answerAm: String(f.answerAm || "").trim(),
      sortOrder: typeof f.sortOrder === "number" ? f.sortOrder : idx,
      published: Boolean(f.published),
    })),
    settings: {
      introTitle: String(normalized.settings.introTitle || "").trim(),
      introTitleAm: String(normalized.settings.introTitleAm || "").trim(),
      introSubtitle: String(normalized.settings.introSubtitle || "").trim(),
      introSubtitleAm: String(normalized.settings.introSubtitleAm || "").trim(),
      currency: "ETB",
      disclaimerEnabled: Boolean(normalized.settings.disclaimerEnabled),
      disclaimerText: String(normalized.settings.disclaimerText || "").trim(),
      disclaimerTextAm: String(normalized.settings.disclaimerTextAm || "").trim(),
      showEffectiveDate: Boolean(normalized.settings.showEffectiveDate),
      effectiveDate: String(normalized.settings.effectiveDate || "").trim(),
      quotationValidityNote: String(
        normalized.settings.quotationValidityNote || ""
      ).trim(),
      generalTerms: String(normalized.settings.generalTerms || "").trim(),
    },
    activityLog: normalized.activityLog || [],
  };

  // Enforce FR-PR-16 validation before publishing
  const validationErrors = validatePricingStoreForPublish(sanitized);
  if (validationErrors.length > 0) {
    return NextResponse.json(
      { ok: false, error: validationErrors[0], validationErrors },
      { status: 400 }
    );
  }

  try {
    const saved = await savePricingStore(sanitized, [
      {
        userEmail: session.email,
        action: String(body.action || "UPDATE_PRICING").trim(),
        affectedItem: String(body.affectedItem || "Pricing & Packages").trim(),
        summary:
          String(body.summary || "").trim() ||
          `Updated pricing configuration (${sanitized.packages.filter((p) => p.published && !p.archived).length} published packages, ${sanitized.addons.filter((a) => a.published && !a.archived).length} add-ons).`,
      },
    ]);

    revalidatePath("/", "layout");
    revalidatePath("/pricing");
    return NextResponse.json({ ok: true, pricing: saved });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error ? err.message : "Unable to save pricing configuration.",
      },
      { status: 500 }
    );
  }
}
