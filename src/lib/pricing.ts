import type {
  PricingAddon,
  PricingCategory,
  PricingFaq,
  PricingPackage,
  PricingPriceType,
  PricingSettings,
  PricingStore,
} from "./admin-types";
import type { Language } from "./i18n";

export interface PublicPricingData {
  categories: PricingCategory[];
  packages: PricingPackage[];
  addons: PricingAddon[];
  faqs: PricingFaq[];
  settings: PricingSettings;
}

/**
 * Formats an ETB monetary value or quote label consistently across public and preview views.
 * Never invents prices when a service or package is quote-based.
 */
export function formatEtbDisplay(
  params: {
    priceType: PricingPriceType;
    amount: number | null;
    amountMax?: number | null;
  },
  lang: Language = "en"
): { primary: string; typeBadge: string } {
  const fmt = (val: number) =>
    new Intl.NumberFormat("en-US", {
      maximumFractionDigits: 0,
    }).format(Math.round(val));

  if (params.priceType === "FIXED" && typeof params.amount === "number" && params.amount > 0) {
    return {
      primary:
        lang === "am" ? `${fmt(params.amount)} ብር (ETB)` : `ETB ${fmt(params.amount)}`,
      typeBadge: lang === "am" ? "ቋሚ ዋጋ" : "Fixed Price",
    };
  }

  if (
    params.priceType === "STARTING_FROM" &&
    typeof params.amount === "number" &&
    params.amount > 0
  ) {
    return {
      primary:
        lang === "am" ? `${fmt(params.amount)} ብር` : `ETB ${fmt(params.amount)}`,
      typeBadge: lang === "am" ? "መነሻ ዋጋ" : "Starting From",
    };
  }

  if (
    params.priceType === "RANGE" &&
    typeof params.amount === "number" &&
    params.amount > 0 &&
    typeof params.amountMax === "number" &&
    params.amountMax > params.amount
  ) {
    return {
      primary:
        lang === "am"
          ? `${fmt(params.amount)} – ${fmt(params.amountMax)} ብር`
          : `ETB ${fmt(params.amount)} – ${fmt(params.amountMax)}`,
      typeBadge: lang === "am" ? "የዋጋ ክልል" : "Price Range",
    };
  }

  return {
    primary: lang === "am" ? "ዋጋ ይጠይቁ" : "Request a Quote",
    typeBadge: lang === "am" ? "በጥያቄ የሚወሰን" : "Custom Quotation",
  };
}

/**
 * Default Pricing & Packages configuration aligned with YD Production's real services.
 * Business rule compliance:
 * - No placeholder or invented ETB amounts are shown publicly on first install;
 *   starter packages default to "Request a Quote" (ETB ready) until the owner
 *   sets and approves official ETB rates inside the Admin workspace.
 * - Optional add-ons start unpublished so unconfirmed extras are never advertised.
 * - No unapproved deposit percentages, payment methods, or revision allowances are assumed.
 */
