import type {
  OfferPaymentMethod,
  ProductBoxContentRow,
  ProductImageRecord,
  ProductOffer,
  ProductOfferType,
  ProductSpecificationRow,
  ProductVariant,
  ProductWarrantyDetails,
} from "@gorkhakart/shared";
import { sanitizeText } from "@/lib/sanitize";

export const MAX_IMAGE_COUNT = 10;
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
export const MAX_REVIEW_MEDIA_COUNT = 5;

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
]);

const FORBIDDEN_FILE_EXTENSIONS = /\.(?:svg|html|htm|xhtml|js|mjs|cjs|ts|exe|dll|bat|cmd|sh|ps1|php|py|pl|rb|jsp|asp|aspx)(?:[?#].*)?$/i;

export function serializeJsonLdSafe(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

export function generateProductSlug(name: string, sku?: string): string {
  const base = sanitizeText(name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
  const suffix = sku
    ? "-" +
      sanitizeText(sku)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 24)
    : "";
  return `${base || "product"}${suffix}`;
}

export function validateSafeMediaUrl(
  rawUrl: unknown,
  options?: { mimeType?: unknown; sizeBytes?: unknown; allowPlaceholder?: boolean }
): { valid: boolean; url?: string; error?: string } {
  if (typeof rawUrl !== "string") {
    return { valid: false, error: "Image URL must be a string." };
  }
  const url = rawUrl.trim();
  if (!url || url.length > 2000) {
    return { valid: false, error: "Image URL is required and must be under 2000 characters." };
  }
  if (/[\s<>'"`\\]/.test(url)) {
    return { valid: false, error: "Image URL contains invalid characters." };
  }
  if (/^(?:javascript|vbscript|data|file):/i.test(url)) {
    return { valid: false, error: "Unsafe URL protocol is not permitted." };
  }
  if (url.startsWith("//")) {
    return { valid: false, error: "Protocol-relative URLs are not allowed." };
  }

  const isApprovedLocal =
    url === "/product-placeholder.svg" ||
    (url.startsWith("/") && !url.includes("..") && !FORBIDDEN_FILE_EXTENSIONS.test(url));

  let isValidHttps = false;
  if (url.startsWith("https://")) {
    try {
      const parsed = new URL(url);
      isValidHttps =
        parsed.protocol === "https:" &&
        Boolean(parsed.hostname) &&
        !FORBIDDEN_FILE_EXTENSIONS.test(parsed.pathname);
    } catch {
      isValidHttps = false;
    }
  }

  if (!isApprovedLocal && !isValidHttps) {
    return {
      valid: false,
      error: "Only HTTPS URLs or approved local image paths are accepted (no executable or SVG script uploads).",
    };
  }

  if (options?.mimeType !== undefined && options.mimeType !== null && String(options.mimeType).trim() !== "") {
    const mime = String(options.mimeType).trim().toLowerCase();
    if (!ALLOWED_IMAGE_MIME_TYPES.has(mime)) {
      return { valid: false, error: `Unsupported image MIME type: ${mime}` };
    }
  }

  if (options?.sizeBytes !== undefined && options.sizeBytes !== null && options.sizeBytes !== "") {
    const size = Number(options.sizeBytes);
    if (!Number.isFinite(size) || size <= 0 || size > MAX_IMAGE_SIZE_BYTES) {
      return {
        valid: false,
        error: `Image file size must be between 1 byte and ${Math.round(MAX_IMAGE_SIZE_BYTES / (1024 * 1024))} MB.`,
      };
    }
  }

  return { valid: true, url };
}

export function normalizeAndValidateImages(
  rawImages: unknown,
  fallbackAltPrefix = "Product image"
): { valid: boolean; images: ProductImageRecord[]; urls: string[]; error?: string } {
  if (!Array.isArray(rawImages)) {
    return { valid: true, images: [], urls: [] };
  }
  if (rawImages.length > MAX_IMAGE_COUNT) {
    return { valid: false, images: [], urls: [], error: `Maximum ${MAX_IMAGE_COUNT} images allowed per product.` };
  }

  const normalized: ProductImageRecord[] = [];
  for (let i = 0; i < rawImages.length; i++) {
    const entry = rawImages[i];
    if (typeof entry === "string") {
      const check = validateSafeMediaUrl(entry);
      if (!check.valid || !check.url) {
        return { valid: false, images: [], urls: [], error: check.error };
      }
      normalized.push({
        id: `img-${i + 1}`,
        url: check.url,
        altText: `${sanitizeText(fallbackAltPrefix) || "Product"} view ${i + 1}`,
        sortOrder: i,
        isPrimary: i === 0,
      });
      continue;
    }

    if (!entry || typeof entry !== "object") {
      return { valid: false, images: [], urls: [], error: "Invalid image entry." };
    }

    const obj = entry as Record<string, unknown>;
    const check = validateSafeMediaUrl(obj.url, {
      mimeType: obj.mimeType,
      sizeBytes: obj.sizeBytes,
    });
    if (!check.valid || !check.url) {
      return { valid: false, images: [], urls: [], error: check.error };
    }

    const altText = sanitizeText(obj.altText);
    if (!altText || altText.length < 2) {
      return { valid: false, images: [], urls: [], error: `Alt text is required for image #${i + 1}.` };
    }

    const width = obj.width !== undefined && obj.width !== null ? Number(obj.width) : undefined;
    const height = obj.height !== undefined && obj.height !== null ? Number(obj.height) : undefined;
    if ((width !== undefined && (!Number.isFinite(width) || width <= 0)) || (height !== undefined && (!Number.isFinite(height) || height <= 0))) {
      return { valid: false, images: [], urls: [], error: `Invalid dimensions for image #${i + 1}.` };
    }

    normalized.push({
      id: sanitizeText(obj.id) || `img-${i + 1}`,
      variantId: obj.variantId ? sanitizeText(obj.variantId) : null,
      url: check.url,
      altText: altText.slice(0, 240),
      sortOrder: Number.isFinite(Number(obj.sortOrder)) ? Number(obj.sortOrder) : i,
      width,
      height,
      mimeType: obj.mimeType ? sanitizeText(obj.mimeType) : undefined,
      sizeBytes: obj.sizeBytes ? Number(obj.sizeBytes) : undefined,
      copyrightSource: obj.copyrightSource ? sanitizeText(obj.copyrightSource).slice(0, 200) : undefined,
      isPrimary: Boolean(obj.isPrimary),
    });
  }

  if (normalized.length > 0 && !normalized.some((img) => img.isPrimary)) {
    normalized[0].isPrimary = true;
  }

  return {
    valid: true,
    images: normalized,
    urls: normalized.map((img) => img.url),
  };
}

export function normalizeSku(sku: unknown): string {
  if (typeof sku !== "string") return "";
  return sanitizeText(sku)
    .toUpperCase()
    .replace(/\s+/g, "-")
    .replace(/[^A-Z0-9\-_]/g, "");
}

export function canonicalAttributeSignature(options: Record<string, string>): string {
  return Object.entries(options || {})
    .map(([k, v]) => `${sanitizeText(k).toLowerCase()}=${sanitizeText(v).toLowerCase()}`)
    .sort()
    .join("|");
}

export function validateVariantInput(
  raw: unknown,
  existingProductVariants: ProductVariant[] = [],
  existingVariantId?: string
): { valid: boolean; variant?: ProductVariant; error?: string } {
  if (!raw || typeof raw !== "object") {
    return { valid: false, error: "Variant payload must be an object." };
  }
  const obj = raw as Record<string, unknown>;
  const name = sanitizeText(obj.name);
  const sku = normalizeSku(obj.sku);
  if (!name || name.length > 160) {
    return { valid: false, error: "Variant name is required (max 160 characters)." };
  }
  if (!sku || sku.length < 2 || sku.length > 80) {
    return { valid: false, error: "Variant SKU must contain 2-80 alphanumeric/hyphen characters." };
  }

  const price = Number(obj.price ?? obj.priceNpr);
  if (!Number.isFinite(price) || price <= 0) {
    return { valid: false, error: "Variant price must be a positive number." };
  }

  const compareAtRaw = obj.compareAtPrice ?? obj.compareAtPriceNpr;
  let compareAtPrice: number | undefined = undefined;
  if (compareAtRaw !== undefined && compareAtRaw !== null && compareAtRaw !== "") {
    const cap = Number(compareAtRaw);
    if (!Number.isFinite(cap) || cap <= price) {
      return {
        valid: false,
        error: "Variant compare-at price must be strictly greater than selling price.",
      };
    }
    compareAtPrice = Math.round(cap * 100) / 100;
  }

  const stock = Number(obj.stock ?? 0);
  if (!Number.isSafeInteger(stock) || stock < 0) {
    return { valid: false, error: "Variant stock must be a non-negative whole integer." };
  }

  let imageUrl: string | undefined = undefined;
  if (obj.imageUrl) {
    const imgCheck = validateSafeMediaUrl(obj.imageUrl);
    if (!imgCheck.valid) {
      return { valid: false, error: imgCheck.error };
    }
    imageUrl = imgCheck.url;
  }

  const rawOptions = obj.options && typeof obj.options === "object" ? (obj.options as Record<string, unknown>) : {};
  const options: Record<string, string> = {};
  for (const [k, v] of Object.entries(rawOptions)) {
    const cleanKey = sanitizeText(k);
    const cleanVal = sanitizeText(v);
    if (cleanKey && cleanVal) {
      options[cleanKey] = cleanVal;
    }
  }

  const sig = canonicalAttributeSignature(options);
  if (sig) {
    const dupAttr = existingProductVariants.find(
      (v) =>
        v.id !== existingVariantId &&
        v.isActive !== false &&
        !v.deletedAt &&
        canonicalAttributeSignature(v.options || {}) === sig
    );
    if (dupAttr) {
      return { valid: false, error: `Duplicate variant attribute combination (${sig}).` };
    }
  }

  const dupSku = existingProductVariants.find(
    (v) => v.id !== existingVariantId && v.sku.toUpperCase() === sku
  );
  if (dupSku) {
    return { valid: false, error: `Variant SKU '${sku}' is already in use on this product.` };
  }

  return {
    valid: true,
    variant: {
      id: sanitizeText(obj.id) || `var-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      sku,
      price: Math.round(price * 100) / 100,
      compareAtPrice,
      stock,
      imageId: obj.imageId ? sanitizeText(obj.imageId) : undefined,
      imageUrl,
      isActive: obj.isActive !== undefined ? Boolean(obj.isActive) : true,
      options,
    },
  };
}

export function validateSpecifications(raw: unknown): {
  valid: boolean;
  rows: ProductSpecificationRow[];
  flatSpecs: Record<string, string>;
  error?: string;
} {
  if (!Array.isArray(raw)) {
    return { valid: true, rows: [], flatSpecs: {} };
  }
  const rows: ProductSpecificationRow[] = [];
  const flatSpecs: Record<string, string> = {};
  for (let i = 0; i < raw.length; i++) {
    const r = raw[i];
    if (!r || typeof r !== "object") continue;
    const obj = r as Record<string, unknown>;
    const key = sanitizeText(obj.specificationKey ?? obj.key);
    const val = sanitizeText(obj.specificationValue ?? obj.value);
    const group = sanitizeText(obj.specificationGroup ?? obj.group) || "General";
    if (!key || !val) continue;
    rows.push({
      specificationGroup: group.slice(0, 80),
      specificationKey: key.slice(0, 120),
      specificationValue: val.slice(0, 500),
      sortOrder: Number.isFinite(Number(obj.sortOrder)) ? Number(obj.sortOrder) : i,
    });
    flatSpecs[key] = val;
  }
  return { valid: true, rows, flatSpecs };
}

export function validateBoxContents(raw: unknown): {
  valid: boolean;
  items: ProductBoxContentRow[];
  error?: string;
} {
  if (!Array.isArray(raw)) {
    return { valid: true, items: [] };
  }
  const items: ProductBoxContentRow[] = [];
  for (let i = 0; i < raw.length; i++) {
    const entry = raw[i];
    if (typeof entry === "string") {
      const name = sanitizeText(entry);
      if (name) {
        items.push({ itemName: name.slice(0, 160), quantity: 1, sortOrder: i });
      }
      continue;
    }
    if (!entry || typeof entry !== "object") continue;
    const obj = entry as Record<string, unknown>;
    const itemName = sanitizeText(obj.itemName ?? obj.name);
    if (!itemName) continue;
    const quantity = Number(obj.quantity ?? 1);
    if (!Number.isSafeInteger(quantity) || quantity <= 0 || quantity > 100) {
      return { valid: false, items: [], error: `Invalid quantity for box item '${itemName}'.` };
    }
    items.push({
      itemName: itemName.slice(0, 160),
      quantity,
      sortOrder: Number.isFinite(Number(obj.sortOrder)) ? Number(obj.sortOrder) : i,
    });
  }
  return { valid: true, items };
}

export function validateWarrantyPayload(raw: unknown): {
  valid: boolean;
  warranty?: ProductWarrantyDetails;
  error?: string;
} {
  if (raw === undefined || raw === null) {
    return { valid: true };
  }
  if (typeof raw !== "object") {
    return { valid: false, error: "Warranty payload must be an object." };
  }
  const obj = raw as Record<string, unknown>;
  const provider = sanitizeText(obj.provider);
  const coverage = sanitizeText(obj.coverage);
  const durationMonths = Number(obj.durationMonths ?? 0);

  if (!provider || !coverage) {
    return { valid: false, error: "Warranty provider and coverage are required." };
  }
  if (!Number.isSafeInteger(durationMonths) || durationMonths < 0 || durationMonths > 240) {
    return { valid: false, error: "Warranty duration must be between 0 and 240 months." };
  }

  let documentUrl: string | undefined = undefined;
  if (obj.documentUrl && String(obj.documentUrl).trim()) {
    const rawDoc = String(obj.documentUrl).trim();
    if (!rawDoc.startsWith("https://") && !rawDoc.startsWith("/")) {
      return { valid: false, error: "Warranty document URL must use HTTPS or an approved local path." };
    }
    if (/^(?:javascript|vbscript|data):/i.test(rawDoc) || FORBIDDEN_FILE_EXTENSIONS.test(rawDoc)) {
      return { valid: false, error: "Unsafe warranty document URL." };
    }
    documentUrl = rawDoc.slice(0, 1000);
  }

  return {
    valid: true,
    warranty: {
      durationMonths,
      provider: provider.slice(0, 160),
      coverage: coverage.slice(0, 1000),
      exclusions: obj.exclusions ? sanitizeText(obj.exclusions).slice(0, 1000) : undefined,
      instructions: obj.instructions ? sanitizeText(obj.instructions).slice(0, 1000) : undefined,
      documentUrl,
    },
  };
}

const VALID_PAYMENT_METHODS = new Set<OfferPaymentMethod>([
  "all",
  "cod",
  "esewa",
  "khalti",
  "fonepay",
  "card",
]);
const VALID_OFFER_TYPES = new Set<ProductOfferType>([
  "PERCENT_DISCOUNT",
  "FLAT_DISCOUNT",
  "CASHBACK_PERCENT",
  "CASHBACK_FLAT",
  "INSTANT_DISCOUNT",
]);

export function validateOfferPayload(raw: unknown): {
  valid: boolean;
  offer?: Omit<ProductOffer, "id" | "createdAt" | "updatedAt">;
  error?: string;
} {
  if (!raw || typeof raw !== "object") {
    return { valid: false, error: "Offer payload must be an object." };
  }
  const obj = raw as Record<string, unknown>;
  const productId = sanitizeText(obj.productId);
  const title = sanitizeText(obj.title);
  const paymentMethod = sanitizeText(obj.paymentMethod || "all").toLowerCase() as OfferPaymentMethod;
  const offerType = sanitizeText(obj.offerType || "").toUpperCase() as ProductOfferType;

  if (!productId || !title) {
    return { valid: false, error: "productId and offer title are required." };
  }
  if (!VALID_PAYMENT_METHODS.has(paymentMethod)) {
    return { valid: false, error: "Unsupported payment method for offer." };
  }
  if (!VALID_OFFER_TYPES.has(offerType)) {
    return { valid: false, error: "Invalid offerType." };
  }

  const discountValue = Number(obj.discountValue ?? 0);
  const cashbackValue = Number(obj.cashbackValue ?? 0);
  const minimumOrderNpr = Number(obj.minimumOrderNpr ?? 0);
  const maximumDiscountNpr =
    obj.maximumDiscountNpr !== undefined && obj.maximumDiscountNpr !== null && obj.maximumDiscountNpr !== ""
      ? Number(obj.maximumDiscountNpr)
      : null;

  if (!Number.isFinite(discountValue) || discountValue < 0 || !Number.isFinite(cashbackValue) || cashbackValue < 0) {
    return { valid: false, error: "Discount and cashback values must be non-negative." };
  }
  if (offerType === "PERCENT_DISCOUNT" && discountValue > 95) {
    return { valid: false, error: "Percentage discount cannot exceed 95%." };
  }
  if (offerType === "CASHBACK_PERCENT" && cashbackValue > 50) {
    return { valid: false, error: "Percentage cashback cannot exceed 50%." };
  }
  if (offerType.includes("DISCOUNT") && discountValue <= 0) {
    return { valid: false, error: "Discount offers must specify a positive discountValue." };
  }
  if (offerType.includes("CASHBACK") && cashbackValue <= 0) {
    return { valid: false, error: "Cashback offers must specify a positive cashbackValue." };
  }
  if (!Number.isFinite(minimumOrderNpr) || minimumOrderNpr < 0) {
    return { valid: false, error: "minimumOrderNpr must be non-negative." };
  }
  if (maximumDiscountNpr !== null && (!Number.isFinite(maximumDiscountNpr) || maximumDiscountNpr < 0)) {
    return { valid: false, error: "maximumDiscountNpr must be non-negative." };
  }

  const startsAtDate = new Date(String(obj.startsAt || ""));
  const endsAtDate = new Date(String(obj.endsAt || ""));
  if (Number.isNaN(startsAtDate.getTime()) || Number.isNaN(endsAtDate.getTime())) {
    return { valid: false, error: "Valid ISO startsAt and endsAt dates are required." };
  }
  if (endsAtDate.getTime() <= startsAtDate.getTime()) {
    return { valid: false, error: "Offer endsAt timestamp must be after startsAt." };
  }

  return {
    valid: true,
    offer: {
      productId,
      variantId: obj.variantId ? sanitizeText(obj.variantId) : null,
      title: title.slice(0, 140),
      description: obj.description ? sanitizeText(obj.description).slice(0, 500) : undefined,
      paymentMethod,
      offerType,
      discountValue: Math.round(discountValue * 100) / 100,
      cashbackValue: Math.round(cashbackValue * 100) / 100,
      minimumOrderNpr: Math.round(minimumOrderNpr * 100) / 100,
      maximumDiscountNpr: maximumDiscountNpr !== null ? Math.round(maximumDiscountNpr * 100) / 100 : null,
      startsAt: startsAtDate.toISOString(),
      endsAt: endsAtDate.toISOString(),
      isActive: obj.isActive !== undefined ? Boolean(obj.isActive) : true,
      terms: obj.terms ? sanitizeText(obj.terms).slice(0, 1000) : undefined,
    },
  };
}
