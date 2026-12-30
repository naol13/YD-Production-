import { describe, expect, it } from "vitest";
import {
  formatEtbDisplay,
  getDefaultPricingStore,
  toPublicPricingData,
  validatePricingStoreForPublish,
} from "../pricing";

describe("YD Creative Hub — ETB Pricing & Packages", () => {
  it("formats Fixed, Starting From, Range, and Quote options in ETB", () => {
    expect(formatEtbDisplay({ priceType: "FIXED", amount: 15000 }, "en")).toEqual({
      primary: "ETB 15,000",
      typeBadge: "Fixed Price",
    });

    expect(
      formatEtbDisplay({ priceType: "STARTING_FROM", amount: 12000 }, "en")
    ).toEqual({
      primary: "ETB 12,000",
      typeBadge: "Starting From",
    });

    expect(
      formatEtbDisplay({ priceType: "RANGE", amount: 18000, amountMax: 30000 }, "en")
    ).toEqual({
      primary: "ETB 18,000 – 30,000",
      typeBadge: "Price Range",
    });

    expect(formatEtbDisplay({ priceType: "QUOTE", amount: null }, "en")).toEqual({
      primary: "Request a Quote",
      typeBadge: "Custom Quotation",
    });
  });

  it("never defaults to Most Popular automatically or publishes unconfirmed prices", () => {
    const defaults = getDefaultPricingStore();
    expect(defaults.settings.currency).toBe("ETB");
    expect(defaults.packages.some((p) => p.isMostPopular)).toBe(false);
    expect(defaults.packages.every((p) => p.priceType === "QUOTE")).toBe(true);
    expect(defaults.addons.every((a) => !a.published)).toBe(true);
  });

  it("validates required commercial fields before publishing (FR-PR-16)", () => {
    const store = getDefaultPricingStore();
    store.packages[0] = {
      ...store.packages[0],
      priceType: "FIXED",
      amount: 0,
      published: true,
    };
    const errors = validatePricingStoreForPublish(store);
    expect(errors.length).toBeGreaterThan(0);

    store.packages[0].priceType = "RANGE";
    store.packages[0].amount = 20000;
    store.packages[0].amountMax = 15000;
    expect(validatePricingStoreForPublish(store).length).toBeGreaterThan(0);

    store.packages[0].amountMax = 28000;
    expect(validatePricingStoreForPublish(store)).toEqual([]);
  });

  it("hides unpublished, archived, and temporarily unavailable offers publicly (FR-PR-18, FR-PR-20)", () => {
    const store = getDefaultPricingStore();
    store.packages[0].availability = "UNAVAILABLE";
    store.packages[1].published = false;
    const pub = toPublicPricingData(store);

    expect(pub.packages.some((p) => p.id === store.packages[0].id)).toBe(false);
    expect(pub.packages.some((p) => p.id === store.packages[1].id)).toBe(false);
    expect(pub.addons.length).toBe(0);
  });
});
