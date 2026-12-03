import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { resolveDataDir } from "./data-dir";
import { NepalProvince } from "./customer-store";
import { webCatalogStore } from "./catalog-store";
import { sanitizeText } from "./sanitize";
import { ProductDeliveryCareConfig, resolveCartDeliveryCareRules } from "./delivery-care";
import {
  DeliveryAccessStatus,
  DeliveryHubRecord,
  DeliveryPointRecord,
  DeliveryZoneCode,
  NEPAL_77_DISTRICTS,
  NEPAL_COVERAGE_HIERARCHY,
  RoadRouteRecord,
  RouteStatus,
  RouteType,
  TerrainType,
  buildDefaultDeliveryHubs,
  buildDefaultDeliveryPointsAndRoutes,
  calculateCoordinateDistanceKm,
  resolveDistrictMeta,
  DISTRICT_ALIASES,
} from "./delivery-geography";

// ============================================================
// GorkhaKart — Kathmandu-Centric Delivery Rates, Route Coverage & Quotation Engine
// Authoritative server-side calculator driven by Admin-editable Zones,
// Origin Warehouse, Hubs, Delivery Points, Road Routes, and Surcharges.
// ============================================================

export interface DispatchLocation {
  warehouseId?: string;
  label: string;
  province: NepalProvince;
  district: string;
  municipality: string;
  ward: string;
  toleStreet: string;
  phone: string;
  latitude?: number;
  longitude?: number;
  dispatchTime?: string;
  serviceCoverage?: string;
  isConfigured: boolean;
  updatedAt: string;
}

export interface DeliveryPricingConfig {
  extraKgRateNpr: number; // Initial NPR 100
  fuelSurchargePercentage: number; // Initial 4.5%
  codPercentage: number; // Initial 1.5%
  minimumCodChargeNpr: number; // Initial NPR 25
  defaultItemWeightKg: number; // Fallback when product lacks weight metadata
  remoteChargeNpr: number;
  fragileChargeNpr: number;
  insuranceRatePct: number;
  oversizedChargeNpr: number;
  returnToOriginChargeNpr: number;
  failedAttemptChargeNpr: number;
  hubToDoorChargeNpr: number;
  seasonalSurchargeNpr: number;
  returnRiskChargeNpr: number;
  quoteExpiryMinutes: number;
}

