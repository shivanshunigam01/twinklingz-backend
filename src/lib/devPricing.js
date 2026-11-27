/** ₹1 catalog/checkout pricing for local payment testing — never enable on production VPS. */
export function isDevOneRupeePricing() {
  return String(process.env.DEV_ONE_RUPEE_CHECKOUT || "")
    .trim()
    .toLowerCase() === "true";
}

export const DEV_ONE_RUPEE_UNIT = 1;