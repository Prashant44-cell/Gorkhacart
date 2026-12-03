export type ProductCareLevel = "STANDARD" | "DELICATE" | "SENSITIVE_HIGH_VALUE";

export interface CartCareProductLike {
  id?: string;
  name?: string;
  category?: string;
  subcategory?: string;
  brand?: string;
  description?: string;
  basePrice?: number;
  warranty?: string;
  specs?: Record<string, unknown>;
  fragile?: boolean;
  isFragile?: boolean;
  sensitive?: boolean;
  isSensitive?: boolean;
  requiresInsurance?: boolean;
  insured?: boolean;
  hubToDoor?: boolean;
  requiresHubToDoor?: boolean;
  careRule?: string;
}

export interface CartCareInputItem {
  id?: string;
  quantity?: number;
  product?: CartCareProductLike;
}

export interface ProductDeliveryCareConfig {
  fragile: boolean;
  insured: boolean;
  hubToDoorRequested: boolean;
  careLevel: ProductCareLevel;
  fragileReason: string | null;
  insuranceReason: string | null;
  hubToDoorReason: string | null;
  summary: string;
}

const FRAGILE_CATEGORIES = [
  "electronics",
  "electronic devices",
  "electronic accessories",
  "handicrafts & art",
  "gifts & souvenirs",
  "watches & accessories",
  "health & beauty",
  "home & kitchen",
  "home decor",
];

const FRAGILE_KEYWORDS = [
  "fragile",
  "delicate",
  "break",
  "glass",
  "crystal",
  "ceramic",
  "porcelain",
  "pottery",
  "terracotta",
  "clay",
  "mirror",
  "statue",
  "singing bowl",
  "thangka",
  "khukuri",
  "knife",
  "blade",
  "sharp",
  "phone",
  "smartphone",
  "laptop",
  "tablet",
  "monitor",
  "television",
  "tv",
  "camera",
  "lens",
  "drone",
  "speaker",
  "headphone",
  "earbud",
  "powerbank",
  "power bank",
  "solar",
  "battery",
  "watch",
  "sunglass",
  "spectacle",
  "perfume",
  "serum",
  "bottle",
  "jar",
  "liquid",
  "honey",
  "ghee",
  "oil",
  "carving",
];

const SENSITIVE_INSURANCE_CATEGORIES = [
  "electronics",
  "electronic devices",
  "watches & accessories",
  "handicrafts & art",
];

const PERISHABLE_SENSITIVE_KEYWORDS = [
  "perishable",
  "fresh",
  "organic",
  "ghee",
  "honey",
  "serum",
  "perfume",
  "temperature",
  "keep cool",
  "sensitive",
  "door transfer",
  "white glove",
];

const INSURANCE_HIGH_VALUE_UNIT_NPR = 2500;
const INSURANCE_HIGH_VALUE_SUBTOTAL_NPR = 5000;
const HUB_TO_DOOR_SUBTOTAL_NPR = 3500;

function readSpecText(specs: Record<string, unknown> | undefined): string {
  if (!specs || typeof specs !== "object") return "";
  return Object.entries(specs)
    .map(([k, v]) => `${k}: ${String(v ?? "")}`)
    .join(" ")
    .toLowerCase();
}

function findSpecBoolean(
  specs: Record<string, unknown> | undefined,
  keys: string[]
): boolean | undefined {
  if (!specs || typeof specs !== "object") return undefined;
  for (const [rawKey, rawVal] of Object.entries(specs)) {
    const key = rawKey.trim().toLowerCase();
    if (!keys.some((k) => key.includes(k))) continue;
    if (typeof rawVal === "boolean") return rawVal;
    const text = String(rawVal ?? "").trim().toLowerCase();
    if (["false", "no", "none", "standard", "not required", "off"].includes(text)) {
      return false;
    }
    if (text.length > 0 && ["true", "yes", "required", "fragile", "delicate", "sensitive", "insured"].some((t) => text.includes(t))) {
      return true;
    }
  }
  return undefined;
}

/**
 * Automatically derives Fragile Handling, Parcel Insurance, and Hub-to-Door Transfer
 * from the products in the cart and their sensitivity/care rules.
 */