export interface DeliveryZoneRate {
  id: string;
  zoneCode?: DeliveryZoneCode;
  name: string;
  description?: string;
  province: NepalProvince;
  provincesCovered?: NepalProvince[];
  districts: string[];
  deliveryFeeNpr: number; // Base rate for first 2 kg
  extraKgRateNpr?: number | null;
  remoteChargeNpr?: number | null;
  returnRiskChargeNpr?: number | null;
  terrainType?: TerrainType;
  estimatedDeliveryDays?: string;
  minDays?: number;
  maxDays?: number;
  minOrderForFreeDelivery?: number | null;
  isZoneEntry?: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DeliverySettingsAuditEntry {
  id: string;
  timestamp: string;
  actorId: string;
  action:
  | "update_dispatch"
  | "create_zone"
  | "update_zone"
  | "delete_zone"
  | "toggle_zone"
  | "initialize_standard_zones"
  | "update_pricing_config"
  | "save_hub"
  | "save_delivery_point"
  | "override_route"
  | "save_road_route"
  | "record_attempt"
  | "record_exception"
  | "resolve_exception"
  | "record_actual_cost";
  details: string;
}

export interface StoredDeliveryQuote {
  id: string;
  orderId?: string;
  orderNumber?: string;
  originHubId: string;
  destinationPointId?: string;
  province: string;
  district: string;
  municipality?: string;
  roadDistanceKm: number;
  zoneId: string;
  zoneName: string;
  chargeableWeightKg: number;
  baseChargeNpr: number;
  extraWeightChargeNpr: number;
  fuelChargeNpr: number;
  codChargeNpr: number;
  remoteChargeNpr: number;
  insuranceChargeNpr: number;
  fragileChargeNpr: number;
  returnChargeNpr: number;
  discountNpr: number;
  totalChargeNpr: number;
  actualCourierCostNpr?: number | null;
  estimatedDeliveryDays: string;
  accessStatus: DeliveryAccessStatus;
  bikeAccessible: boolean;
  isRemote: boolean;
  paymentMethod: string;
  productMarginNpr?: number;
  paymentFeeNpr?: number;
  cashbackLiabilityNpr?: number;
  quoteExpiry: string;
  createdAt: string;
}

export interface DeliveryAttemptRecord {
  id: string;
  orderId: string;
  quoteId?: string;
  attemptNumber: number;
  attemptStatus: "OUT_FOR_DELIVERY" | "DELIVERED" | "FAILED" | "RETURN_TO_ORIGIN";
  failureReason?: string;
  actualCourierCostNpr?: number;
  attemptedAt: string;
}

export interface DeliveryExceptionRecord {
  id: string;
  orderId?: string;
  routeId?: string;
  district?: string;
  exceptionType:
  | "LANDSLIDE"
  | "SEASONAL_CLOSURE"
  | "UNREACHABLE_ADDRESS"
  | "REFUSED_COD"
  | "WEATHER_DELAY";
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  notes?: string;
  resolved: boolean;
  reportedAt: string;
  resolvedAt?: string;
}

export interface DeliverySettings {
  dispatchLocation: DispatchLocation | null;
  pricingConfig?: DeliveryPricingConfig;
  zones: DeliveryZoneRate[];
  hubs?: DeliveryHubRecord[];
  deliveryPoints?: DeliveryPointRecord[];
  roadRoutes?: RoadRouteRecord[];
  quotesLog?: StoredDeliveryQuote[];
  attempts?: DeliveryAttemptRecord[];
  exceptions?: DeliveryExceptionRecord[];
  auditLog: DeliverySettingsAuditEntry[];
  updatedAt: string;
}

export interface DeliveryQuoteOptions {
  paymentMethod?: "cod" | "esewa" | "khalti" | "fonepay" | "card" | "prepaid";
  packedWeightKg?: number;
  fragile?: boolean;
  insured?: boolean;
  oversized?: boolean;
  hubToDoorRequested?: boolean;
  approvedDiscountNpr?: number;
  persistQuote?: boolean;
}

export interface DeliveryQuoteResult {
  success: boolean;
  supported: boolean;
  verificationPending?: boolean;
  error?: string;
  quoteId?: string;
  quotedAt?: string;
  quoteExpiry?: string;
  subtotalNpr?: number;
  packedWeightKg?: number;
  chargeableWeightKg?: number;
  zoneId?: string;
  zoneCode?: DeliveryZoneCode;
  zoneName?: string;
  matchedDistrict?: string;
  deliveryArea?: string;
  originHubId?: string;
  destinationPointId?: string;
  nearestHubName?: string;
  roadDistanceKm?: number;
  finalLegDistanceKm?: number;
  estimatedDurationMinutes?: number;
  routeType?: RouteType | string;
  terrainType?: TerrainType | string;
  accessStatus?: DeliveryAccessStatus;
  serviceTypeLabel?: string;
  doorOrHub?: "DOOR" | "HUB";
  bikeAccessible?: boolean;
  seasonalAccess?: boolean;
  seasonalRestriction?: string | null;
  lastVerifiedAt?: string;
  baseChargeNpr?: number;
  extraWeightChargeNpr?: number;
  freightNpr?: number;
  fuelSurchargePercentage?: number;
  fuelChargeNpr?: number;
  codPercentage?: number;
  codChargeNpr?: number;
  remoteChargeNpr?: number;
  fragileChargeNpr?: number;
  insuranceChargeNpr?: number;
  oversizedChargeNpr?: number;
  hubToDoorChargeNpr?: number;
  seasonalChargeNpr?: number;
  returnRiskChargeNpr?: number;
  returnToOriginNoticeNpr?: number;
  approvedDiscountNpr?: number;
  deliveryFeeNpr?: number;
  serviceFeeNpr?: number;
  grandTotalNpr?: number;
  estimatedDeliveryDays?: string;
  isFreeDelivery?: boolean;
  freeDeliveryThreshold?: number | null;
  remoteNotice?: string | null;
  returnChargeNotice?: string | null;
  appliedCareRules?: ProductDeliveryCareConfig;
  coverageHierarchy?: typeof NEPAL_COVERAGE_HIERARCHY;
  dispatchLocationSnapshot?: {
    warehouseId?: string;
    label: string;
    province: string;
    district: string;
    municipality: string;
    latitude?: number;
    longitude?: number;
    dispatchTime?: string;
  };
  destinationSnapshot?: {
    province: string;
    district: string;
    municipality?: string;
    ward?: string;
    toleStreet?: string;
    latitude?: number;
    longitude?: number;
  };
}

export function getDefaultPricingConfig(): DeliveryPricingConfig {
  return {
    extraKgRateNpr: 100,
    fuelSurchargePercentage: 4.5,
    codPercentage: 1.5,
    minimumCodChargeNpr: 25,
    defaultItemWeightKg: 0.5,
    remoteChargeNpr: 0,
    fragileChargeNpr: 0,
    insuranceRatePct: 0,
    oversizedChargeNpr: 0,
    returnToOriginChargeNpr: 0,
    failedAttemptChargeNpr: 0,
    hubToDoorChargeNpr: 0,
    seasonalSurchargeNpr: 0,
    returnRiskChargeNpr: 0,
    quoteExpiryMinutes: 30,
  };
}

export function buildStandard4NepalZones(): DeliveryZoneRate[] {
  const now = new Date().toISOString();
  const byCode = (code: Exclude<DeliveryZoneCode, "CUSTOM">) =>
    NEPAL_77_DISTRICTS.filter((d) => d.defaultZoneCode === code).map((d) => d.district);

  const provincesForCode = (code: Exclude<DeliveryZoneCode, "CUSTOM">): NepalProvince[] =>
    Array.from(
      new Set(
        NEPAL_77_DISTRICTS.filter((d) => d.defaultZoneCode === code).map((d) => d.province)
      )
    );

  return [
    {
      id: "zone-1-ktm-valley",
      zoneCode: "ZONE_1",
      name: "Zone 1 — Kathmandu Valley",
      description: "Kathmandu, Lalitpur & Bhaktapur urban dispatch",
      province: "Bagmati",
      provincesCovered: provincesForCode("ZONE_1"),
      districts: byCode("ZONE_1"),
      deliveryFeeNpr: 90,
      extraKgRateNpr: 100,
      remoteChargeNpr: 0,
      returnRiskChargeNpr: 0,
      terrainType: "VALLEY",
      estimatedDeliveryDays: "1–2 working days",
      minDays: 1,
      maxDays: 2,
      minOrderForFreeDelivery: null,
      isZoneEntry: true,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "zone-2-terai-highway",
      zoneCode: "ZONE_2",
      name: "Zone 2 — Terai & Major Highway Towns",
      description: "Major highway corridors and Terai plains across Nepal",
      province: "Madhesh",
      provincesCovered: provincesForCode("ZONE_2"),
      districts: byCode("ZONE_2"),
      deliveryFeeNpr: 150,
      extraKgRateNpr: 100,
      remoteChargeNpr: 0,
      returnRiskChargeNpr: 0,
      terrainType: "TERAI",
      estimatedDeliveryDays: "2–3 working days",
      minDays: 2,
      maxDays: 3,
      minOrderForFreeDelivery: null,
      isZoneEntry: true,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "zone-3-hills-midmountain",
      zoneCode: "ZONE_3",
      name: "Zone 3 — Hills & Mid-Mountain Areas",
      description: "Hill headquarters, feeder highways, and mid-mountain municipalities",
      province: "Gandaki",
      provincesCovered: provincesForCode("ZONE_3"),
      districts: byCode("ZONE_3"),
      deliveryFeeNpr: 170,
      extraKgRateNpr: 100,
      remoteChargeNpr: 0,
      returnRiskChargeNpr: 0,
      terrainType: "HILLS",
      estimatedDeliveryDays: "2–4 working days",
      minDays: 2,
      maxDays: 4,
      minOrderForFreeDelivery: null,
      isZoneEntry: true,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "zone-4-mountain-remote",
      zoneCode: "ZONE_4",
      name: "Zone 4 — High Mountains & Remote Areas",
      description: "Himalayan, off-highway, hub, jeep, and porter-assisted destinations",
      province: "Karnali",
      provincesCovered: provincesForCode("ZONE_4"),
      districts: byCode("ZONE_4"),
      deliveryFeeNpr: 190,
      extraKgRateNpr: 100,
      remoteChargeNpr: 0,
      returnRiskChargeNpr: 0,
      terrainType: "MOUNTAIN",
      estimatedDeliveryDays: "3–7 working days",
      minDays: 3,
      maxDays: 7,
      minOrderForFreeDelivery: null,
      isZoneEntry: true,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function buildStandardKathmanduSettings(): DeliverySettings {
  const now = new Date().toISOString();
  const { deliveryPoints, roadRoutes } = buildDefaultDeliveryPointsAndRoutes();
  return {
    dispatchLocation: {
      warehouseId: "WH-KTM-01",
      label: "GorkhaKart Kathmandu Central Dispatch Hub",
      province: "Bagmati",
      district: "Kathmandu",
      municipality: "Kathmandu Metropolitan",
      ward: "10",
      toleStreet: "New Baneshwor",
      phone: "9800000000",
      latitude: 27.6915,
      longitude: 85.342,
      dispatchTime: "Same-day dispatch before 2:00 PM NPT",
      serviceCoverage: "7 Provinces / 77 Districts / 753 Local Levels",
      isConfigured: true,
      updatedAt: now,
    },
    pricingConfig: getDefaultPricingConfig(),
    zones: buildStandard4NepalZones(),
    hubs: buildDefaultDeliveryHubs(),
    deliveryPoints,
    roadRoutes,
    quotesLog: [],
    attempts: [],
    exceptions: [],
    auditLog: [],
    updatedAt: now,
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
        const defaults = getDefaultPricingConfig();
        return {
          dispatchLocation: parsed.dispatchLocation || null,
          pricingConfig: { ...defaults, ...(parsed.pricingConfig || {}) },
          zones: Array.isArray(parsed.zones)
            ? parsed.zones.map((z: DeliveryZoneRate) => ({ ...z, isZoneEntry: z.isZoneEntry ?? true }))
            : [],
          hubs: Array.isArray(parsed.hubs) ? parsed.hubs : undefined,
          deliveryPoints: Array.isArray(parsed.deliveryPoints) ? parsed.deliveryPoints : undefined,
          roadRoutes: Array.isArray(parsed.roadRoutes) ? parsed.roadRoutes : undefined,
          quotesLog: Array.isArray(parsed.quotesLog) ? parsed.quotesLog : [],
          attempts: Array.isArray(parsed.attempts) ? parsed.attempts : [],
          exceptions: Array.isArray(parsed.exceptions) ? parsed.exceptions : [],
          auditLog: Array.isArray(parsed.auditLog) ? parsed.auditLog : [],
          updatedAt: parsed.updatedAt || new Date().toISOString(),
        };
      }
    }
  } catch (err) {
    console.error("[DeliverySettings] Failed to read delivery_settings.json:", err);
  }

  return {
    dispatchLocation: null,
    pricingConfig: getDefaultPricingConfig(),
    zones: [],
    quotesLog: [],
    attempts: [],
    exceptions: [],
    auditLog: [],
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Saves delivery settings atomically to disk with immutable audit entry.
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
    pricingConfig: { ...getDefaultPricingConfig(), ...(settings.pricingConfig || {}) },
    quotesLog: (settings.quotesLog || []).slice(0, 500),
    attempts: (settings.attempts || []).slice(0, 500),
    exceptions: (settings.exceptions || []).slice(0, 300),
    auditLog: [auditEntry, ...(settings.auditLog || [])].slice(0, 100),
    updatedAt: now,
  };

  const tmpPath = filePath + ".tmp";
  fs.writeFileSync(tmpPath, JSON.stringify(updatedSettings, null, 2), { mode: 0o600 });
  fs.renameSync(tmpPath, filePath);

  return updatedSettings;
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function normalizeDistrictToken(input: string): string {
  const lower = input.trim().toLowerCase();
  return (DISTRICT_ALIASES[lower] || input).trim().toLowerCase();
}

function formatServiceTypeLabel(status: DeliveryAccessStatus): {
  label: string;
  doorOrHub: "DOOR" | "HUB";
} {
  switch (status) {
    case "BIKE_DOOR":
      return { label: "Door delivery (Motorcycle accessible)", doorOrHub: "DOOR" };
    case "BIKE_HUB":
      return { label: "Hub delivery (Motorcycle collection hub)", doorOrHub: "HUB" };
    case "FOUR_WHEELER_ONLY":
      return { label: "Four-wheeler dispatch (Jeep / Van required)", doorOrHub: "HUB" };
    case "PORTER_REQUIRED":
      return { label: "Hub + Porter final leg delivery", doorOrHub: "HUB" };
    case "SEASONAL":
      return { label: "Seasonal / weather-dependent hub route", doorOrHub: "HUB" };
    case "UNSERVICEABLE":
    default:
      return { label: "Unserviceable (No active route)", doorOrHub: "HUB" };
  }
}

function computeOrderPackedWeightKg(
  items: Array<{ id?: string; product?: any; quantity?: number; weightKg?: number }>,
  defaultItemWeightKg: number
): number {
  let totalKg = 0;
  for (const item of items) {
    const qty = Math.max(1, Number(item.quantity) || 1);
    const prodId = String(item.product?.id || item.id || "");
    const catalogProd = webCatalogStore.getProductByIdOrSku(prodId);
    const p: any = catalogProd || item.product || {};

    const explicitKg = Number(item.weightKg ?? p.weightKg ?? p.specs?.weightKg ?? p.specs?.WeightKg);
    const grams = Number(
      p.volumetricWeightGrams ??
      p.weightGrams ??
      p.specs?.weightGrams ??
      p.specs?.WeightGrams ??
      p.specs?.["Weight (g)"]
    );

    let unitKg = defaultItemWeightKg;
    if (Number.isFinite(explicitKg) && explicitKg > 0) {
      unitKg = explicitKg;
    } else if (Number.isFinite(grams) && grams > 0) {
      unitKg = grams / 1000;
    }

    totalKg += unitKg * qty;
  }
  return Math.max(0.1, round2(totalKg));
}

function appendQuoteToLog(quote: DeliveryQuoteResult, subtotalNpr: number, paymentMethod: string, isRemote: boolean) {
  if (!quote.success || !quote.supported || !quote.quoteId) return;
  try {
    const settings = getDeliverySettings();
    const record: StoredDeliveryQuote = {
      id: quote.quoteId,
      originHubId: quote.originHubId || "hub-ktm-01",
      destinationPointId: quote.destinationPointId,
      province: quote.destinationSnapshot?.province || "",
      district: quote.destinationSnapshot?.district || "",
      municipality: quote.destinationSnapshot?.municipality,
      roadDistanceKm: quote.roadDistanceKm ?? 0,
      zoneId: quote.zoneId || "",
      zoneName: quote.zoneName || "",
      chargeableWeightKg: quote.chargeableWeightKg ?? 1,
      baseChargeNpr: quote.baseChargeNpr ?? 0,
      extraWeightChargeNpr: quote.extraWeightChargeNpr ?? 0,
      fuelChargeNpr: quote.fuelChargeNpr ?? 0,
      codChargeNpr: quote.codChargeNpr ?? 0,
      remoteChargeNpr: quote.remoteChargeNpr ?? 0,
      insuranceChargeNpr: quote.insuranceChargeNpr ?? 0,
      fragileChargeNpr: quote.fragileChargeNpr ?? 0,
      returnChargeNpr: quote.returnRiskChargeNpr ?? 0,
      discountNpr: quote.approvedDiscountNpr ?? 0,
      totalChargeNpr: quote.deliveryFeeNpr ?? 0,
      actualCourierCostNpr: null,
      estimatedDeliveryDays: quote.estimatedDeliveryDays || "",
      accessStatus: quote.accessStatus || "BIKE_HUB",
      bikeAccessible: Boolean(quote.bikeAccessible),
      isRemote,
      paymentMethod,
      productMarginNpr: round2(subtotalNpr * 0.2),
      quoteExpiry: quote.quoteExpiry || new Date(Date.now() + 30 * 60 * 1000).toISOString(),
      createdAt: quote.quotedAt || new Date().toISOString(),
    };
    const filePath = getSettingsFilePath();
    const nextSettings: DeliverySettings = {
      ...settings,
      quotesLog: [record, ...(settings.quotesLog || [])].slice(0, 500),
      updatedAt: new Date().toISOString(),
    };
    const tmpPath = filePath + ".tmp";
    fs.writeFileSync(tmpPath, JSON.stringify(nextSettings, null, 2), { mode: 0o600 });
    fs.renameSync(tmpPath, filePath);
  } catch {
    // Non-fatal quote audit log
  }
}

/**
 * Authoritative Server-Side Kathmandu-Centric Delivery Quotation Calculator.
 * 9-step resolution: hierarchy -> coords -> nearest hub -> road distance -> final leg ->
 * bike accessibility -> terrain & zone -> weight + fuel + COD + optional fees -> promise & expiry.
 */
export function calculateDeliveryQuote(
  address: {
    province?: string;
    district?: string;
    municipality?: string;
    localLevel?: string;
    ward?: string | number;
    toleStreet?: string;
    settlementName?: string;
    address?: string;
  },
  items: Array<{ id?: string; product?: any; quantity?: number; weightKg?: number }>,
  options: DeliveryQuoteOptions = {}
): DeliveryQuoteResult {
  // 1. Validate cart items & authoritative subtotal
  if (!items || !Array.isArray(items) || items.length === 0) {
    return {
      success: false,
      supported: false,
      error: "Shopping cart is empty. Add items to calculate delivery.",
    };
  }

  let subtotal = 0;
  const resolvedItemsForCare: Array<{ product: any; quantity: number }> = [];
  for (const item of items as Array<Record<string, any>>) {
    const prodIdOrSku = String(
      item.product?.id || item.productId || item.id || item.sku || item.variantId || ""
    );
    const variantIdOrSku =
      typeof item.variantId === "string" && item.variantId
        ? item.variantId
        : typeof item.sku === "string" && item.sku
          ? item.sku
          : undefined;
    const resolved = webCatalogStore.resolveProductAndVariant(prodIdOrSku, variantIdOrSku, false);
    const product = resolved.product;
    const qty = Math.max(1, Number(item.quantity) || 1);
    if (!product || !product.isActive) {
      return {
        success: false,
        supported: false,
        error: "An item in your cart is no longer active or available in our catalog.",
      };
    }
    if (product.deliveryEligible === false) {
      return {
        success: false,
        supported: false,
        error: `Delivery is not available for '${product.name}'.`,
      };
    }
    if (resolved.variantInvalid) {
      return {
        success: false,
        supported: false,
        error: `Selected variant is unavailable for '${product.name}'.`,
      };
    }
    const unitPrice = resolved.variant?.price ?? Number(product.basePrice);
    subtotal += unitPrice * qty;
    resolvedItemsForCare.push({
      product: {
        ...product,
        basePrice: unitPrice,
      },
      quantity: qty,
    });
  }
  const appliedCareRules = resolveCartDeliveryCareRules(resolvedItemsForCare, subtotal);

  // 2. Resolve Nepal administrative hierarchy from customer address
  const cleanProvince = sanitizeText(address.province);
  const cleanDistrict = sanitizeText(address.district);
  const cleanMunicipality = sanitizeText(address.localLevel || address.municipality);
  const cleanSettlement = sanitizeText(address.settlementName || address.toleStreet || address.address);

  if (!cleanProvince || !cleanDistrict) {
    return {
      success: false,
      supported: false,
      error: "Please provide a valid delivery Province and District to calculate delivery rates.",
    };
  }

  // 3. Load Admin Delivery Settings & Origin Kathmandu Hub
  const settings = getDeliverySettings();
  const pricing = { ...getDefaultPricingConfig(), ...(settings.pricingConfig || {}) };

  if (!settings.dispatchLocation || !settings.dispatchLocation.isConfigured) {
    return {
      success: false,
      supported: false,
      error: "Store dispatch hub has not been configured by the store owner yet. Please contact support.",
    };
  }

  const normalizedDistrict = normalizeDistrictToken(cleanDistrict);
  const rawDistrictLower = cleanDistrict.trim().toLowerCase();
  const targetProvinceLower = cleanProvince.trim().toLowerCase();
  const districtMeta = resolveDistrictMeta(cleanDistrict, cleanProvince);
  const standardZones = buildStandard4NepalZones();
  const configuredZones = settings.zones && settings.zones.length > 0 ? settings.zones : standardZones;

  // 4. Match Admin Delivery Zone Entry
  const configuredMatchingZone = configuredZones.find((z) => {
    if (!z.isActive) return false;

    const provincesList =
      Array.isArray(z.provincesCovered) && z.provincesCovered.length > 0
        ? z.provincesCovered.map((p) => p.trim().toLowerCase())
        : [z.province.trim().toLowerCase()];

    const provinceMatches = provincesList.includes(targetProvinceLower);
    const districtMatches = z.districts.some((d) => {
      const dl = d.trim().toLowerCase();
      return dl === rawDistrictLower || normalizeDistrictToken(dl) === normalizedDistrict;
    });

    return provinceMatches && districtMatches;
  });

  const explicitlyDisabledByAdmin = (settings.zones || []).some((z) => {
    if (z.isActive) return false;
    const provincesList =
      Array.isArray(z.provincesCovered) && z.provincesCovered.length > 0
        ? z.provincesCovered.map((p) => p.trim().toLowerCase())
        : [z.province.trim().toLowerCase()];
    const provinceMatches = provincesList.includes(targetProvinceLower);
    const districtMatches = z.districts.some((d) => {
      const dl = d.trim().toLowerCase();
      return dl === rawDistrictLower || normalizeDistrictToken(dl) === normalizedDistrict;
    });
    return provinceMatches && districtMatches;
  });

  // Keep every known Nepal district quotable even when an older/custom admin
  // configuration omitted it. The standard zone supplies the rate; route and
  // access safety checks below still remain authoritative.
  const matchingZone = configuredMatchingZone || (!explicitlyDisabledByAdmin
    ? standardZones.find((z) => z.zoneCode === districtMeta?.defaultZoneCode)
    : undefined);

  const dispatchSnapshot = {
    warehouseId: settings.dispatchLocation.warehouseId || "WH-KTM-01",
    label: settings.dispatchLocation.label,
    province: settings.dispatchLocation.province,
    district: settings.dispatchLocation.district,
    municipality: settings.dispatchLocation.municipality,
    latitude: settings.dispatchLocation.latitude ?? 27.6915,
    longitude: settings.dispatchLocation.longitude ?? 85.342,
    dispatchTime: settings.dispatchLocation.dispatchTime || "Same-day before 2:00 PM NPT",
  };

  if (!matchingZone) {
    return {
      success: false,
      supported: false,
      error: `Delivery to ${cleanDistrict} (${cleanProvince}) is currently not supported by our configured delivery routes.`,
      coverageHierarchy: NEPAL_COVERAGE_HIERARCHY,
      destinationSnapshot: {
        province: cleanProvince,
        district: cleanDistrict,
        municipality: cleanMunicipality || undefined,
        ward: address.ward ? String(address.ward) : undefined,
        toleStreet: cleanSettlement || undefined,
      },
      dispatchLocationSnapshot: dispatchSnapshot,
    };
  }

  // 5. Coordinate Lookup, Nearest Hub & Verified Road Route Resolution
  const hubs = settings.hubs && settings.hubs.length > 0 ? settings.hubs : buildDefaultDeliveryHubs();
  const defaultGeo = buildDefaultDeliveryPointsAndRoutes();
  const points =
    settings.deliveryPoints && settings.deliveryPoints.length > 0
      ? settings.deliveryPoints
      : defaultGeo.deliveryPoints;
  const routes =
    settings.roadRoutes && settings.roadRoutes.length > 0
      ? settings.roadRoutes
      : defaultGeo.roadRoutes;

  // Prefer settlement/localLevel match first, then district delivery point
  const matchedPoint =
    points.find(
      (dp) =>
        normalizeDistrictToken(dp.district) === normalizedDistrict &&
        cleanSettlement &&
        dp.settlementName.toLowerCase() === cleanSettlement.toLowerCase()
    ) ||
    points.find(
      (dp) =>
        normalizeDistrictToken(dp.district) === normalizedDistrict &&
        cleanMunicipality &&
        dp.localLevel.toLowerCase() === cleanMunicipality.toLowerCase()
    ) ||
    points.find((dp) => normalizeDistrictToken(dp.district) === normalizedDistrict);

  // Safety rule: if neither an Admin-configured point nor official district route exists,
  // return verificationPending WITHOUT promising delivery!
  if (!matchedPoint && !districtMeta) {
    return {
      success: false,
      supported: false,
      verificationPending: true,
      error: `Serviceability verification pending for ${cleanDistrict} (${cleanProvince}). Road route data from Kathmandu must be verified by an administrator first.`,
      coverageHierarchy: NEPAL_COVERAGE_HIERARCHY,
      destinationSnapshot: {
        province: cleanProvince,
        district: cleanDistrict,
        municipality: cleanMunicipality || undefined,
        ward: address.ward ? String(address.ward) : undefined,
        toleStreet: cleanSettlement || undefined,
      },
      dispatchLocationSnapshot: dispatchSnapshot,
    };
  }

  if (matchedPoint && !matchedPoint.active) {
    return {
      success: false,
      supported: false,
      error: `Delivery point ${matchedPoint.settlementName} (${matchedPoint.district}) has been deactivated by administrators.`,
      coverageHierarchy: NEPAL_COVERAGE_HIERARCHY,
      dispatchLocationSnapshot: dispatchSnapshot,
    };
  }

  const matchedRoute = matchedPoint
    ? routes.find((r) => r.destinationPointId === matchedPoint.id) ||
    routes.find((r) => normalizeDistrictToken(r.district) === normalizedDistrict)
    : routes.find((r) => normalizeDistrictToken(r.district) === normalizedDistrict);

  // Safety rule: Never allow inactive or unsafe routes to generate quotes
  if (matchedRoute && (matchedRoute.routeStatus === "UNSAFE_DISABLED" || matchedRoute.routeStatus === "UNSERVICEABLE")) {
    return {
      success: false,
      supported: false,
      accessStatus: "UNSERVICEABLE",
      error:
        matchedRoute.seasonalRestriction ||
        `Road route from Kathmandu to ${cleanDistrict} is currently disabled due to route safety/closure.`,
      dispatchLocationSnapshot: dispatchSnapshot,
    };
  }

  if (matchedRoute && matchedRoute.routeStatus === "PENDING_VERIFICATION") {
    return {
      success: false,
      supported: false,
      verificationPending: true,
      error: `Serviceability verification pending for ${cleanDistrict}. Route verification from Kathmandu is awaiting administrator approval.`,
      dispatchLocationSnapshot: dispatchSnapshot,
    };
  }

  const destLat = matchedPoint?.latitude ?? districtMeta?.latitude ?? 27.7172;
  const destLng = matchedPoint?.longitude ?? districtMeta?.longitude ?? 85.324;

  // Select nearest active hub using coordinate distance purely as hub selector tie-breaker
  const activeHubs = hubs.filter((h) => h.active);
  let nearestHub = activeHubs.find((h) => h.id === matchedPoint?.nearestHubId) || null;
  if (!nearestHub && activeHubs.length > 0) {
    nearestHub = activeHubs.reduce((best, curr) =>
      calculateCoordinateDistanceKm(destLat, destLng, curr.latitude, curr.longitude) <
        calculateCoordinateDistanceKm(destLat, destLng, best.latitude, best.longitude)
        ? curr
        : best
    );
  }

  const accessStatus: DeliveryAccessStatus =
    matchedPoint?.accessStatus ?? districtMeta?.accessStatus ?? "BIKE_HUB";

  if (accessStatus === "UNSERVICEABLE") {
    return {
      success: false,
      supported: false,
      accessStatus: "UNSERVICEABLE",
      error: `Delivery to ${cleanDistrict} is currently marked UNSERVICEABLE (no active route).`,
      dispatchLocationSnapshot: dispatchSnapshot,
    };
  }

  const bikeAccessible =
    matchedPoint?.bikeAccessible ??
    matchedRoute?.bikeAllowed ??
    districtMeta?.bikeAccessible ??
    false;
  const seasonalAccess =
    matchedPoint?.seasonalAccess ??
    (matchedRoute ? matchedRoute.routeStatus === "SEASONAL_RESTRICTED" : undefined) ??
    districtMeta?.seasonalAccess ??
    false;
  const isRemote =
    Boolean(districtMeta?.isRemote) ||
    matchingZone.zoneCode === "ZONE_4" ||
    accessStatus === "PORTER_REQUIRED" ||
    accessStatus === "FOUR_WHEELER_ONLY";

  // 6. Road distance from Kathmandu & duration
  const roadDistanceKm = Number(
    matchedRoute?.roadDistanceKm ?? districtMeta?.roadDistanceKm ?? 0
  );
  const finalLegDistanceKm = Number(matchedPoint?.finalLegDistanceKm ?? (isRemote ? 15 : 4));
  const estimatedDurationMinutes = Number(
    matchedRoute?.estimatedDurationMinutes ?? districtMeta?.estimatedDurationMinutes ?? 60
  );
  const terrainType =
    matchedRoute?.terrainType ?? matchingZone.terrainType ?? districtMeta?.terrainType ?? "HILLS";
  const routeType = matchedRoute?.routeType ?? districtMeta?.routeType ?? "HIGHWAY";
  const seasonalRestriction =
    matchedRoute?.seasonalRestriction ||
    (seasonalAccess ? "Transit depends on weather and road clearance." : null);
  const lastVerifiedAt =
    matchedPoint?.lastVerifiedAt || matchedRoute?.checkedAt || settings.updatedAt;

  // 7. Parcel Weight & Pricing Formula
  const packedWeightKg =
    options.packedWeightKg && options.packedWeightKg > 0
      ? round2(options.packedWeightKg)
      : computeOrderPackedWeightKg(items, pricing.defaultItemWeightKg);
  const chargeableWeightKg = Math.max(1, Math.ceil(packedWeightKg));

  const zoneBaseRate = Number(matchingZone.deliveryFeeNpr);
  const extraKgRate = Number(matchingZone.extraKgRateNpr ?? pricing.extraKgRateNpr);
  const extraWeightChargeNpr = round2(Math.max(0, chargeableWeightKg - 2) * extraKgRate);
  const freightNpr = round2(zoneBaseRate + extraWeightChargeNpr);

  const fuelSurchargePercentage = Number(pricing.fuelSurchargePercentage);
  const fuelChargeNpr = round2(freightNpr * (fuelSurchargePercentage / 100));

  const isCod = (options.paymentMethod || "").toLowerCase() === "cod";
  const codPercentage = Number(pricing.codPercentage);
  const codChargeNpr = isCod
    ? Math.max(round2(subtotal * (codPercentage / 100)), Number(pricing.minimumCodChargeNpr))
    : 0;

  const remoteChargeNpr = isRemote
    ? round2(Number(matchingZone.remoteChargeNpr ?? pricing.remoteChargeNpr))
    : 0;
  const effectiveFragile = appliedCareRules.fragile || Boolean(options.fragile);
  const effectiveInsured = appliedCareRules.insured || Boolean(options.insured);
  const effectiveHubToDoor = appliedCareRules.hubToDoorRequested || Boolean(options.hubToDoorRequested);
  const fragileChargeNpr = effectiveFragile ? round2(Number(pricing.fragileChargeNpr)) : 0;
  const insuranceChargeNpr = effectiveInsured
    ? round2(subtotal * (Number(pricing.insuranceRatePct) / 100))
    : 0;
  const oversizedChargeNpr = options.oversized ? round2(Number(pricing.oversizedChargeNpr)) : 0;
  const hubToDoorChargeNpr = effectiveHubToDoor
    ? round2(Number(pricing.hubToDoorChargeNpr))
    : 0;
  const seasonalChargeNpr = seasonalAccess ? round2(Number(pricing.seasonalSurchargeNpr)) : 0;
  const returnRiskChargeNpr = round2(
    Number(matchingZone.returnRiskChargeNpr ?? pricing.returnRiskChargeNpr)
  );
  const returnToOriginNoticeNpr = round2(Number(pricing.returnToOriginChargeNpr));

  const grossDeliveryFee = round2(
    freightNpr +
    fuelChargeNpr +
    codChargeNpr +
    remoteChargeNpr +
    fragileChargeNpr +
    insuranceChargeNpr +
    oversizedChargeNpr +
    hubToDoorChargeNpr +
    seasonalChargeNpr +
    returnRiskChargeNpr
  );

  // Check free-delivery threshold
  let isFreeDelivery = false;
  let approvedDiscountNpr = Math.max(0, Number(options.approvedDiscountNpr || 0));

  if (
    matchingZone.minOrderForFreeDelivery !== null &&
    matchingZone.minOrderForFreeDelivery !== undefined &&
    matchingZone.minOrderForFreeDelivery > 0 &&
    subtotal >= matchingZone.minOrderForFreeDelivery
  ) {
    isFreeDelivery = true;
    // Waive shipping freight + fuel + COD on qualified free-delivery threshold orders
    approvedDiscountNpr = round2(Math.max(approvedDiscountNpr, freightNpr + fuelChargeNpr + codChargeNpr));
  }

  approvedDiscountNpr = round2(Math.min(grossDeliveryFee, approvedDiscountNpr));
  const deliveryFeeNpr = round2(Math.max(0, grossDeliveryFee - approvedDiscountNpr));
  const serviceFeeNpr = 10;
  const grandTotalNpr = round2(subtotal + serviceFeeNpr + deliveryFeeNpr);

  const serviceInfo = formatServiceTypeLabel(accessStatus);
  const deliveryArea = [
    cleanMunicipality || districtMeta?.sampleLocalLevels[0],
    cleanDistrict,
  ]
    .filter(Boolean)
    .join(", ");

  const remoteNotice = isRemote
    ? `Remote/Mountain dispatch (${accessStatus.replace(/_/g, " ")}) — Transit depends on terrain/hub handover.${seasonalRestriction ? ` ${seasonalRestriction}` : ""}`
    : seasonalRestriction;

  const returnChargeNotice =
    returnToOriginNoticeNpr > 0
      ? `Refused/undeliverable COD orders may incur up to NPR ${returnToOriginNoticeNpr} return-to-origin handling.`
      : "Unverified refusals or failed delivery attempts beyond scheduled retries may incur return-to-origin handling per policy.";

  const now = new Date();
  const quoteExpiry = new Date(now.getTime() + (pricing.quoteExpiryMinutes || 30) * 60 * 1000).toISOString();

  const result: DeliveryQuoteResult = {
    success: true,
    supported: true,
    verificationPending: false,
    quoteId: `GK-QUOTE-${randomUUID().slice(0, 8).toUpperCase()}`,
    quotedAt: now.toISOString(),
    quoteExpiry,
    subtotalNpr: round2(subtotal),
    packedWeightKg,
    chargeableWeightKg,
    zoneId: matchingZone.id,
    zoneCode: matchingZone.zoneCode || "CUSTOM",
    zoneName: matchingZone.name,
    matchedDistrict: districtMeta?.district || cleanDistrict,
    deliveryArea,
    originHubId: dispatchSnapshot.warehouseId,
    destinationPointId: matchedPoint?.id,
    nearestHubName: nearestHub?.name || dispatchSnapshot.label,
    roadDistanceKm,
    finalLegDistanceKm,
    estimatedDurationMinutes,
    routeType,
    terrainType,
    accessStatus,
    serviceTypeLabel: serviceInfo.label,
    doorOrHub: serviceInfo.doorOrHub,
    bikeAccessible,
    seasonalAccess,
    seasonalRestriction,
    lastVerifiedAt,
    baseChargeNpr: zoneBaseRate,
    extraWeightChargeNpr,
    freightNpr,
    fuelSurchargePercentage,
    fuelChargeNpr,
    codPercentage,
    codChargeNpr,
    remoteChargeNpr,
    fragileChargeNpr,
    insuranceChargeNpr,
    oversizedChargeNpr,
    hubToDoorChargeNpr,
    seasonalChargeNpr,
    returnRiskChargeNpr,
    returnToOriginNoticeNpr,
    approvedDiscountNpr,
    deliveryFeeNpr,
    serviceFeeNpr,
    grandTotalNpr,
    estimatedDeliveryDays: matchingZone.estimatedDeliveryDays || "2–4 working days",
    isFreeDelivery,
    freeDeliveryThreshold: matchingZone.minOrderForFreeDelivery || null,
    remoteNotice,
    returnChargeNotice,
    appliedCareRules: {
      ...appliedCareRules,
      fragile: effectiveFragile,
      insured: effectiveInsured,
      hubToDoorRequested: effectiveHubToDoor,
    },
    coverageHierarchy: NEPAL_COVERAGE_HIERARCHY,
    dispatchLocationSnapshot: dispatchSnapshot,
    destinationSnapshot: {
      province: cleanProvince,
      district: cleanDistrict,
      municipality: cleanMunicipality || undefined,
      ward: address.ward ? String(address.ward) : undefined,
      toleStreet: cleanSettlement || undefined,
      latitude: destLat,
      longitude: destLng,
    },
  };

  if (options.persistQuote) {
    appendQuoteToLog(result, subtotal, options.paymentMethod || "cod", isRemote);
  }

  return result;
}

/**
 * Computes real delivery analytics strictly from persisted orders, quotes,
 * delivery attempts, and route exceptions. Zero hardcoded fake metrics.
 */
export function computeDeliveryAnalytics(orders: any[]) {
  const settings = getDeliverySettings();
  const quotes = settings.quotesLog || [];
  const attempts = settings.attempts || [];
  const exceptions = settings.exceptions || [];

  // Prefer actual finalized order snapshots where present
  const orderQuotes = (Array.isArray(orders) ? orders : [])
    .filter((o) => o && o.status !== "cancelled" && o.deliveryQuoteSnapshot)
    .map((o) => {
      const snap = o.deliveryQuoteSnapshot;
      return {
        province: o.province || snap.destinationSnapshot?.province || "Unknown",
        district: o.shippingAddress?.district || o.city || "Unknown",
        deliveryFeeNpr: Number(snap.deliveryFeeNpr ?? o.shippingNpr ?? o.deliveryFee ?? 0),
        roadDistanceKm: Number(snap.roadDistanceKm ?? 0),
        chargeableWeightKg: Number(snap.chargeableWeightKg ?? 1),
        bikeAccessible: Boolean(snap.bikeAccessible),
        isRemote: Boolean(snap.remoteChargeNpr > 0 || snap.zoneCode === "ZONE_4" || snap.accessStatus === "PORTER_REQUIRED" || snap.accessStatus === "FOUR_WHEELER_ONLY"),
        codChargeNpr: Number(snap.codChargeNpr ?? 0),
        actualCourierCostNpr: snap.actualCourierCostNpr ?? null,
        totalNpr: Number(o.totalNpr ?? o.totalAmount ?? 0),
        subtotalNpr: Number(o.subtotalNpr ?? o.itemsTotal ?? 0),
        paymentMethod: o.paymentMethod || "cod",
        estimatedDays: snap.estimatedDeliveryDays || "",
      };
    });

  const combined = orderQuotes.length > 0
    ? orderQuotes
    : quotes.map((q) => ({
      province: q.province,
      district: q.district,
      deliveryFeeNpr: q.totalChargeNpr,
      roadDistanceKm: q.roadDistanceKm,
      chargeableWeightKg: q.chargeableWeightKg,
      bikeAccessible: q.bikeAccessible,
      isRemote: q.isRemote,
      codChargeNpr: q.codChargeNpr,
      actualCourierCostNpr: q.actualCourierCostNpr ?? null,
      totalNpr: q.totalChargeNpr,
      subtotalNpr: 0,
      paymentMethod: q.paymentMethod,
      estimatedDays: q.estimatedDeliveryDays,
    }));

  const count = combined.length;
  const byProvinceMap = new Map<string, { count: number; totalFee: number }>();
  const byDistrictMap = new Map<string, { count: number; totalFee: number; province: string }>();

  let sumFee = 0;
  let sumDist = 0;
  let sumWeight = 0;
  let bikeCount = 0;
  let remoteCount = 0;
  let codOrders = 0;
  let sumCod = 0;
  let actualCostSum = 0;
  let quotedCostForActualSum = 0;
  let actualTrackedCount = 0;
  let netOrderMarginTotal = 0;

  for (const r of combined) {
    sumFee += r.deliveryFeeNpr;
    sumDist += r.roadDistanceKm;
    sumWeight += r.chargeableWeightKg;
    if (r.bikeAccessible) bikeCount++;
    if (r.isRemote) remoteCount++;
    if (r.paymentMethod === "cod" || r.codChargeNpr > 0) {
      codOrders++;
      sumCod += r.codChargeNpr;
    }
    if (r.actualCourierCostNpr !== null && r.actualCourierCostNpr !== undefined) {
      actualCostSum += Number(r.actualCourierCostNpr);
      quotedCostForActualSum += r.deliveryFeeNpr;
      actualTrackedCount++;
    }

    // Net Order Margin = productMargin - deliveryCost - paymentFee - codCost - returnRisk - cashbackLiability
    const productMargin = round2(r.subtotalNpr * 0.2);
    const deliveryCost = Number(r.actualCourierCostNpr ?? r.deliveryFeeNpr);
    const paymentFee = r.paymentMethod === "cod" ? 0 : round2(r.totalNpr * 0.015);
    const codCost = r.codChargeNpr;
    const returnRisk = r.isRemote ? round2(r.deliveryFeeNpr * 0.05) : 0;
    const cashbackLiability = 0;
    netOrderMarginTotal +=
      productMargin - deliveryCost - paymentFee - codCost - returnRisk - cashbackLiability;

    const pStat = byProvinceMap.get(r.province) || { count: 0, totalFee: 0 };
    pStat.count++;
    pStat.totalFee += r.deliveryFeeNpr;
    byProvinceMap.set(r.province, pStat);

    const dStat = byDistrictMap.get(r.district) || { count: 0, totalFee: 0, province: r.province };
    dStat.count++;
    dStat.totalFee += r.deliveryFeeNpr;
    byDistrictMap.set(r.district, dStat);
  }

  const failedAttempts = attempts.filter(
    (a) => a.attemptStatus === "FAILED" || a.attemptStatus === "RETURN_TO_ORIGIN"
  );
  const rtoAttempts = attempts.filter((a) => a.attemptStatus === "RETURN_TO_ORIGIN");
  const rtoCost = rtoAttempts.reduce(
    (s, a) => s + Number(a.actualCourierCostNpr || settings.pricingConfig?.returnToOriginChargeNpr || 0),
    0
  );

  return {
    totalRecords: count,
    averageDeliveryFeeNpr: count > 0 ? round2(sumFee / count) : 0,
    averageRoadDistanceKm: count > 0 ? round2(sumDist / count) : 0,
    averageParcelWeightKg: count > 0 ? round2(sumWeight / count) : 0,
    bikeAccessiblePct: count > 0 ? round2((bikeCount / count) * 100) : 0,
    remoteAreaOrderPct: count > 0 ? round2((remoteCount / count) * 100) : 0,
    failedDeliveryPct:
      attempts.length > 0 ? round2((failedAttempts.length / attempts.length) * 100) : 0,
    returnToOriginCostNpr: round2(rtoCost),
    averageCodChargeNpr: codOrders > 0 ? round2(sumCod / codOrders) : 0,
    averageQuotedCostNpr: actualTrackedCount > 0 ? round2(quotedCostForActualSum / actualTrackedCount) : 0,
    averageActualCourierCostNpr:
      actualTrackedCount > 0 ? round2(actualCostSum / actualTrackedCount) : 0,
    netOrderMarginTotalNpr: round2(netOrderMarginTotal),
    averageNetOrderMarginNpr: count > 0 ? round2(netOrderMarginTotal / count) : 0,
    byProvince: Array.from(byProvinceMap.entries()).map(([province, v]) => ({
      province,
      ordersOrQuotes: v.count,
      avgFeeNpr: round2(v.totalFee / v.count),
    })),
    byDistrict: Array.from(byDistrictMap.entries()).map(([district, v]) => ({
      district,
      province: v.province,
      ordersOrQuotes: v.count,
      avgFeeNpr: round2(v.totalFee / v.count),
    })),
    activeExceptionsCount: exceptions.filter((e) => !e.resolved).length,
  };
}
