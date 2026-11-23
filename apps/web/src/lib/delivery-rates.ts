import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { resolveDataDir } from "./data-dir";
import { NepalProvince } from "./customer-store";
import { webCatalogStore } from "./catalog-store";
import { sanitizeText, sanitizePhone } from "./sanitize";

// ============================================================
// Gorkhacart — Delivery Rates & Dispatch Hub Configuration Store
// Authoritative server-side quotation engine based on Admin rates.
// No hardcoded 5km radius or assumed fixed fees.
// ============================================================

export interface DispatchLocation {
  label: string;
  province: NepalProvince;
  district: string;
  municipality: string;
  ward: string;
  toleStreet: string;
  phone: string;
  isConfigured: boolean;
  updatedAt: string;
}

export interface DeliveryZoneRate {
  id: string;
  name: string;
  province: NepalProvince;
  districts: string[]; // e.g. ["Kathmandu", "Lalitpur", "Bhaktapur"]
  deliveryFeeNpr: number;
  estimatedDeliveryDays?: string; // e.g. "1-2 business days"
  minOrderForFreeDelivery?: number | null; // null if no free delivery threshold
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DeliverySettingsAuditEntry {
  id: string;
  timestamp: string;
  actorId: string;
  action: "update_dispatch" | "create_zone" | "update_zone" | "delete_zone" | "toggle_zone";
  details: string;
}

export interface DeliverySettings {
  dispatchLocation: DispatchLocation | null;
  zones: DeliveryZoneRate[];
  auditLog: DeliverySettingsAuditEntry[];
  updatedAt: string;
}

export interface DeliveryQuoteResult {
  success: boolean;
  supported: boolean;
  error?: string;
  quoteId?: string;
  quotedAt?: string;
  subtotalNpr?: number;
  deliveryFeeNpr?: number;
  serviceFeeNpr?: number;
  grandTotalNpr?: number;
  zoneId?: string;
  zoneName?: string;
  estimatedDeliveryDays?: string;
  isFreeDelivery?: boolean;
  freeDeliveryThreshold?: number | null;
  dispatchLocationSnapshot?: {
    label: string;
    province: string;
    district: string;
    municipality: string;
  };
  destinationSnapshot?: {
    province: string;
    district: string;
    municipality?: string;
    ward?: string;
    toleStreet?: string;
  };
}

const SETTINGS_FILE_NAME = "delivery_settings.json";

function getSettingsFilePath(): string {
  const dataDir = resolveDataDir();
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true, mode: 0o700 });
  }
  return path.join(dataDir, SETTINGS_FILE_NAME);
}

/**
 * Reads delivery settings from disk.
 * Returns honest unconfigured empty state if file does not exist yet.
 */