export function getDefaultPricingStore(): PricingStore {
  return {
    settings: {
      introTitle: "Pricing & Packages",
      introTitleAm: "ዋጋዎች እና ጥቅሎች",
      introSubtitle: "",
      introSubtitleAm: "",
      currency: "ETB",
      disclaimerEnabled: true,
      disclaimerText:
        "All rates are listed in Ethiopian Birr (ETB). Custom quotes depend on hours, venue distance, and deliverables.",
      disclaimerTextAm:
        "ሁሉም ዋጋዎች በኢትዮጵያ ብር (ETB) ናቸው። ልዩ ዋጋ እንደ ሰዓቱ እና ቦታው ይወሰናል።",
      showEffectiveDate: false,
      effectiveDate: "",
      quotationValidityNote: "",
      generalTerms: "",
    },
    categories: [
      {
        id: "cat-photography",
        name: "Photography",
        nameAm: "ፎቶግራፊ",
        description: "Portraits, Nikah, Shimglina, and celebrations.",
        descriptionAm: "ፖርትሬት፣ ኒካህ፣ ሽምግልና እና ዝግጅቶች።",
        linkedServiceId: "photography",
        sortOrder: 0,
        published: true,
      },
      {
        id: "cat-videography",
        name: "Videography",
        nameAm: "ቪዲዮግራፊ",
        description: "Ceremony filming and highlight reels.",
        descriptionAm: "የዝግጅት ቀረጻ እና ሃይላይት ቪዲዮዎች።",
        linkedServiceId: "videography",
        sortOrder: 1,
        published: true,
      },
      {
        id: "cat-combined",
        name: "Photo & Video",
        nameAm: "ፎቶ እና ቪዲዮ",
        description: "Coordinated dual crew for weddings and milestones.",
        descriptionAm: "ለሰርግ እና ለታላላቅ ዝግጅቶች የተቀናጀ ቡድን።",
        linkedServiceId: "event-coverage",
        sortOrder: 2,
        published: true,
      },
      {
        id: "cat-post-production",
        name: "Editing",
        nameAm: "ኤዲቲንግ",
        description: "Color grading, retouching, and video cuts.",
        descriptionAm: "ቀለም ማስተካከል፣ ሪታቺንግ እና ቪዲዮ ኤዲቲንግ።",
        linkedServiceId: "post-production",
        sortOrder: 3,
        published: true,
      },
    ],
    packages: [
      {
        id: "pkg-photo-basic",
        categoryId: "cat-photography",
        tierLevel: "BASIC",
        name: "Basic",
        nameAm: "መሰረታዊ",
        shortDescription: "Portraits or short studio sessions.",
        shortDescriptionAm: "ለፖርትሬት እና አጭር ዝግጅቶች።",
        priceType: "QUOTE",
        amount: null,
        amountMax: null,
        currency: "ETB",
        isMostPopular: false,
        availability: "AVAILABLE",
        coverageHours: "",
        crewSize: "",
        editedPhotos: "",
        videoDuration: "",
        outputFormats: "",
        deliveryTimeframe: "",
        features: [
          { id: "f-pb-1", text: "1 Photographer", textAm: "1 ባለሙያ ፎቶግራፈር", sortOrder: 0 },
          { id: "f-pb-2", text: "Edited digital photos", textAm: "የታረሙ ዲጂታል ፎቶዎች", sortOrder: 1 },
          { id: "f-pb-3", text: "Private delivery link", textAm: "የግል ርክክብ ሊንክ", sortOrder: 2 },
        ],
        exclusions: "Prints & travel outside Dilla extra.",
        exclusionsAm: "ህትመት እና ከዲላ ውጭ ጉዞ ተጨማሪ ክፍያ አለው።",
        ctaLabel: "Request a Quote",
        ctaLabelAm: "ዋጋ ይጠይቁ",
        sortOrder: 0,
        published: true,
      },
      {
        id: "pkg-photo-standard",
        categoryId: "cat-photography",
        tierLevel: "STANDARD",
        name: "Standard",
        nameAm: "መደበኛ",
        shortDescription: "Nikah, Shimglina & graduations.",
        shortDescriptionAm: "ለኒካህ፣ ሽምግልና እና ምረቃ።",
        priceType: "QUOTE",
        amount: null,
        amountMax: null,
        currency: "ETB",
        isMostPopular: false,
        availability: "AVAILABLE",
        coverageHours: "",
        crewSize: "",
        editedPhotos: "",
        videoDuration: "",
        outputFormats: "",
        deliveryTimeframe: "",
        features: [
          { id: "f-ps-1", text: "Extended event coverage", textAm: "ሰፊ የዝግጅት ሽፋን", sortOrder: 0 },
          { id: "f-ps-2", text: "Candid & family portraits", textAm: "የቤተሰብ እና ተፈጥሯዊ ፎቶዎች", sortOrder: 1 },
          { id: "f-ps-3", text: "Color-graded digital files", textAm: "ቀለማቸው የተስተካከለ ፎቶዎች", sortOrder: 2 },
          { id: "f-ps-4", text: "Private client gallery", textAm: "የግል ደንበኛ ጋለሪ", sortOrder: 3 },
        ],
        exclusions: "Travel outside Dilla quoted separately.",
        exclusionsAm: "ከዲላ ውጭ ያለ ጉዞ ለብቻው ይተመናል።",
        ctaLabel: "Request a Quote",
        ctaLabelAm: "ዋጋ ይጠይቁ",
        sortOrder: 1,
        published: true,
      },
      {
        id: "pkg-photo-premium",
        categoryId: "cat-photography",
        tierLevel: "PREMIUM",
        name: "Premium",
        nameAm: "ፕሪሚየም",
        shortDescription: "Full-day wedding photography.",
        shortDescriptionAm: "ሙሉ ቀን የሰርግ ፎቶግራፊ።",
        priceType: "QUOTE",
        amount: null,
        amountMax: null,
        currency: "ETB",
        isMostPopular: false,
        availability: "AVAILABLE",
        coverageHours: "",
        crewSize: "",
        editedPhotos: "",
        videoDuration: "",
        outputFormats: "",
        deliveryTimeframe: "",
        features: [
          { id: "f-pp-1", text: "Lead + second photographer", textAm: "ዋና እና ረዳት ፎቶግራፈር", sortOrder: 0 },
          { id: "f-pp-2", text: "Full-day multi-location", textAm: "የሙሉ ቀን በተለያዩ ቦታዎች ሽፋን", sortOrder: 1 },
          { id: "f-pp-3", text: "Detailed portrait retouching", textAm: "ጥልቅ የፖርትሬት ሪታቺንግ", sortOrder: 2 },
          { id: "f-pp-4", text: "Print-ready masters & link", textAm: "ለህትመት ዝግጁ ፋይሎች እና ሊንክ", sortOrder: 3 },
        ],
        exclusions: "Albums & out-of-town travel extra.",
        exclusionsAm: "አልበም እና ከከተማ ውጭ ጉዞ ተጨማሪ ነው።",
        ctaLabel: "Request a Quote",
        ctaLabelAm: "ዋጋ ይጠይቁ",
        sortOrder: 2,
        published: true,
      },
      {
        id: "pkg-video-standard",
        categoryId: "cat-videography",
        tierLevel: "STANDARD",
        name: "Event Film Coverage",
        nameAm: "የዝግጅት ቪዲዮ ሽፋን",
        shortDescription: "Ceremony film & highlight reel.",
        shortDescriptionAm: "የዝግጅት ቀረጻ እና ሃይላይት ቪዲዮ።",
        priceType: "QUOTE",
        amount: null,
        amountMax: null,
        currency: "ETB",
        isMostPopular: false,
        availability: "AVAILABLE",
        coverageHours: "",
        crewSize: "",
        editedPhotos: "",
        videoDuration: "",
        outputFormats: "",
        deliveryTimeframe: "",
        features: [
          { id: "f-vs-1", text: "Stabilized ceremony filming", textAm: "የተረጋጋ የስነ-ስርዓት ቀረጻ", sortOrder: 0 },
          { id: "f-vs-2", text: "Clean event audio", textAm: "ጥርት ያለ የዝግጅት ድምጽ", sortOrder: 1 },
          { id: "f-vs-3", text: "Highlight & recap edit", textAm: "ሃይላይት እና ሙሉ ቪዲዮ ኤዲት", sortOrder: 2 },
          { id: "f-vs-4", text: "HD / 4K private delivery", textAm: "በHD / 4K የግል ሊንክ ርክክብ", sortOrder: 3 },
        ],
        exclusions: "Hours & venue travel confirmed in quote.",
        exclusionsAm: "የሰዓት እና የቦታ ጉዞ በዋጋ ግምት ይወሰናል።",
        ctaLabel: "Request a Quote",
        ctaLabelAm: "ዋጋ ይጠይቁ",
        sortOrder: 0,
        published: true,
      },
      {
        id: "pkg-combined-basic",
        categoryId: "cat-combined",
        tierLevel: "BASIC",
        name: "Basic",
        nameAm: "መሰረታዊ",
        shortDescription: "Photo & video for short events.",
        shortDescriptionAm: "ለአጭር ዝግጅት ፎቶ እና ቪዲዮ።",
        priceType: "QUOTE",
        amount: null,
        amountMax: null,
        currency: "ETB",
        isMostPopular: false,
        availability: "AVAILABLE",
        coverageHours: "",
        crewSize: "",
        editedPhotos: "",
        videoDuration: "",
        outputFormats: "",
        deliveryTimeframe: "",
        features: [
          { id: "f-cb-1", text: "Photo & video team", textAm: "የፎቶ እና ቪዲዮ ቡድን", sortOrder: 0 },
          { id: "f-cb-2", text: "Edited photo collection", textAm: "የታረሙ ፎቶዎች ስብስብ", sortOrder: 1 },
          { id: "f-cb-3", text: "Event highlight film", textAm: "የዝግጅት ሃይላይት ቪዲዮ", sortOrder: 2 },
          { id: "f-cb-4", text: "Private delivery link", textAm: "የግል ርክክብ ሊንክ", sortOrder: 3 },
        ],
        exclusions: "Extra hours & travel quoted separately.",
        exclusionsAm: "ተጨማሪ ሰዓት እና ጉዞ ለብቻው ይተመናል።",
        ctaLabel: "Request a Quote",
        ctaLabelAm: "ዋጋ ይጠይቁ",
        sortOrder: 0,
        published: true,
      },
      {
        id: "pkg-combined-standard",
        categoryId: "cat-combined",
        tierLevel: "STANDARD",
        name: "Standard",
        nameAm: "መደበኛ",
        shortDescription: "Complete Nikah & Shimglina team.",
        shortDescriptionAm: "ለኒካህ እና ሽምግልና የተቀናጀ ቡድን።",
        priceType: "QUOTE",
        amount: null,
        amountMax: null,
        currency: "ETB",
        isMostPopular: false,
        availability: "AVAILABLE",
        coverageHours: "",
        crewSize: "",
        editedPhotos: "",
        videoDuration: "",
        outputFormats: "",
        deliveryTimeframe: "",
        features: [
          { id: "f-cs-1", text: "Coordinated photo + video", textAm: "የተቀናጀ ፎቶ እና ቪዲዮ ቀረጻ", sortOrder: 0 },
          { id: "f-cs-2", text: "Highlight + ceremony film", textAm: "ሃይላይት እና የስነ-ስርዓት ቪዲዮ", sortOrder: 1 },
          { id: "f-cs-3", text: "Retouched portrait set", textAm: "የታረሙ የፖርትሬት ፎቶዎች", sortOrder: 2 },
          { id: "f-cs-4", text: "Private client gallery", textAm: "የግል ደንበኛ ጋለሪ", sortOrder: 3 },
        ],
        exclusions: "Rate varies by hours and venue.",
        exclusionsAm: "ዋጋው እንደ ሰዓቱ እና ቦታው ይለያያል።",
        ctaLabel: "Request a Quote",
        ctaLabelAm: "ዋጋ ይጠይቁ",
        sortOrder: 1,
        published: true,
      },
      {
        id: "pkg-combined-premium",
        categoryId: "cat-combined",
        tierLevel: "PREMIUM",
        name: "Premium",
        nameAm: "ፕሪሚየም",
        shortDescription: "Full-day photo & cinema film.",
        shortDescriptionAm: "ሙሉ ቀን ፎቶ እና ሲኒማ ቪዲዮ።",
        priceType: "QUOTE",
        amount: null,
        amountMax: null,
        currency: "ETB",
        isMostPopular: false,
        availability: "AVAILABLE",
        coverageHours: "",
        crewSize: "",
        editedPhotos: "",
        videoDuration: "",
        outputFormats: "",
        deliveryTimeframe: "",
        features: [
          { id: "f-cp-1", text: "Full photo & film crew", textAm: "ሙሉ የፎቶ እና ቪዲዮ ቡድን", sortOrder: 0 },
          { id: "f-cp-2", text: "Full-day celebration coverage", textAm: "ሙሉ ቀን የዝግጅት ሽፋን", sortOrder: 1 },
          { id: "f-cp-3", text: "Color grading & sound mix", textAm: "የቀለም እና ድምጽ ጥራት ማስተካከያ", sortOrder: 2 },
          { id: "f-cp-4", text: "Private master delivery", textAm: "የግል ማስተር ፋይል ርክክብ", sortOrder: 3 },
        ],
        exclusions: "Add-ons & travel quoted upfront.",
        exclusionsAm: "ተጨማሪ አገልግሎት እና ጉዞ ቀድሞ ይተመናል።",
        ctaLabel: "Request a Quote",
        ctaLabelAm: "ዋጋ ይጠይቁ",
        sortOrder: 2,
        published: true,
      },
      {
        id: "pkg-post-custom",
        categoryId: "cat-post-production",
        tierLevel: "STANDARD",
        name: "Custom Editing & Color Grading",
        nameAm: "ኤዲቲንግ እና ቀለም ማስተካከል",
        shortDescription: "Retouching, color & video editing.",
        shortDescriptionAm: "ሪታቺንግ፣ ቀለም እና ቪዲዮ ኤዲቲንግ።",
        priceType: "QUOTE",
        amount: null,
        amountMax: null,
        currency: "ETB",
        isMostPopular: false,
        availability: "AVAILABLE",
        coverageHours: "",
        crewSize: "",
        editedPhotos: "",
        videoDuration: "",
        outputFormats: "",
        deliveryTimeframe: "",
        features: [
          { id: "f-pc-1", text: "Color grading & tonal balance", textAm: "የቀለም እና ብርሃን ማመጣጠን", sortOrder: 0 },
          { id: "f-pc-2", text: "Highlight pacing & clean cuts", textAm: "የሃይላይት ቅንብር እና ንጹህ ኤዲት", sortOrder: 1 },
          { id: "f-pc-3", text: "Private digital delivery", textAm: "የግል ዲጂታል ርክክብ", sortOrder: 2 },
        ],
        exclusions: "Scoped by source footage volume.",
        exclusionsAm: "እንደ ቀረጻው ፋይል መጠን ይተመናል።",
        ctaLabel: "Request a Quote",
        ctaLabelAm: "ዋጋ ይጠይቁ",
        sortOrder: 0,
        published: true,
      },
    ],
    addons: [
      {
        id: "addon-extra-hours",
        categoryId: null,
        name: "Extended Coverage Hours",
        nameAm: "ተጨማሪ የቀረጻ ሰዓት",
        description: "Extra shooting time beyond base coverage.",
        descriptionAm: "ከዋናው ሰዓት በላይ ተጨማሪ ቀረጻ።",
        priceType: "QUOTE",
        amount: null,
        currency: "ETB",
        availability: "AVAILABLE",
        sortOrder: 0,
        published: false,
      },
      {
        id: "addon-rush-delivery",
        categoryId: null,
        name: "Priority Rush Editing",
        nameAm: "ፈጣን የኤዲቲንግ አገልግሎት",
        description: "Faster highlight & preview delivery.",
        descriptionAm: "ፈጣን የምርጫ ርክክብ።",
        priceType: "QUOTE",
        amount: null,
        currency: "ETB",
        availability: "AVAILABLE",
        sortOrder: 1,
        published: false,
      },
    ],
    faqs: [
      {
        id: "faq-pr-1",
        question: "How is ETB pricing quoted?",
        questionAm: "ዋጋ በብር (ETB) እንዴት ይተመናል?",
        answer:
          "Published rates appear in ETB. Custom events are quoted once you share your date and venue.",
        answerAm:
          "የታተሙ ዋጋዎች በብር (ETB) ይታያሉ፤ ልዩ ዝግጅቶች ቀን እና ቦታ ሲልኩ ይተመናሉ።",
        sortOrder: 0,
        published: true,
      },
      {
        id: "faq-pr-2",
        question: "Does a quote lock my event date?",
        questionAm: "ጥያቄ መላክ ቀኑን ያስይዛል?",
        answer:
          "No. Your date is confirmed only after YD Production reviews availability and contacts you.",
        answerAm:
          "አይደለም። ቀኑ የሚረጋገጠው ስቱዲዮው ክፍት መሆኑን አይቶ ሲደውልልዎት ነው።",
        sortOrder: 1,
        published: true,
      },
      {
        id: "faq-pr-3",
        question: "Can I bundle photo and video?",
        questionAm: "ፎቶ እና ቪዲዮን በአንድ ላይ ማዘዝ እችላለሁ?",
        answer:
          "Yes. Choose Photo & Video above or select both services in the booking form.",
        answerAm:
          "አዎ። ፎቶ እና ቪዲዮን በአንድ ላይ መምረጥ ወይም በቀጠሮ ፎርሙ ማጣመር ይችላሉ።",
        sortOrder: 2,
        published: true,
      },
    ],
    activityLog: [],
  };
}