export function resolveCartDeliveryCareRules(
  items: CartCareInputItem[] = [],
  overrideSubtotalNpr?: number
): ProductDeliveryCareConfig {
  const safeItems = Array.isArray(items) ? items : [];
  if (safeItems.length === 0) {
    return {
      fragile: false,
      insured: false,
      hubToDoorRequested: false,
      careLevel: "STANDARD",
      fragileReason: null,
      insuranceReason: null,
      hubToDoorReason: null,
      summary: "Standard parcel care",
    };
  }

  let computedSubtotal = 0;
  let fragile = false;
  let insured = false;
  let hubToDoorRequested = false;

  let fragileReason: string | null = null;
  let insuranceReason: string | null = null;
  let hubToDoorReason: string | null = null;

  for (const item of safeItems) {
    const prod = (item?.product && typeof item.product === "object" ? item.product : item) as CartCareProductLike;
    const qty = Math.max(1, Number(item?.quantity) || 1);
    const price = Math.max(0, Number(prod?.basePrice) || 0);
    computedSubtotal += price * qty;

    const specs = (prod?.specs && typeof prod.specs === "object" ? prod.specs : undefined) as
      | Record<string, unknown>
      | undefined;
    const category = String(prod?.category || "").trim().toLowerCase();
    const subcategory = String(prod?.subcategory || "").trim().toLowerCase();
    const careRule = String(prod?.careRule || "").trim().toLowerCase();
    const combinedText = [
      prod?.name,
      prod?.category,
      prod?.subcategory,
      prod?.description,
      prod?.warranty,
      careRule,
      readSpecText(specs),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    // 1. Fragile & sensitive handling check
    const explicitFragile =
      typeof prod?.fragile === "boolean"
        ? prod.fragile
        : typeof prod?.isFragile === "boolean"
          ? prod.isFragile
          : typeof prod?.sensitive === "boolean"
            ? prod.sensitive
            : typeof prod?.isSensitive === "boolean"
              ? prod.isSensitive
              : findSpecBoolean(specs, ["fragile", "sensitive", "handling", "care"]);

    if (explicitFragile === true) {
      fragile = true;
      fragileReason = fragileReason || "Enabled by product care metadata";
    } else if (explicitFragile !== false) {
      const catMatches = FRAGILE_CATEGORIES.some((c) => category.includes(c) || subcategory.includes(c));
      const kwMatch = FRAGILE_KEYWORDS.find((kw) => combinedText.includes(kw));
      if (catMatches || kwMatch) {
        fragile = true;
        fragileReason =
          fragileReason ||
          (kwMatch
            ? `Auto-enabled for ${kwMatch} care rule`
            : `Auto-enabled for ${prod?.category || "sensitive"} category`);
      }
    }

    // 2. Parcel insurance check (explicit metadata, sensitive high-risk category, or item value threshold)
    const explicitInsured =
      typeof prod?.requiresInsurance === "boolean"
        ? prod.requiresInsurance
        : typeof prod?.insured === "boolean"
          ? prod.insured
          : findSpecBoolean(specs, ["insurance", "insured"]);

    if (explicitInsured === true) {
      insured = true;
      insuranceReason = insuranceReason || "Required by product protection specification";
    } else if (explicitInsured !== false) {
      const catSensitive = SENSITIVE_INSURANCE_CATEGORIES.some((c) => category.includes(c));
      if (price >= INSURANCE_HIGH_VALUE_UNIT_NPR) {
        insured = true;
        insuranceReason =
          insuranceReason || `Auto-insured for high-value item (>= NPR ${INSURANCE_HIGH_VALUE_UNIT_NPR.toLocaleString()})`;
      } else if (catSensitive && fragile) {
        insured = true;
        insuranceReason = insuranceReason || `Auto-insured for sensitive ${prod?.category || "item"}`;
      }
    }

    // 3. Hub-to-door protected transfer rule
    const explicitHubToDoor =
      typeof prod?.hubToDoor === "boolean"
        ? prod.hubToDoor
        : typeof prod?.requiresHubToDoor === "boolean"
          ? prod.requiresHubToDoor
          : findSpecBoolean(specs, ["hub-to-door", "hubtodoor", "door transfer", "transfer"]);

    const perishableMatch = PERISHABLE_SENSITIVE_KEYWORDS.find((kw) => combinedText.includes(kw));
    if (explicitHubToDoor === true) {
      hubToDoorRequested = true;
      hubToDoorReason = hubToDoorReason || "Required by product transfer specification";
    } else if (explicitHubToDoor !== false && perishableMatch) {
      hubToDoorRequested = true;
      hubToDoorReason = hubToDoorReason || `Priority door transfer for ${perishableMatch} item`;
    }
  }

  const effectiveSubtotal =
    overrideSubtotalNpr !== undefined && Number.isFinite(overrideSubtotalNpr)
      ? overrideSubtotalNpr
      : computedSubtotal;

  if (!insured && effectiveSubtotal >= INSURANCE_HIGH_VALUE_SUBTOTAL_NPR) {
    insured = true;
    insuranceReason = `Auto-insured for order total >= NPR ${INSURANCE_HIGH_VALUE_SUBTOTAL_NPR.toLocaleString()}`;
  }

  if (!hubToDoorRequested && fragile && (insured || effectiveSubtotal >= HUB_TO_DOOR_SUBTOTAL_NPR)) {
    hubToDoorRequested = true;
    hubToDoorReason = "Auto-enabled for fragile & sensitive parcel final-leg care";
  }

  const careLevel: ProductCareLevel =
    fragile && insured ? "SENSITIVE_HIGH_VALUE" : fragile || insured ? "DELICATE" : "STANDARD";

  const activeLabels = [
    fragile ? "Fragile handling" : null,
    insured ? "Parcel insurance" : null,
    hubToDoorRequested ? "Hub-to-door transfer" : null,
  ].filter(Boolean);

  return {
    fragile,
    insured,
    hubToDoorRequested,
    careLevel,
    fragileReason,
    insuranceReason,
    hubToDoorReason,
    summary:
      activeLabels.length > 0
        ? `Auto-configured: ${activeLabels.join(", ")}`
        : "Standard care applied automatically based on product type",
  };
}
