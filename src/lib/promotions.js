import { DEV_ONE_RUPEE_UNIT, isDevOneRupeePricing } from "./devPricing.js";
import { getOrCreateSiteSettings } from "../models/SiteSettings.js";

/** Normalize admin/API input to an integer 0–100. */
export function clampDiscountPercent(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.min(100, Math.round(n));
}

/** Read active site-wide discount from SiteSettings. */
export async function getSiteDiscountPercent() {
  const settings = await getOrCreateSiteSettings();
  return clampDiscountPercent(settings.siteDiscountPercent);
}

/** Catalog selling price in MongoDB (unchanged during promo). */
export function catalogOriginalPrice(dbPrice) {
  return Number(dbPrice) || 0;
}

/** Offer unit price from catalog DB price + site discount %. */
export function applySiteUnitPrice(dbPrice, percentOff = 0) {
  if (isDevOneRupeePricing()) return DEV_ONE_RUPEE_UNIT;
  const original = catalogOriginalPrice(dbPrice);
  const pct = clampDiscountPercent(percentOff);
  if (!pct) return original;
  return Math.round(original * (1 - pct / 100));
}

/** @deprecated Use applySiteUnitPrice */
export function applyDiwaliUnitPrice(dbPrice, percentOff = 0) {
  return applySiteUnitPrice(dbPrice, percentOff);
}

/**
 * Public API + checkout: `price` = offer, `mrp` = struck-through original.
 * DB product rows stay unchanged.
 */
export function publicPriceFields(dbPrice, dbMrp, percentOff = 0) {
  if (isDevOneRupeePricing()) {
    return { price: DEV_ONE_RUPEE_UNIT, mrp: undefined };
  }
  const original = catalogOriginalPrice(dbPrice);
  const storedMrp = Number(dbMrp) || 0;
  const pct = clampDiscountPercent(percentOff);

  if (!pct) {
    return {
      price: original,
      mrp: storedMrp > original ? storedMrp : undefined,
    };
  }

  const offer = applySiteUnitPrice(dbPrice, pct);
  return {
    price: offer,
    mrp: original,
  };
}