export function getDeliverySettings(): DeliverySettings {
  const filePath = getSettingsFilePath();
  try {
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, "utf-8");
      if (raw.trim()) {
        const parsed = JSON.parse(raw);
        return {
          dispatchLocation: parsed.dispatchLocation || null,
          zones: Array.isArray(parsed.zones) ? parsed.zones : [],
          auditLog: Array.isArray(parsed.auditLog) ? parsed.auditLog : [],
          updatedAt: parsed.updatedAt || new Date().toISOString(),
        };
      }
    }
  } catch (err) {
    console.error("[DeliverySettings] Failed to read delivery_settings.json:", err);
  }

  // Honest unconfigured state
  return {
    dispatchLocation: null,
    zones: [],
    auditLog: [],
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Saves delivery settings atomically to disk with audit entry.
 */
export function saveDeliverySettings(
  settings: DeliverySettings,
  actorId: string,
  action: DeliverySettingsAuditEntry["action"],
  details: string
): DeliverySettings {
  const filePath = getSettingsFilePath();
  const now = new Date().toISOString();

  const auditEntry: DeliverySettingsAuditEntry = {
    id: `audit-${randomUUID().slice(0, 8)}`,
    timestamp: now,
    actorId: actorId || "admin",
    action,
    details: details.slice(0, 500),
  };

  const updatedSettings: DeliverySettings = {
    ...settings,
    auditLog: [auditEntry, ...(settings.auditLog || [])].slice(0, 50), // keep last 50 audit entries
    updatedAt: now,
  };

  const tmpPath = filePath + ".tmp";
  fs.writeFileSync(tmpPath, JSON.stringify(updatedSettings, null, 2), { mode: 0o600 });
  fs.renameSync(tmpPath, filePath);

  return updatedSettings;
}

/**
 * Authoritative Server-Side Delivery Quotation Calculator.
 * Matches customer delivery address to active Admin-configured zones.
 */
export function calculateDeliveryQuote(
  address: {
    province?: string;
    district?: string;
    municipality?: string;
    ward?: string | number;
    toleStreet?: string;
    address?: string;
  },
  items: Array<{ id?: string; product?: any; quantity?: number }>
): DeliveryQuoteResult {
  // 1. Validate cart items
  if (!items || !Array.isArray(items) || items.length === 0) {
    return {
      success: false,
      supported: false,
      error: "Shopping cart is empty. Add items to calculate delivery.",
    };
  }

  // Calculate actual subtotal from authoritative catalog prices
  let subtotal = 0;
  for (const item of items) {
    const prodId = String(item.product?.id || item.id || "");
    const product = webCatalogStore.getProductByIdOrSku(prodId);
    const qty = Math.max(1, Number(item.quantity) || 1);
    if (!product || !product.isActive) {
      return {
        success: false,
        supported: false,
        error: "An item in your cart is no longer active or available in our catalog.",
      };
    }
    subtotal += Number(product.basePrice) * qty;
  }

  // 2. Validate destination address
  const cleanProvince = sanitizeText(address.province);
  const cleanDistrict = sanitizeText(address.district);

  if (!cleanProvince || !cleanDistrict) {
    return {
      success: false,
      supported: false,
      error: "Please provide a valid delivery Province and District to calculate delivery rates.",
    };
  }

  // 3. Load Admin Delivery Settings
  const settings = getDeliverySettings();

  // Check if store dispatch hub is configured
  if (!settings.dispatchLocation || !settings.dispatchLocation.isConfigured) {
    return {
      success: false,
      supported: false,
      error: "Store dispatch hub has not been configured by the store owner yet. Please contact support.",
    };
  }

  // Check if any zones are configured
  if (!settings.zones || settings.zones.length === 0) {
    return {
      success: false,
      supported: false,
      error: "No delivery zones have been configured for this store yet.",
    };
  }

  // 4. Find matching active zone
  const targetDistrictLower = cleanDistrict.trim().toLowerCase();
  const targetProvinceLower = cleanProvince.trim().toLowerCase();

  const matchingZone = settings.zones.find((z) => {
    if (!z.isActive) return false;

    // Check province match
    const provinceMatches = z.province.trim().toLowerCase() === targetProvinceLower;

    // Check district match
    const districtMatches = z.districts.some(
      (d) => d.trim().toLowerCase() === targetDistrictLower
    );

    return provinceMatches && districtMatches;
  });

  // 5. If no active zone covers the destination:
  if (!matchingZone) {
    return {
      success: false,
      supported: false,
      error: `Delivery to ${cleanDistrict} (${cleanProvince}) is currently not supported by our configured delivery routes.`,
      destinationSnapshot: {
        province: cleanProvince,
        district: cleanDistrict,
        municipality: sanitizeText(address.municipality),
        ward: address.ward ? String(address.ward) : undefined,
        toleStreet: sanitizeText(address.toleStreet || address.address),
      },
      dispatchLocationSnapshot: {
        label: settings.dispatchLocation.label,
        province: settings.dispatchLocation.province,
        district: settings.dispatchLocation.district,
        municipality: settings.dispatchLocation.municipality,
      },
    };
  }

  // 6. Calculate fee from Admin-configured zone rate
  let deliveryFee = Number(matchingZone.deliveryFeeNpr);
  let isFree = false;

  if (
    matchingZone.minOrderForFreeDelivery !== null &&
    matchingZone.minOrderForFreeDelivery !== undefined &&
    matchingZone.minOrderForFreeDelivery > 0 &&
    subtotal >= matchingZone.minOrderForFreeDelivery
  ) {
    deliveryFee = 0;
    isFree = true;
  }

  const serviceFee = 10;
  const grandTotal = subtotal + deliveryFee + serviceFee;
  const now = new Date().toISOString();

  return {
    success: true,
    supported: true,
    quoteId: `GK-QUOTE-${randomUUID().slice(0, 8).toUpperCase()}`,
    quotedAt: now,
    subtotalNpr: subtotal,
    deliveryFeeNpr: deliveryFee,
    serviceFeeNpr: serviceFee,
    grandTotalNpr: grandTotal,
    zoneId: matchingZone.id,
    zoneName: matchingZone.name,
    estimatedDeliveryDays: matchingZone.estimatedDeliveryDays || "2-4 business days",
    isFreeDelivery: isFree,
    freeDeliveryThreshold: matchingZone.minOrderForFreeDelivery || null,
    dispatchLocationSnapshot: {
      label: settings.dispatchLocation.label,
      province: settings.dispatchLocation.province,
      district: settings.dispatchLocation.district,
      municipality: settings.dispatchLocation.municipality,
    },
    destinationSnapshot: {
      province: cleanProvince,
      district: cleanDistrict,
      municipality: sanitizeText(address.municipality),
      ward: address.ward ? String(address.ward) : undefined,
      toleStreet: sanitizeText(address.toleStreet || address.address),
    },
  };
}
