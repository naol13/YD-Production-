"use client";

import { useMemo, useState } from "react";
import {
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Star,
  Archive,
  History,
  Save,
  AlertCircle,
  CheckCircle2,
  Ban,
  Layers,
  Sparkles,
  HelpCircle,
} from "lucide-react";
import type {
  PricingAddon,
  PricingCategory,
  PricingFaq,
  PricingPackage,
  PricingPackageTier,
  PricingPriceType,
  PricingStore,
} from "@/lib/admin-types";
import {
  formatEtbDisplay,
  mergePricingWithDefaults,
  toPublicPricingData,
  validatePricingStoreForPublish,
} from "@/lib/pricing";
import { PricingPageContent } from "@/components/PricingPageContent";
import { useLanguage } from "@/components/LanguageProvider";
import { getAdminTranslations } from "@/lib/admin-i18n";

interface AdminPricingManagerProps {
  initialPricing?: PricingStore;
  onPricingSaved: (saved: PricingStore) => void;
  onToast: (message: string) => void;
}

type SubTab = "packages" | "addons" | "faqs" | "preview" | "history";

const inputCls =
  "w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs text-[#09090b] placeholder:text-zinc-400 transition-colors focus:border-[#ff4d00] focus:outline-none dark:border-white/12 dark:bg-[#0b0c10] dark:text-white dark:placeholder:text-zinc-500 dark:focus:border-[#ff4d00]";

const selectCls =
  "rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-[#09090b] transition-colors focus:border-[#ff4d00] focus:outline-none dark:border-white/12 dark:bg-[#0b0c10] dark:text-white dark:focus:border-[#ff4d00]";

const cardCls =
  "rounded-2xl border border-zinc-200/90 bg-white dark:border-white/10 dark:bg-[#111216]";

const subCardCls =
  "rounded-xl border border-zinc-200/80 bg-[#f8f8fa] dark:border-white/8 dark:bg-[#0b0c10]";