export function mergePricingWithDefaults(
  stored: Partial<PricingStore> | null | undefined
): PricingStore {
  const defaults = getDefaultPricingStore();
  if (!stored) return defaults;

  return {
    categories:
      Array.isArray(stored.categories) && stored.categories.length > 0
        ? stored.categories
        : defaults.categories,
    packages:
      Array.isArray(stored.packages) && stored.packages.length > 0
        ? stored.packages
        : defaults.packages,
    addons: Array.isArray(stored.addons) ? stored.addons : defaults.addons,
    faqs: Array.isArray(stored.faqs) ? stored.faqs : defaults.faqs,
    settings: {
      ...defaults.settings,
      ...(stored.settings || {}),
      currency: "ETB",
    },
    activityLog: Array.isArray(stored.activityLog) ? stored.activityLog : [],
  };
}

/**
 * Business rule FR-PR-16: Server-side and client-side validation before publishing.
 * Returns human-readable validation errors for any published item missing required commercial data.
 */
export function validatePricingStoreForPublish(store: PricingStore): string[] {
  const errors: string[] = [];

  for (const cat of store.categories) {
    if (!cat.name.trim()) {
      errors.push("All pricing categories must have a category name.");
    }
  }

  for (const pkg of store.packages) {
    if (!pkg.published || pkg.archived) continue;
    if (!pkg.name.trim()) {
      errors.push("Every published package must have a package name.");
    }
    if (!pkg.categoryId) {
      errors.push(`Package "${pkg.name || "Untitled"}" must belong to a category.`);
    }
    if (pkg.priceType === "FIXED" || pkg.priceType === "STARTING_FROM") {
      if (typeof pkg.amount !== "number" || !Number.isFinite(pkg.amount) || pkg.amount <= 0) {
        errors.push(
          `Package "${pkg.name}" must specify a valid positive ETB amount before publishing.`
        );
      }
    }
    if (pkg.priceType === "RANGE") {
      if (
        typeof pkg.amount !== "number" ||
        typeof pkg.amountMax !== "number" ||
        !Number.isFinite(pkg.amount) ||
        !Number.isFinite(pkg.amountMax) ||
        pkg.amount <= 0 ||
        pkg.amountMax <= pkg.amount
      ) {
        errors.push(
          `Package "${pkg.name}" must specify valid minimum and maximum ETB amounts (max > min).`
        );
      }
    }
  }

  for (const addon of store.addons) {
    if (!addon.published || addon.archived) continue;
    if (!addon.name.trim()) {
      errors.push("Every published add-on must have a name.");
    }
    if (addon.priceType === "FIXED" || addon.priceType === "STARTING_FROM") {
      if (typeof addon.amount !== "number" || !Number.isFinite(addon.amount) || addon.amount <= 0) {
        errors.push(
          `Add-on "${addon.name}" must specify a positive ETB amount or use Request a Quote.`
        );
      }
    }
  }

  for (const faq of store.faqs) {
    if (!faq.published) continue;
    if (!faq.question.trim() || !faq.answer.trim()) {
      errors.push("Every published FAQ must include both a question and an answer.");
    }
  }

  return errors;
}

/**
 * Strips unpublished, archived, and temporarily unavailable offers as well as
 * admin-only activity logs before sending data to public pages (FR-PR-18, FR-PR-20).
 */
export function toPublicPricingData(
  store: PricingStore,
  options?: { includeDraftsForAdminPreview?: boolean }
): PublicPricingData {
  const previewAll = Boolean(options?.includeDraftsForAdminPreview);

  const categories = [...store.categories]
    .filter((c) => !c.archived && (previewAll || c.published))
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const visibleCatIds = new Set(categories.map((c) => c.id));

  const packages = [...store.packages]
    .filter(
      (p) =>
        !p.archived &&
        visibleCatIds.has(p.categoryId) &&
        (previewAll || (p.published && p.availability === "AVAILABLE"))
    )
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const addons = [...store.addons]
    .filter(
      (a) =>
        !a.archived &&
        (previewAll || (a.published && a.availability === "AVAILABLE"))
    )
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const faqs = [...store.faqs]
    .filter((f) => previewAll || f.published)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  return {
    categories,
    packages,
    addons,
    faqs,
    settings: { ...store.settings, currency: "ETB" },
  };
}