function makeId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export function AdminPricingManager({
  initialPricing,
  onPricingSaved,
  onToast,
}: AdminPricingManagerProps) {
  const { lang } = useLanguage();
  const at = getAdminTranslations(lang);
  const pt = at.pricing;

  const [store, setStore] = useState<PricingStore>(() =>
    mergePricingWithDefaults(initialPricing)
  );
  const [subTab, setSubTab] = useState<SubTab>("packages");
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(
    () => mergePricingWithDefaults(initialPricing).categories[0]?.id || ""
  );
  const [saving, setSaving] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [newFeatureDrafts, setNewFeatureDrafts] = useState<Record<string, string>>(
    {}
  );

  const visibleCategories = useMemo(
    () =>
      [...store.categories]
        .filter((c) => !c.archived)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [store.categories]
  );

  const archivedCategories = useMemo(
    () => store.categories.filter((c) => c.archived),
    [store.categories]
  );

  const activeCategory = useMemo(
    () =>
      visibleCategories.find((c) => c.id === selectedCategoryId) ||
      visibleCategories[0] ||
      null,
    [visibleCategories, selectedCategoryId]
  );

  const categoryPackages = useMemo(() => {
    if (!activeCategory) return [];
    return [...store.packages]
      .filter((p) => !p.archived && p.categoryId === activeCategory.id)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }, [store.packages, activeCategory]);

  const sortedAddons = useMemo(
    () =>
      [...store.addons]
        .filter((a) => !a.archived)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [store.addons]
  );

  const sortedFaqs = useMemo(
    () => [...store.faqs].sort((a, b) => a.sortOrder - b.sortOrder),
    [store.faqs]
  );

  const saveAll = async (
    nextStore: PricingStore,
    action: string,
    affectedItem: string,
    summary: string
  ) => {
    setValidationError(null);
    const errors = validatePricingStoreForPublish(nextStore);
    if (errors.length > 0) {
      setValidationError(errors[0]);
      onToast(errors[0]);
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/admin/pricing", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pricing: nextStore,
          action,
          affectedItem,
          summary,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        const msg = json?.error || at.toasts.cmsFailed;
        setValidationError(msg);
        onToast(msg);
        return;
      }
      setStore(json.pricing);
      onPricingSaved(json.pricing);
      onToast(pt.savedToast);
    } catch {
      onToast(at.toasts.cmsFailed);
    } finally {
      setSaving(false);
    }
  };

  /* ---- Category Helpers ---- */
  const handleAddCategory = () => {
    const id = makeId("cat");
    const nextOrder = store.categories.length;
    const newCat: PricingCategory = {
      id,
      name: "New Service Category",
      nameAm: "",
      description: "",
      descriptionAm: "",
      sortOrder: nextOrder,
      published: false,
      archived: false,
    };
    setStore((prev) => ({ ...prev, categories: [...prev.categories, newCat] }));
    setSelectedCategoryId(id);
  };

  const updateCategory = (id: string, patch: Partial<PricingCategory>) => {
    setStore((prev) => ({
      ...prev,
      categories: prev.categories.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  };

  const moveCategory = (catId: string, dir: -1 | 1) => {
    const ordered = [...visibleCategories];
    const idx = ordered.findIndex((c) => c.id === catId);
    const swapIdx = idx + dir;
    if (idx === -1 || swapIdx < 0 || swapIdx >= ordered.length) return;
    [ordered[idx], ordered[swapIdx]] = [ordered[swapIdx], ordered[idx]];
    const orderMap = new Map(ordered.map((c, i) => [c.id, i]));
    setStore((prev) => ({
      ...prev,
      categories: prev.categories.map((c) =>
        orderMap.has(c.id) ? { ...c, sortOrder: orderMap.get(c.id)! } : c
      ),
    }));
  };

  /* ---- Package Helpers ---- */
  const handleAddPackage = () => {
    if (!activeCategory) return;
    if (categoryPackages.length >= 3) {
      onToast(pt.maxPackagesHint);
      return;
    }
    const levels: PricingPackageTier[] = ["BASIC", "STANDARD", "PREMIUM"];
    const nextTier =
      levels.find((lvl) => !categoryPackages.some((p) => p.tierLevel === lvl)) ||
      "STANDARD";
    const defaultNames: Record<PricingPackageTier, string> = {
      BASIC: "Basic",
      STANDARD: "Standard",
      PREMIUM: "Premium",
    };

    const newPkg: PricingPackage = {
      id: makeId("pkg"),
      categoryId: activeCategory.id,
      tierLevel: nextTier,
      name: defaultNames[nextTier],
      nameAm: "",
      shortDescription: "",
      shortDescriptionAm: "",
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
      features: [],
      exclusions: "",
      exclusionsAm: "",
      ctaLabel: "Request a Quote",
      sortOrder: categoryPackages.length,
      published: false,
      archived: false,
    };
    setStore((prev) => ({ ...prev, packages: [...prev.packages, newPkg] }));
  };

  const updatePackage = (pkgId: string, patch: Partial<PricingPackage>) => {
    setStore((prev) => ({
      ...prev,
      packages: prev.packages.map((p) => (p.id === pkgId ? { ...p, ...patch } : p)),
    }));
  };

  const movePackage = (pkgId: string, dir: -1 | 1) => {
    const ordered = [...categoryPackages];
    const idx = ordered.findIndex((p) => p.id === pkgId);
    const swapIdx = idx + dir;
    if (idx === -1 || swapIdx < 0 || swapIdx >= ordered.length) return;
    [ordered[idx], ordered[swapIdx]] = [ordered[swapIdx], ordered[idx]];
    const orderMap = new Map(ordered.map((p, i) => [p.id, i]));
    setStore((prev) => ({
      ...prev,
      packages: prev.packages.map((p) =>
        orderMap.has(p.id) ? { ...p, sortOrder: orderMap.get(p.id)! } : p
      ),
    }));
  };

  const handleAddFeature = (pkgId: string) => {
    const text = (newFeatureDrafts[pkgId] || "").trim();
    if (!text) return;
    const pkg = store.packages.find((p) => p.id === pkgId);
    if (!pkg) return;
    const nextFeatures = [
      ...pkg.features,
      { id: makeId("feat"), text, textAm: "", sortOrder: pkg.features.length },
    ];
    updatePackage(pkgId, { features: nextFeatures });
    setNewFeatureDrafts((prev) => ({ ...prev, [pkgId]: "" }));
  };

  const moveFeature = (pkg: PricingPackage, featId: string, dir: -1 | 1) => {
    const ordered = [...pkg.features].sort((a, b) => a.sortOrder - b.sortOrder);
    const idx = ordered.findIndex((f) => f.id === featId);
    const swapIdx = idx + dir;
    if (idx === -1 || swapIdx < 0 || swapIdx >= ordered.length) return;
    [ordered[idx], ordered[swapIdx]] = [ordered[swapIdx], ordered[idx]];
    updatePackage(pkg.id, {
      features: ordered.map((f, i) => ({ ...f, sortOrder: i })),
    });
  };

  /* ---- Add-on Helpers ---- */
  const handleAddAddon = () => {
    const newAddon: PricingAddon = {
      id: makeId("addon"),
      categoryId: null,
      name: "New Optional Add-On",
      nameAm: "",
      description: "",
      descriptionAm: "",
      priceType: "QUOTE",
      amount: null,
      currency: "ETB",
      availability: "AVAILABLE",
      sortOrder: store.addons.length,
      published: false,
      archived: false,
    };
    setStore((prev) => ({ ...prev, addons: [...prev.addons, newAddon] }));
  };

  const updateAddon = (addonId: string, patch: Partial<PricingAddon>) => {
    setStore((prev) => ({
      ...prev,
      addons: prev.addons.map((a) => (a.id === addonId ? { ...a, ...patch } : a)),
    }));
  };

  const moveAddon = (addonId: string, dir: -1 | 1) => {
    const ordered = [...sortedAddons];
    const idx = ordered.findIndex((a) => a.id === addonId);
    const swapIdx = idx + dir;
    if (idx === -1 || swapIdx < 0 || swapIdx >= ordered.length) return;
    [ordered[idx], ordered[swapIdx]] = [ordered[swapIdx], ordered[idx]];
    const orderMap = new Map(ordered.map((a, i) => [a.id, i]));
    setStore((prev) => ({
      ...prev,
      addons: prev.addons.map((a) =>
        orderMap.has(a.id) ? { ...a, sortOrder: orderMap.get(a.id)! } : a
      ),
    }));
  };

  /* ---- FAQ Helpers ---- */
  const handleAddFaq = () => {
    const newFaq: PricingFaq = {
      id: makeId("faq"),
      question: "New pricing question",
      questionAm: "",
      answer: "Enter approved studio policy answer...",
      answerAm: "",
      sortOrder: store.faqs.length,
      published: false,
    };
    setStore((prev) => ({ ...prev, faqs: [...prev.faqs, newFaq] }));
  };

  const updateFaq = (faqId: string, patch: Partial<PricingFaq>) => {
    setStore((prev) => ({
      ...prev,
      faqs: prev.faqs.map((f) => (f.id === faqId ? { ...f, ...patch } : f)),
    }));
  };

  const previewData = useMemo(
    () => toPublicPricingData(store, { includeDraftsForAdminPreview: true }),
    [store]
  );

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <section className={`${cardCls} p-5 sm:p-6`}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#09090b] dark:text-white">
              {pt.heading}
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              {pt.subtitle}
            </p>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={() =>
              void saveAll(
                store,
                "SAVE_PRICING",
                "Pricing & Packages",
                `Updated categories (${visibleCategories.filter((c) => c.published).length} published), packages (${store.packages.filter((p) => p.published && !p.archived).length} published), add-ons (${sortedAddons.filter((a) => a.published).length} published), FAQs (${sortedFaqs.filter((f) => f.published).length} published).`
              )
            }
            className="inline-flex items-center gap-2 rounded-full bg-[#ff4d00] px-5 py-2.5 text-xs font-semibold text-white shadow-[0_8px_20px_-6px_rgba(255,77,0,0.55)] transition-colors hover:bg-[#ff621f] disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{saving ? pt.saving : pt.saveBtn}</span>
          </button>
        </div>

        {/* Sub-navigation Tabs */}
        <div className="mt-5 flex flex-wrap gap-2 border-t border-zinc-200/80 pt-4 dark:border-white/10">
          {(
            [
              { id: "packages", label: pt.tabs.packages, icon: Layers },
              { id: "addons", label: pt.tabs.addons, icon: Sparkles },
              { id: "faqs", label: pt.tabs.faqs, icon: HelpCircle },
              { id: "preview", label: pt.tabs.preview, icon: Eye },
              { id: "history", label: pt.tabs.history, icon: History },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? "bg-[#09090b] text-white dark:bg-white dark:text-[#09090b]"
                    : "border border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-[#ff4d00]/50 dark:border-white/10 dark:bg-[#0b0c10] dark:text-zinc-300"
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {validationError && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs font-medium text-red-700 dark:text-red-300">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{validationError}</span>
          </div>
        )}
      </section>

      {/* SUBTAB 1: CATEGORIES & PACKAGES */}
      {subTab === "packages" && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Categories List */}
          <section className={`${cardCls} p-5 lg:col-span-4`}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-semibold text-[#09090b] dark:text-white">
                {pt.categoriesHeading} ({visibleCategories.length})
              </h3>
              <button
                type="button"
                onClick={handleAddCategory}
                className="inline-flex items-center gap-1 rounded-full bg-[#ff4d00]/12 px-3 py-1.5 text-[11px] font-semibold text-[#ff4d00] hover:bg-[#ff4d00]/20 dark:text-[#ff7b3b]"
              >
                <Plus className="h-3 w-3" aria-hidden="true" />
                <span>{pt.addCategory}</span>
              </button>
            </div>

            <div className="mt-4 space-y-2.5">
              {visibleCategories.map((cat, idx) => {
                const isSelected = cat.id === activeCategory?.id;
                const pkgCount = store.packages.filter(
                  (p) => !p.archived && p.categoryId === cat.id
                ).length;

                return (
                  <div
                    key={cat.id}
                    className={`rounded-xl border p-3 transition-colors ${
                      isSelected
                        ? "border-[#ff4d00] bg-[#ff4d00]/6"
                        : "border-zinc-200/80 bg-[#f8f8fa] dark:border-white/10 dark:bg-[#0b0c10]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedCategoryId(cat.id)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <p className="truncate text-xs font-semibold text-[#09090b] dark:text-white">
                          {cat.name || "Untitled Category"}
                        </p>
                        <p className="mt-0.5 text-[11px] text-zinc-500">
                          {pkgCount} {pt.packagesCount} ·{" "}
                          {cat.published ? pt.published : pt.draft}
                        </p>
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveCategory(cat.id, -1)}
                          aria-label={pt.moveUp}
                          className="rounded-lg p-1 text-zinc-400 hover:text-[#09090b] disabled:opacity-30 dark:hover:text-white"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === visibleCategories.length - 1}
                          onClick={() => moveCategory(cat.id, 1)}
                          aria-label={pt.moveDown}
                          className="rounded-lg p-1 text-zinc-400 hover:text-[#09090b] disabled:opacity-30 dark:hover:text-white"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {archivedCategories.length > 0 && (
              <div className="mt-5 border-t border-zinc-200 pt-4 dark:border-white/10">
                <p className="text-[11px] font-semibold text-zinc-500">
                  {pt.archivedLabel} ({archivedCategories.length})
                </p>
                <div className="mt-2 space-y-1.5">
                  {archivedCategories.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between text-xs text-zinc-500"
                    >
                      <span className="truncate">{c.name}</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateCategory(c.id, { archived: false, published: false })
                        }
                        className="text-[11px] font-semibold text-[#ff4d00] hover:underline"
                      >
                        {pt.restore}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Selected Category Editor & Packages */}
          <section className="space-y-6 lg:col-span-8">
            {activeCategory && (
              <div className={`${cardCls} p-5`}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-display text-sm font-semibold text-[#09090b] dark:text-white">
                    {pt.editCategory}: {activeCategory.name}
                  </h3>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        updateCategory(activeCategory.id, {
                          published: !activeCategory.published,
                        })
                      }
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold ${
                        activeCategory.published
                          ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                          : "bg-zinc-200 text-zinc-700 dark:bg-white/10 dark:text-zinc-300"
                      }`}
                    >
                      {activeCategory.published ? (
                        <Eye className="h-3 w-3" />
                      ) : (
                        <EyeOff className="h-3 w-3" />
                      )}
                      <span>
                        {activeCategory.published ? pt.published : pt.draft}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        updateCategory(activeCategory.id, {
                          archived: true,
                          published: false,
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-full border border-zinc-200 px-3 py-1 text-[11px] font-semibold text-zinc-600 hover:border-red-400 hover:text-red-600 dark:border-white/12 dark:text-zinc-300"
                    >
                      <Archive className="h-3 w-3" />
                      <span>{pt.archive}</span>
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-[11px] font-medium text-zinc-500">
                      {pt.categoryNameEn}
                    </label>
                    <input
                      type="text"
                      value={activeCategory.name}
                      onChange={(e) =>
                        updateCategory(activeCategory.id, { name: e.target.value })
                      }
                      className={`${inputCls} mt-1`}
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium text-zinc-500">
                      {pt.categoryNameAm}
                    </label>
                    <input
                      type="text"
                      value={activeCategory.nameAm || ""}
                      onChange={(e) =>
                        updateCategory(activeCategory.id, { nameAm: e.target.value })
                      }
                      className={`${inputCls} mt-1`}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-medium text-zinc-500">
                      {pt.categoryDesc}
                    </label>
                    <input
                      type="text"
                      value={activeCategory.description}
                      onChange={(e) =>
                        updateCategory(activeCategory.id, {
                          description: e.target.value,
                        })
                      }
                      className={`${inputCls} mt-1`}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Package Tiers inside Selected Category */}
            {activeCategory && (
              <div className={`${cardCls} p-5`}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-sm font-semibold text-[#09090b] dark:text-white">
                      {pt.packagesHeading} ({categoryPackages.length}/3)
                    </h3>
                    <p className="mt-0.5 text-[11px] text-zinc-500">
                      {pt.packagesSubhint}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={categoryPackages.length >= 3}
                    onClick={handleAddPackage}
                    className="inline-flex items-center gap-1 rounded-full bg-[#ff4d00] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#ff621f] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{pt.addPackage}</span>
                  </button>
                </div>

                <div className="mt-5 space-y-5">
                  {categoryPackages.map((pkg, idx) => {
                    const pricePreview = formatEtbDisplay(
                      {
                        priceType: pkg.priceType,
                        amount: pkg.amount,
                        amountMax: pkg.amountMax,
                      },
                      lang
                    );
                    const orderedFeatures = [...pkg.features].sort(
                      (a, b) => a.sortOrder - b.sortOrder
                    );

                    return (
                      <div key={pkg.id} className={`${subCardCls} space-y-4 p-4 sm:p-5`}>
                        {/* Package Header Row */}
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/80 pb-3 dark:border-white/10">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-display text-sm font-semibold text-[#09090b] dark:text-white">
                              {pkg.name || "Untitled Package"}
                            </span>
                            <span className="text-xs font-semibold text-[#ff4d00] tabular-nums dark:text-[#ff7b3b]">
                              · {pricePreview.primary} ({pricePreview.typeBadge})
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => movePackage(pkg.id, -1)}
                              aria-label={pt.moveUp}
                              className="rounded-lg border border-zinc-200 p-1.5 text-zinc-500 hover:text-[#09090b] disabled:opacity-30 dark:border-white/10"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === categoryPackages.length - 1}
                              onClick={() => movePackage(pkg.id, 1)}
                              aria-label={pt.moveDown}
                              className="rounded-lg border border-zinc-200 p-1.5 text-zinc-500 hover:text-[#09090b] disabled:opacity-30 dark:border-white/10"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                updatePackage(pkg.id, {
                                  isMostPopular: !pkg.isMostPopular,
                                })
                              }
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                                pkg.isMostPopular
                                  ? "bg-[#ff4d00] text-white"
                                  : "border border-zinc-200 text-zinc-600 dark:border-white/15 dark:text-zinc-300"
                              }`}
                            >
                              <Star className="h-3 w-3" />
                              <span>{pt.mostPopular}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                updatePackage(pkg.id, {
                                  availability:
                                    pkg.availability === "AVAILABLE"
                                      ? "UNAVAILABLE"
                                      : "AVAILABLE",
                                })
                              }
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                                pkg.availability === "AVAILABLE"
                                  ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                                  : "bg-red-500/12 text-red-600 dark:text-red-300"
                              }`}
                            >
                              {pkg.availability === "AVAILABLE" ? (
                                <CheckCircle2 className="h-3 w-3" />
                              ) : (
                                <Ban className="h-3 w-3" />
                              )}
                              <span>
                                {pkg.availability === "AVAILABLE"
                                  ? pt.available
                                  : pt.unavailable}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                updatePackage(pkg.id, { published: !pkg.published })
                              }
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                                pkg.published
                                  ? "bg-emerald-600 text-white"
                                  : "bg-zinc-200 text-zinc-700 dark:bg-white/10 dark:text-zinc-300"
                              }`}
                            >
                              {pkg.published ? pt.published : pt.draft}
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                updatePackage(pkg.id, {
                                  archived: true,
                                  published: false,
                                })
                              }
                              aria-label={pt.archive}
                              className="rounded-lg border border-zinc-200 p-1.5 text-zinc-500 hover:border-red-400 hover:text-red-600 dark:border-white/10"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Core Name & Price Type Controls */}
                        <div className="grid gap-3 sm:grid-cols-3">
                          <div>
                            <label className="text-[11px] font-medium text-zinc-500">
                              {pt.packageNameEn}
                            </label>
                            <input
                              type="text"
                              value={pkg.name}
                              onChange={(e) =>
                                updatePackage(pkg.id, { name: e.target.value })
                              }
                              className={`${inputCls} mt-1`}
                            />
                          </div>
                          <div>
                            <label className="text-[11px] font-medium text-zinc-500">
                              {pt.packageNameAm}
                            </label>
                            <input
                              type="text"
                              value={pkg.nameAm || ""}
                              onChange={(e) =>
                                updatePackage(pkg.id, { nameAm: e.target.value })
                              }
                              className={`${inputCls} mt-1`}
                            />
                          </div>
                          <div>
                            <label className="text-[11px] font-medium text-zinc-500">
                              {pt.tierLevel}
                            </label>
                            <select
                              value={pkg.tierLevel}
                              onChange={(e) =>
                                updatePackage(pkg.id, {
                                  tierLevel: e.target.value as PricingPackageTier,
                                })
                              }
                              className={`${selectCls} mt-1 w-full`}
                            >
                              <option value="BASIC">Basic</option>
                              <option value="STANDARD">Standard</option>
                              <option value="PREMIUM">Premium</option>
                            </select>
                          </div>
                        </div>

                        {/* ETB Price Presentation Controls */}
                        <div className="grid gap-3 sm:grid-cols-4">
                          <div>
                            <label className="text-[11px] font-medium text-zinc-500">
                              {pt.priceTypeLabel}
                            </label>
                            <select
                              value={pkg.priceType}
                              onChange={(e) =>
                                updatePackage(pkg.id, {
                                  priceType: e.target.value as PricingPriceType,
                                })
                              }
                              className={`${selectCls} mt-1 w-full`}
                            >
                              <option value="QUOTE">{pt.priceTypes.QUOTE}</option>
                              <option value="FIXED">{pt.priceTypes.FIXED}</option>
                              <option value="STARTING_FROM">
                                {pt.priceTypes.STARTING_FROM}
                              </option>
                              <option value="RANGE">{pt.priceTypes.RANGE}</option>
                            </select>
                          </div>

                          {pkg.priceType !== "QUOTE" && (
                            <div>
                              <label className="text-[11px] font-medium text-zinc-500">
                                {pkg.priceType === "RANGE"
                                  ? pt.minEtbLabel
                                  : pt.amountEtbLabel}
                              </label>
                              <input
                                type="number"
                                min={0}
                                step={100}
                                value={pkg.amount ?? ""}
                                onChange={(e) =>
                                  updatePackage(pkg.id, {
                                    amount:
                                      e.target.value === ""
                                        ? null
                                        : Number(e.target.value),
                                  })
                                }
                                placeholder="e.g. 15000"
                                className={`${inputCls} mt-1 tabular-nums`}
                              />
                            </div>
                          )}

                          {pkg.priceType === "RANGE" && (
                            <div>
                              <label className="text-[11px] font-medium text-zinc-500">
                                {pt.maxEtbLabel}
                              </label>
                              <input
                                type="number"
                                min={0}
                                step={100}
                                value={pkg.amountMax ?? ""}
                                onChange={(e) =>
                                  updatePackage(pkg.id, {
                                    amountMax:
                                      e.target.value === ""
                                        ? null
                                        : Number(e.target.value),
                                  })
                                }
                                placeholder="e.g. 25000"
                                className={`${inputCls} mt-1 tabular-nums`}
                              />
                            </div>
                          )}

                          <div>
                            <label className="text-[11px] font-medium text-zinc-500">
                              {pt.ctaLabel}
                            </label>
                            <input
                              type="text"
                              value={pkg.ctaLabel}
                              onChange={(e) =>
                                updatePackage(pkg.id, { ctaLabel: e.target.value })
                              }
                              placeholder="Request a Quote"
                              className={`${inputCls} mt-1`}
                            />
                          </div>
                        </div>

                        <div>
                          <label className="text-[11px] font-medium text-zinc-500">
                            {pt.shortDesc}
                          </label>
                          <input
                            type="text"
                            value={pkg.shortDescription}
                            onChange={(e) =>
                              updatePackage(pkg.id, {
                                shortDescription: e.target.value,
                              })
                            }
                            className={`${inputCls} mt-1`}
                          />
                        </div>

                        {/* Package Specs (FR-PR-08) */}
                        <div className="grid gap-3 sm:grid-cols-3">
                          <input
                            type="text"
                            value={pkg.coverageHours}
                            onChange={(e) =>
                              updatePackage(pkg.id, {
                                coverageHours: e.target.value,
                              })
                            }
                            placeholder={pt.specPlaceholders.hours}
                            className={inputCls}
                          />
                          <input
                            type="text"
                            value={pkg.crewSize}
                            onChange={(e) =>
                              updatePackage(pkg.id, { crewSize: e.target.value })
                            }
                            placeholder={pt.specPlaceholders.crew}
                            className={inputCls}
                          />
                          <input
                            type="text"
                            value={pkg.editedPhotos}
                            onChange={(e) =>
                              updatePackage(pkg.id, { editedPhotos: e.target.value })
                            }
                            placeholder={pt.specPlaceholders.photos}
                            className={inputCls}
                          />
                          <input
                            type="text"
                            value={pkg.videoDuration}
                            onChange={(e) =>
                              updatePackage(pkg.id, {
                                videoDuration: e.target.value,
                              })
                            }
                            placeholder={pt.specPlaceholders.video}
                            className={inputCls}
                          />
                          <input
                            type="text"
                            value={pkg.outputFormats}
                            onChange={(e) =>
                              updatePackage(pkg.id, {
                                outputFormats: e.target.value,
                              })
                            }
                            placeholder={pt.specPlaceholders.formats}
                            className={inputCls}
                          />
                          <input
                            type="text"
                            value={pkg.deliveryTimeframe}
                            onChange={(e) =>
                              updatePackage(pkg.id, {
                                deliveryTimeframe: e.target.value,
                              })
                            }
                            placeholder={pt.specPlaceholders.delivery}
                            className={inputCls}
                          />
                        </div>

                        {/* Included Features List (Add, Edit, Reorder, Delete) */}
                        <div className="rounded-xl border border-zinc-200/70 bg-white p-3.5 dark:border-white/10 dark:bg-[#111216]">
                          <p className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-300">
                            {pt.inclusionsHeading} ({orderedFeatures.length})
                          </p>
                          <div className="mt-2.5 space-y-2">
                            {orderedFeatures.map((feat, fIdx) => (
                              <div key={feat.id} className="flex items-center gap-2">
                                <input
                                  type="text"
                                  value={feat.text}
                                  onChange={(e) =>
                                    updatePackage(pkg.id, {
                                      features: pkg.features.map((f) =>
                                        f.id === feat.id
                                          ? { ...f, text: e.target.value }
                                          : f
                                      ),
                                    })
                                  }
                                  className={inputCls}
                                />
                                <button
                                  type="button"
                                  disabled={fIdx === 0}
                                  onClick={() => moveFeature(pkg, feat.id, -1)}
                                  className="rounded-lg border border-zinc-200 p-1.5 text-zinc-400 hover:text-[#09090b] disabled:opacity-30 dark:border-white/10"
                                >
                                  <ArrowUp className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  disabled={fIdx === orderedFeatures.length - 1}
                                  onClick={() => moveFeature(pkg, feat.id, 1)}
                                  className="rounded-lg border border-zinc-200 p-1.5 text-zinc-400 hover:text-[#09090b] disabled:opacity-30 dark:border-white/10"
                                >
                                  <ArrowDown className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updatePackage(pkg.id, {
                                      features: pkg.features.filter(
                                        (f) => f.id !== feat.id
                                      ),
                                    })
                                  }
                                  className="rounded-lg border border-zinc-200 p-1.5 text-zinc-400 hover:text-red-600 dark:border-white/10"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                            ))}
                          </div>
                          <div className="mt-2.5 flex gap-2">
                            <input
                              type="text"
                              value={newFeatureDrafts[pkg.id] || ""}
                              onChange={(e) =>
                                setNewFeatureDrafts((prev) => ({
                                  ...prev,
                                  [pkg.id]: e.target.value,
                                }))
                              }
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  handleAddFeature(pkg.id);
                                }
                              }}
                              placeholder={pt.addFeaturePlaceholder}
                              className={inputCls}
                            />
                            <button
                              type="button"
                              onClick={() => handleAddFeature(pkg.id)}
                              className="shrink-0 rounded-xl bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-zinc-700 dark:bg-white dark:text-[#09090b]"
                            >
                              {pt.addFeatureBtn}
                            </button>
                          </div>
                        </div>

                        {/* Exclusions / Conditions */}
                        <div>
                          <label className="text-[11px] font-medium text-zinc-500">
                            {pt.exclusionsLabel}
                          </label>
                          <textarea
                            rows={2}
                            value={pkg.exclusions}
                            onChange={(e) =>
                              updatePackage(pkg.id, { exclusions: e.target.value })
                            }
                            placeholder={pt.exclusionsPlaceholder}
                            className={`${inputCls} mt-1`}
                          />
                        </div>
                      </div>
                    );
                  })}

                  {categoryPackages.length === 0 && (
                    <p className="rounded-xl border border-dashed border-zinc-300 p-8 text-center text-xs text-zinc-500 dark:border-white/15">
                      {pt.noPackages}
                    </p>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {/* SUBTAB 2: OPTIONAL ADD-ONS */}
      {subTab === "addons" && (
        <section className={`${cardCls} p-5 sm:p-6`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-sm font-semibold text-[#09090b] dark:text-white">
                {pt.addonsHeading} ({sortedAddons.length})
              </h3>
              <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                {pt.addonsSubhint}
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddAddon}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#ff4d00] px-4 py-2 text-xs font-semibold text-white hover:bg-[#ff621f]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{pt.addAddon}</span>
            </button>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {sortedAddons.map((addon, idx) => (
              <div key={addon.id} className={`${subCardCls} space-y-3 p-4`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveAddon(addon.id, -1)}
                      className="rounded-lg border border-zinc-200 p-1 text-zinc-400 hover:text-[#09090b] disabled:opacity-30 dark:border-white/10"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === sortedAddons.length - 1}
                      onClick={() => moveAddon(addon.id, 1)}
                      className="rounded-lg border border-zinc-200 p-1 text-zinc-400 hover:text-[#09090b] disabled:opacity-30 dark:border-white/10"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateAddon(addon.id, { published: !addon.published })
                      }
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                        addon.published
                          ? "bg-emerald-600 text-white"
                          : "bg-zinc-200 text-zinc-700 dark:bg-white/10 dark:text-zinc-300"
                      }`}
                    >
                      {addon.published ? pt.published : pt.draft}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateAddon(addon.id, {
                          availability:
                            addon.availability === "AVAILABLE"
                              ? "UNAVAILABLE"
                              : "AVAILABLE",
                        })
                      }
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                        addon.availability === "AVAILABLE"
                          ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                          : "bg-red-500/12 text-red-600 dark:text-red-300"
                      }`}
                    >
                      {addon.availability === "AVAILABLE"
                        ? pt.available
                        : pt.unavailable}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      updateAddon(addon.id, { archived: true, published: false })
                    }
                    className="rounded-lg p-1 text-zinc-400 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    value={addon.name}
                    onChange={(e) => updateAddon(addon.id, { name: e.target.value })}
                    placeholder={pt.addonNameEn}
                    className={inputCls}
                  />
                  <input
                    type="text"
                    value={addon.nameAm || ""}
                    onChange={(e) => updateAddon(addon.id, { nameAm: e.target.value })}
                    placeholder={pt.addonNameAm}
                    className={inputCls}
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <select
                    value={addon.categoryId || ""}
                    onChange={(e) =>
                      updateAddon(addon.id, {
                        categoryId: e.target.value || null,
                      })
                    }
                    className={selectCls}
                  >
                    <option value="">{pt.allCategories}</option>
                    {visibleCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>

                  <select
                    value={addon.priceType}
                    onChange={(e) =>
                      updateAddon(addon.id, {
                        priceType: e.target.value as "FIXED" | "STARTING_FROM" | "QUOTE",
                      })
                    }
                    className={selectCls}
                  >
                    <option value="QUOTE">{pt.priceTypes.QUOTE}</option>
                    <option value="FIXED">{pt.priceTypes.FIXED}</option>
                    <option value="STARTING_FROM">
                      {pt.priceTypes.STARTING_FROM}
                    </option>
                  </select>

                  {addon.priceType !== "QUOTE" && (
                    <input
                      type="number"
                      min={0}
                      step={100}
                      value={addon.amount ?? ""}
                      onChange={(e) =>
                        updateAddon(addon.id, {
                          amount:
                            e.target.value === "" ? null : Number(e.target.value),
                        })
                      }
                      placeholder={pt.amountEtbLabel}
                      className={`${inputCls} tabular-nums`}
                    />
                  )}
                </div>

                <textarea
                  rows={2}
                  value={addon.description}
                  onChange={(e) =>
                    updateAddon(addon.id, { description: e.target.value })
                  }
                  placeholder={pt.addonDesc}
                  className={inputCls}
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* SUBTAB 3: FAQs, DISCLAIMER & EFFECTIVE DATE */}
      {subTab === "faqs" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <section className={`${cardCls} space-y-4 p-5 lg:col-span-5`}>
            <h3 className="font-display text-sm font-semibold text-[#09090b] dark:text-white">
              {pt.policyHeading}
            </h3>

            <div>
              <label className="text-[11px] font-medium text-zinc-500">
                {pt.introTitleLabel}
              </label>
              <input
                type="text"
                value={store.settings.introTitle}
                onChange={(e) =>
                  setStore((prev) => ({
                    ...prev,
                    settings: { ...prev.settings, introTitle: e.target.value },
                  }))
                }
                className={`${inputCls} mt-1`}
              />
            </div>

            <div>
              <label className="text-[11px] font-medium text-zinc-500">
                {pt.introSubtitleLabel}
              </label>
              <textarea
                rows={3}
                value={store.settings.introSubtitle}
                onChange={(e) =>
                  setStore((prev) => ({
                    ...prev,
                    settings: { ...prev.settings, introSubtitle: e.target.value },
                  }))
                }
                className={`${inputCls} mt-1`}
              />
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-zinc-200/80 pt-3 dark:border-white/10">
              <span className="text-xs font-medium text-zinc-700 dark:text-zinc-200">
                {pt.showEffectiveDate}
              </span>
              <input
                type="checkbox"
                checked={store.settings.showEffectiveDate}
                onChange={(e) =>
                  setStore((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      showEffectiveDate: e.target.checked,
                    },
                  }))
                }
                className="h-4 w-4 accent-[#ff4d00]"
              />
            </div>

            {store.settings.showEffectiveDate && (
              <div>
                <label className="text-[11px] font-medium text-zinc-500">
                  {pt.effectiveDateLabel}
                </label>
                <input
                  type="date"
                  value={store.settings.effectiveDate}
                  onChange={(e) =>
                    setStore((prev) => ({
                      ...prev,
                      settings: {
                        ...prev.settings,
                        effectiveDate: e.target.value,
                      },
                    }))
                  }
                  className={`${inputCls} mt-1`}
                />
              </div>
            )}

            <div className="flex items-center justify-between gap-3 border-t border-zinc-200/80 pt-3 dark:border-white/10">
              <span className="text-xs font-medium text-zinc-700 dark:text-zinc-200">
                {pt.enableDisclaimer}
              </span>
              <input
                type="checkbox"
                checked={store.settings.disclaimerEnabled}
                onChange={(e) =>
                  setStore((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      disclaimerEnabled: e.target.checked,
                    },
                  }))
                }
                className="h-4 w-4 accent-[#ff4d00]"
              />
            </div>

            <div>
              <label className="text-[11px] font-medium text-zinc-500">
                {pt.disclaimerLabel}
              </label>
              <textarea
                rows={3}
                value={store.settings.disclaimerText}
                onChange={(e) =>
                  setStore((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      disclaimerText: e.target.value,
                    },
                  }))
                }
                className={`${inputCls} mt-1`}
              />
            </div>

            <div>
              <label className="text-[11px] font-medium text-zinc-500">
                {pt.validityNoteLabel}
              </label>
              <input
                type="text"
                value={store.settings.quotationValidityNote}
                onChange={(e) =>
                  setStore((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      quotationValidityNote: e.target.value,
                    },
                  }))
                }
                placeholder="e.g. Written quotes are valid for 14 days."
                className={`${inputCls} mt-1`}
              />
            </div>

            <div>
              <label className="text-[11px] font-medium text-zinc-500">
                {pt.generalTermsLabel}
              </label>
              <textarea
                rows={2}
                value={store.settings.generalTerms}
                onChange={(e) =>
                  setStore((prev) => ({
                    ...prev,
                    settings: { ...prev.settings, generalTerms: e.target.value },
                  }))
                }
                className={`${inputCls} mt-1`}
              />
            </div>
          </section>

          <section className={`${cardCls} p-5 lg:col-span-7`}>
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-display text-sm font-semibold text-[#09090b] dark:text-white">
                {pt.faqsHeading} ({sortedFaqs.length})
              </h3>
              <button
                type="button"
                onClick={handleAddFaq}
                className="inline-flex items-center gap-1 rounded-full bg-[#ff4d00] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#ff621f]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{pt.addFaq}</span>
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {sortedFaqs.map((faq) => (
                <div key={faq.id} className={`${subCardCls} space-y-2.5 p-4`}>
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => updateFaq(faq.id, { published: !faq.published })}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                        faq.published
                          ? "bg-emerald-600 text-white"
                          : "bg-zinc-200 text-zinc-700 dark:bg-white/10 dark:text-zinc-300"
                      }`}
                    >
                      {faq.published ? pt.published : pt.draft}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setStore((prev) => ({
                          ...prev,
                          faqs: prev.faqs.filter((f) => f.id !== faq.id),
                        }))
                      }
                      className="rounded-lg p-1 text-zinc-400 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <input
                    type="text"
                    value={faq.question}
                    onChange={(e) => updateFaq(faq.id, { question: e.target.value })}
                    placeholder={pt.faqQuestion}
                    className={inputCls}
                  />
                  <textarea
                    rows={2}
                    value={faq.answer}
                    onChange={(e) => updateFaq(faq.id, { answer: e.target.value })}
                    placeholder={pt.faqAnswer}
                    className={inputCls}
                  />
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* SUBTAB 4: ADMIN DRAFT PREVIEW BEFORE PUBLISHING (Section 5) */}
      {subTab === "preview" && (
        <section className={`${cardCls} overflow-hidden`}>
          <PricingPageContent overridePricing={previewData} isAdminPreview />
        </section>
      )}

      {/* SUBTAB 5: PRICING CHANGE ACTIVITY LOG (FR-PR-17) */}
      {subTab === "history" && (
        <section className={`${cardCls} p-5 sm:p-6`}>
          <h3 className="font-display text-sm font-semibold text-[#09090b] dark:text-white">
            {pt.historyHeading}
          </h3>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            {pt.historySubtitle}
          </p>

          {store.activityLog.length > 0 ? (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-200 text-zinc-500 dark:border-white/10">
                    <th className="py-2.5 pr-4 font-semibold">{pt.logCols.time}</th>
                    <th className="py-2.5 pr-4 font-semibold">{pt.logCols.user}</th>
                    <th className="py-2.5 pr-4 font-semibold">{pt.logCols.item}</th>
                    <th className="py-2.5 font-semibold">{pt.logCols.summary}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200/70 dark:divide-white/8">
                  {store.activityLog.map((entry) => (
                    <tr key={entry.id}>
                      <td className="whitespace-nowrap py-3 pr-4 text-zinc-500 tabular-nums">
                        {new Date(entry.timestamp).toLocaleString()}
                      </td>
                      <td className="py-3 pr-4 font-medium text-[#09090b] dark:text-white">
                        {entry.userEmail}
                      </td>
                      <td className="py-3 pr-4 text-[#ff4d00] dark:text-[#ff7b3b]">
                        {entry.affectedItem}
                      </td>
                      <td className="py-3 text-zinc-600 dark:text-zinc-300">
                        {entry.summary}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="mt-6 text-xs text-zinc-500">{pt.noHistory}</p>
          )}
        </section>
      )}
    </div>
  );
}
