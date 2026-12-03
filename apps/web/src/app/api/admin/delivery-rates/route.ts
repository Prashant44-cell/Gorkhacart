import { NextRequest, NextResponse } from "next/server";
import { publicApiError } from "@/lib/api-errors";
import { randomUUID } from "node:crypto";
import { requireAdminSession } from "@/lib/session";
import {
  getDeliverySettings,
  saveDeliverySettings,
  buildStandardKathmanduSettings,
  getDefaultPricingConfig,
  computeDeliveryAnalytics,
  DeliveryZoneRate,
  DispatchLocation,
} from "@/lib/delivery-rates";
import {
  NEPAL_77_DISTRICTS,
  NEPAL_COVERAGE_HIERARCHY,
  DeliveryAccessStatus,
  RouteStatus,
  TerrainType,
  buildDefaultDeliveryHubs,
  buildDefaultDeliveryPointsAndRoutes,
} from "@/lib/delivery-geography";
import { NepalProvince } from "@/lib/customer-store";
import { getAllOrders } from "@/app/api/orders/orders-store";
import { sanitizeText, sanitizePhone } from "@/lib/sanitize";

// ============================================================
// Gorkhacart — Admin Delivery Rates, Zones, Hubs, Routes & Analytics API
// GET /api/admin/delivery-rates
// POST /api/admin/delivery-rates
// ============================================================

const VALID_PROVINCES: NepalProvince[] = [
  "Koshi",
  "Madhesh",
  "Bagmati",
  "Gandaki",
  "Lumbini",
  "Karnali",
  "Sudurpashchim",
];

const VALID_ACCESS_STATUSES: DeliveryAccessStatus[] = [
  "BIKE_DOOR",
  "BIKE_HUB",
  "FOUR_WHEELER_ONLY",
  "PORTER_REQUIRED",
  "SEASONAL",
  "UNSERVICEABLE",
];

const VALID_ROUTE_STATUSES: RouteStatus[] = [
  "VERIFIED_ACTIVE",
  "PENDING_VERIFICATION",
  "SEASONAL_RESTRICTED",
  "UNSAFE_DISABLED",
  "UNSERVICEABLE",
];

export async function GET(request: NextRequest) {
  try {
    const session = requireAdminSession(request);
    if (!session) {
      return NextResponse.json({ success: false, error: "Administrator authorization required." }, { status: 403 });
    }

    const settings = getDeliverySettings();
    const orders = getAllOrders();
    const analytics = computeDeliveryAnalytics(orders);

    return NextResponse.json(
      {
        success: true,
        data: settings,
        analytics,
        coverageHierarchy: NEPAL_COVERAGE_HIERARCHY,
        districtsReference: NEPAL_77_DISTRICTS,
      },
      {
        headers: { "Cache-Control": "no-store, private" },
      }
    );
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: publicApiError(err, "Failed to load delivery settings.") },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = requireAdminSession(request);
    if (!session) {
      return NextResponse.json({ success: false, error: "Administrator authorization required." }, { status: 403 });
    }

    const body = await request.json().catch(() => ({}));
    const { action } = body;

    const currentSettings = getDeliverySettings();
    const actorId = session.email || "store-owner";

    // 0. One-Click Initialize Standard 4 Kathmandu-Centric Nepal Zone Entries & Routes
    if (action === "initialize_standard_zones") {
      const std = buildStandardKathmanduSettings();
      const merged = {
        ...std,
        quotesLog: currentSettings.quotesLog || [],
        attempts: currentSettings.attempts || [],
        exceptions: currentSettings.exceptions || [],
        auditLog: currentSettings.auditLog || [],
      };
      const saved = saveDeliverySettings(
        merged,
        actorId,
        "initialize_standard_zones",
        "Initialized Kathmandu origin hub, 4 standard Nepal Zone Entries (Zones 1-4), 10 regional hubs, and 77 district road routes."
      );
      return NextResponse.json({
        success: true,
        message: "Standard 4 Kathmandu-centric Zone Entries, Hubs & 77 District Routes initialized.",
        data: saved,
        analytics: computeDeliveryAnalytics(getAllOrders()),
      });
    }

    // 1. Update Dispatch Warehouse Hub (Kathmandu Origin Point)
    if (action === "update_dispatch") {
      const {
        warehouseId,
        label,
        province,
        district,
        municipality,
        ward,
        toleStreet,
        phone,
        latitude,
        longitude,
        dispatchTime,
        serviceCoverage,
      } = body;

      const cleanLabel = sanitizeText(label) || "GorkhaKart Kathmandu Central Dispatch Hub";
      const cleanProvince = sanitizeText(province) as NepalProvince;
      const cleanDistrict = sanitizeText(district);
      const cleanMunicipality = sanitizeText(municipality) || cleanDistrict;
      const cleanWard = sanitizeText(ward) || "1";
      const cleanTole = sanitizeText(toleStreet) || "Main Warehouse Road";
      const cleanPhone = sanitizePhone(phone);

      if (!VALID_PROVINCES.includes(cleanProvince)) {
        return NextResponse.json({ success: false, error: "Invalid Nepal Province." }, { status: 400 });
      }
      if (!cleanDistrict || !cleanMunicipality || !cleanTole) {
        return NextResponse.json(
          { success: false, error: "District, Municipality, and Tole/Street are required for dispatch hub." },
          { status: 400 }
        );
      }

      const latNum = Number(latitude);
      const lngNum = Number(longitude);

      const newDispatch: DispatchLocation = {
        warehouseId: sanitizeText(warehouseId) || "WH-KTM-01",
        label: cleanLabel,
        province: cleanProvince,
        district: cleanDistrict,
        municipality: cleanMunicipality,
        ward: cleanWard,
        toleStreet: cleanTole,
        phone: cleanPhone,
        latitude: Number.isFinite(latNum) && latNum !== 0 ? latNum : 27.6915,
        longitude: Number.isFinite(lngNum) && lngNum !== 0 ? lngNum : 85.342,
        dispatchTime: sanitizeText(dispatchTime) || "Same-day dispatch before 2:00 PM NPT",
        serviceCoverage:
          sanitizeText(serviceCoverage) ||
          "7 Provinces / 77 Districts / 753 Local Levels",
        isConfigured: true,
        updatedAt: new Date().toISOString(),
      };

      currentSettings.dispatchLocation = newDispatch;
      const saved = saveDeliverySettings(
        currentSettings,
        actorId,
        "update_dispatch",
        `Updated dispatch origin ${newDispatch.warehouseId} (${cleanLabel}, ${cleanDistrict})`
      );

      return NextResponse.json({
        success: true,
        message: "Kathmandu origin dispatch warehouse updated successfully.",
        data: saved,
      });
    }

    // 2. Add or Edit Delivery Zone Entry
    if (action === "save_zone") {
      const {
        id,
        zoneCode,
        name,
        description,
        province,
        provincesCovered,
        districts,
        deliveryFeeNpr,
        extraKgRateNpr,
        remoteChargeNpr,
        returnRiskChargeNpr,
        terrainType,
        estimatedDeliveryDays,
        minDays,
        maxDays,
        minOrderForFreeDelivery,
        isActive,
      } = body;

      const cleanName = sanitizeText(name);
      const cleanProvince = (sanitizeText(province) || "Bagmati") as NepalProvince;
      const rawDistricts = Array.isArray(districts)
        ? districts
        : typeof districts === "string"
        ? districts.split(",")
        : [];
      const cleanDistricts = rawDistricts.map((d: any) => sanitizeText(d)).filter(Boolean);
      const fee = Number(deliveryFeeNpr);
      const minOrder =
        minOrderForFreeDelivery !== undefined &&
        minOrderForFreeDelivery !== null &&
        minOrderForFreeDelivery !== ""
          ? Number(minOrderForFreeDelivery)
          : null;

      if (!cleanName) {
        return NextResponse.json({ success: false, error: "Zone name is required." }, { status: 400 });
      }
      if (!VALID_PROVINCES.includes(cleanProvince)) {
        return NextResponse.json({ success: false, error: "Invalid Nepal Province selected." }, { status: 400 });
      }
      if (cleanDistricts.length === 0) {
        return NextResponse.json(
          { success: false, error: "At least one covered district must be specified." },
          { status: 400 }
        );
      }
      if (isNaN(fee) || fee < 0) {
        return NextResponse.json(
          { success: false, error: "Base 2kg delivery fee must be a non-negative number." },
          { status: 400 }
        );
      }

      const validProvsCovered = Array.isArray(provincesCovered)
        ? provincesCovered.filter((p) => VALID_PROVINCES.includes(p))
        : [cleanProvince];

      const now = new Date().toISOString();
      const zoneId =
        id && typeof id === "string" && id.startsWith("zone-")
          ? id
          : `zone-${randomUUID().slice(0, 8)}`;

      const newZone: DeliveryZoneRate = {
        id: zoneId,
        zoneCode: ["ZONE_1", "ZONE_2", "ZONE_3", "ZONE_4", "CUSTOM"].includes(zoneCode)
          ? zoneCode
          : "CUSTOM",
        name: cleanName,
        description: sanitizeText(description) || undefined,
        province: cleanProvince,
        provincesCovered: validProvsCovered.length > 0 ? validProvsCovered : [cleanProvince],
        districts: cleanDistricts,
        deliveryFeeNpr: fee,
        extraKgRateNpr:
          extraKgRateNpr !== undefined && extraKgRateNpr !== null && extraKgRateNpr !== ""
            ? Math.max(0, Number(extraKgRateNpr))
            : null,
        remoteChargeNpr:
          remoteChargeNpr !== undefined && remoteChargeNpr !== null && remoteChargeNpr !== ""
            ? Math.max(0, Number(remoteChargeNpr))
            : null,
        returnRiskChargeNpr:
          returnRiskChargeNpr !== undefined &&
          returnRiskChargeNpr !== null &&
          returnRiskChargeNpr !== ""
            ? Math.max(0, Number(returnRiskChargeNpr))
            : null,
        terrainType: ["VALLEY", "TERAI", "HILLS", "MOUNTAIN"].includes(terrainType)
          ? (terrainType as TerrainType)
          : undefined,
        estimatedDeliveryDays: sanitizeText(estimatedDeliveryDays) || "2–3 working days",
        minDays: Number.isFinite(Number(minDays)) ? Number(minDays) : undefined,
        maxDays: Number.isFinite(Number(maxDays)) ? Number(maxDays) : undefined,
        minOrderForFreeDelivery: minOrder !== null && minOrder > 0 ? minOrder : null,
        isZoneEntry: true,
        isActive: isActive !== false,
        createdAt: now,
        updatedAt: now,
      };

      const existingIdx = currentSettings.zones.findIndex((z) => z.id === zoneId);
      let isUpdate = false;
      if (existingIdx >= 0) {
        newZone.createdAt = currentSettings.zones[existingIdx].createdAt;
        currentSettings.zones[existingIdx] = newZone;
        isUpdate = true;
      } else {
        currentSettings.zones.push(newZone);
      }

      const saved = saveDeliverySettings(
        currentSettings,
        actorId,
        isUpdate ? "update_zone" : "create_zone",
        `${isUpdate ? "Updated" : "Created"} zone entry "${cleanName}" (${cleanDistricts.length} districts) base rate NPR ${fee}`
      );

      return NextResponse.json({
        success: true,
        message: `Delivery zone entry "${cleanName}" saved successfully.`,
        data: saved,
      });
    }

    // 3. Delete Delivery Zone
    if (action === "delete_zone") {
      const { id } = body;
      if (!id || typeof id !== "string") {
        return NextResponse.json({ success: false, error: "Zone ID is required." }, { status: 400 });
      }

      const target = currentSettings.zones.find((z) => z.id === id);
      if (!target) {
        return NextResponse.json({ success: false, error: "Zone not found." }, { status: 404 });
      }

      currentSettings.zones = currentSettings.zones.filter((z) => z.id !== id);
      const saved = saveDeliverySettings(
        currentSettings,
        actorId,
        "delete_zone",
        `Deleted delivery zone entry "${target.name}"`
      );

      return NextResponse.json({
        success: true,
        message: `Delivery zone "${target.name}" deleted.`,
        data: saved,
      });
    }

    // 4. Toggle Zone Active Status
    if (action === "toggle_zone") {
      const { id, isActive } = body;
      const target = currentSettings.zones.find((z) => z.id === id);
      if (!target) {
        return NextResponse.json({ success: false, error: "Zone not found." }, { status: 404 });
      }

      target.isActive = Boolean(isActive);
      target.updatedAt = new Date().toISOString();

      const saved = saveDeliverySettings(
        currentSettings,
        actorId,
        "toggle_zone",
        `${target.isActive ? "Activated" : "Deactivated"} delivery zone "${target.name}"`
      );

      return NextResponse.json({
        success: true,
        message: `Delivery zone "${target.name}" is now ${target.isActive ? "Active" : "Inactive"}.`,
        data: saved,
      });
    }

    // 5. Update Global Pricing Formula & Optional Surcharges
    if (action === "save_pricing_config") {
      const defaults = getDefaultPricingConfig();
      const curr = { ...defaults, ...(currentSettings.pricingConfig || {}) };
      const num = (v: unknown, fallback: number) => {
        const parsed = Number(v);
        return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
      };

      currentSettings.pricingConfig = {
        extraKgRateNpr: num(body.extraKgRateNpr, curr.extraKgRateNpr),
        fuelSurchargePercentage: num(body.fuelSurchargePercentage, curr.fuelSurchargePercentage),
        codPercentage: num(body.codPercentage, curr.codPercentage),
        minimumCodChargeNpr: num(body.minimumCodChargeNpr, curr.minimumCodChargeNpr),
        defaultItemWeightKg: Math.max(0.1, num(body.defaultItemWeightKg, curr.defaultItemWeightKg)),
        remoteChargeNpr: num(body.remoteChargeNpr, curr.remoteChargeNpr),
        fragileChargeNpr: num(body.fragileChargeNpr, curr.fragileChargeNpr),
        insuranceRatePct: num(body.insuranceRatePct, curr.insuranceRatePct),
        oversizedChargeNpr: num(body.oversizedChargeNpr, curr.oversizedChargeNpr),
        returnToOriginChargeNpr: num(body.returnToOriginChargeNpr, curr.returnToOriginChargeNpr),
        failedAttemptChargeNpr: num(body.failedAttemptChargeNpr, curr.failedAttemptChargeNpr),
        hubToDoorChargeNpr: num(body.hubToDoorChargeNpr, curr.hubToDoorChargeNpr),
        seasonalSurchargeNpr: num(body.seasonalSurchargeNpr, curr.seasonalSurchargeNpr),
        returnRiskChargeNpr: num(body.returnRiskChargeNpr, curr.returnRiskChargeNpr),
        quoteExpiryMinutes: Math.max(5, Math.round(num(body.quoteExpiryMinutes, curr.quoteExpiryMinutes))),
      };

      const saved = saveDeliverySettings(
        currentSettings,
        actorId,
        "update_pricing_config",
        `Updated formula rates: ExtraKg NPR ${currentSettings.pricingConfig.extraKgRateNpr}, Fuel ${currentSettings.pricingConfig.fuelSurchargePercentage}%, COD ${currentSettings.pricingConfig.codPercentage}% (min NPR ${currentSettings.pricingConfig.minimumCodChargeNpr})`
      );

      return NextResponse.json({
        success: true,
        message: "Parcel pricing formula and optional surcharges saved.",
        data: saved,
      });
    }

    // 6. Save / Edit / Override Delivery Point (Settlement & Motorcycle Access)
    if (action === "save_delivery_point") {
      const defaults = buildDefaultDeliveryPointsAndRoutes();
      const points =
        currentSettings.deliveryPoints && currentSettings.deliveryPoints.length > 0
          ? [...currentSettings.deliveryPoints]
          : [...defaults.deliveryPoints];

      const {
        id,
        province,
        district,
        localLevel,
        wardNumber,
        settlementName,
        nearestHubId,
        accessStatus,
        bikeAccessible,
        seasonalAccess,
        finalLegDistanceKm,
        active,
        overrideReason,
      } = body;

      const cleanDistrict = sanitizeText(district);
      const cleanSettlement = sanitizeText(settlementName);
      if (!cleanDistrict || !cleanSettlement) {
        return NextResponse.json(
          { success: false, error: "District and settlement name are required." },
          { status: 400 }
        );
      }

      const now = new Date().toISOString();
      const idx = id ? points.findIndex((p) => p.id === id) : -1;
      const safeStatus: DeliveryAccessStatus = VALID_ACCESS_STATUSES.includes(accessStatus)
        ? accessStatus
        : "BIKE_HUB";

      const pointObj = {
        id: idx >= 0 ? points[idx].id : `dp-${randomUUID().slice(0, 8)}`,
        province: (VALID_PROVINCES.includes(province) ? province : "Bagmati") as NepalProvince,
        district: cleanDistrict,
        localLevel: sanitizeText(localLevel) || cleanDistrict,
        wardNumber: Number.isFinite(Number(wardNumber)) ? Number(wardNumber) : null,
        settlementName: cleanSettlement,
        latitude: idx >= 0 ? points[idx].latitude : 27.7172,
        longitude: idx >= 0 ? points[idx].longitude : 85.324,
        nearestHubId: sanitizeText(nearestHubId) || "hub-ktm-01",
        accessStatus: safeStatus,
        bikeAccessible: Boolean(bikeAccessible),
        seasonalAccess: Boolean(seasonalAccess),
        finalLegDistanceKm: Math.max(0, Number(finalLegDistanceKm) || 5),
        active: active !== false,
        lastVerifiedAt: now,
        adminOverridden: true,
        overrideReason: sanitizeText(overrideReason) || "Admin route verification",
      };

      if (idx >= 0) points[idx] = pointObj;
      else points.unshift(pointObj);

      currentSettings.deliveryPoints = points;
      const saved = saveDeliverySettings(
        currentSettings,
        actorId,
        "save_delivery_point",
        `Updated delivery point ${cleanSettlement}, ${cleanDistrict}: ${safeStatus} (Bike: ${pointObj.bikeAccessible})`
      );

      return NextResponse.json({
        success: true,
        message: `Delivery point "${cleanSettlement}" updated (${safeStatus}).`,
        data: saved,
      });
    }

    // 7. Save / Override Road Route (Road Distance, Safety Disable, Seasonal Restrictions)
    if (action === "save_road_route") {
      const defaults = buildDefaultDeliveryPointsAndRoutes();
      const routes =
        currentSettings.roadRoutes && currentSettings.roadRoutes.length > 0
          ? [...currentSettings.roadRoutes]
          : [...defaults.roadRoutes];

      const {
        id,
        district,
        roadDistanceKm,
        estimatedDurationMinutes,
        routeStatus,
        bikeAllowed,
        seasonalRestriction,
      } = body;

      const idx = routes.findIndex(
        (r) => r.id === id || (district && r.district.toLowerCase() === String(district).toLowerCase())
      );
      if (idx < 0) {
        return NextResponse.json({ success: false, error: "Road route not found." }, { status: 404 });
      }

      const safeRouteStatus: RouteStatus = VALID_ROUTE_STATUSES.includes(routeStatus)
        ? routeStatus
        : routes[idx].routeStatus;

      routes[idx] = {
        ...routes[idx],
        roadDistanceKm: Number.isFinite(Number(roadDistanceKm))
          ? Math.max(0, Number(roadDistanceKm))
          : routes[idx].roadDistanceKm,
        estimatedDurationMinutes: Number.isFinite(Number(estimatedDurationMinutes))
          ? Math.max(10, Number(estimatedDurationMinutes))
          : routes[idx].estimatedDurationMinutes,
        bikeAllowed: bikeAllowed !== undefined ? Boolean(bikeAllowed) : routes[idx].bikeAllowed,
        routeStatus: safeRouteStatus,
        seasonalRestriction:
          seasonalRestriction !== undefined
            ? sanitizeText(seasonalRestriction) || undefined
            : routes[idx].seasonalRestriction,
        checkedAt: new Date().toISOString(),
      };

      currentSettings.roadRoutes = routes;
      const saved = saveDeliverySettings(
        currentSettings,
        actorId,
        "save_road_route",
        `Updated route ${routes[idx].district}: ${routes[idx].roadDistanceKm} km, status=${safeRouteStatus}`
      );

      return NextResponse.json({
        success: true,
        message: `Road route for ${routes[idx].district} updated (${safeRouteStatus}).`,
        data: saved,
      });
    }

    // 8. Record Actual Courier Cost against Quote for Quoted vs Actual Margin Audit
    if (action === "record_actual_cost") {
      const { quoteId, actualCourierCostNpr } = body;
      const quotes = [...(currentSettings.quotesLog || [])];
      const idx = quotes.findIndex((q) => q.id === quoteId);
      if (idx < 0) {
        return NextResponse.json({ success: false, error: "Quote record not found." }, { status: 404 });
      }
      const cost = Number(actualCourierCostNpr);
      if (!Number.isFinite(cost) || cost < 0) {
        return NextResponse.json({ success: false, error: "Valid actual courier cost required." }, { status: 400 });
      }
      quotes[idx] = { ...quotes[idx], actualCourierCostNpr: cost };
      currentSettings.quotesLog = quotes;
      const saved = saveDeliverySettings(
        currentSettings,
        actorId,
        "record_actual_cost",
        `Recorded actual courier cost NPR ${cost} for quote ${quoteId}`
      );
      return NextResponse.json({
        success: true,
        message: "Actual courier cost saved for variance analytics.",
        data: saved,
        analytics: computeDeliveryAnalytics(getAllOrders()),
      });
    }

    // 9. Record Delivery Attempt / Exception
    if (action === "record_attempt") {
      const { orderId, quoteId, attemptStatus, failureReason, actualCourierCostNpr } = body;
      const attempts = [...(currentSettings.attempts || [])];
      attempts.unshift({
        id: `att-${randomUUID().slice(0, 8)}`,
        orderId: sanitizeText(orderId) || "UNKNOWN",
        quoteId: sanitizeText(quoteId) || undefined,
        attemptNumber: attempts.filter((a) => a.orderId === orderId).length + 1,
        attemptStatus: ["OUT_FOR_DELIVERY", "DELIVERED", "FAILED", "RETURN_TO_ORIGIN"].includes(attemptStatus)
          ? attemptStatus
          : "FAILED",
        failureReason: sanitizeText(failureReason) || undefined,
        actualCourierCostNpr: Number.isFinite(Number(actualCourierCostNpr))
          ? Number(actualCourierCostNpr)
          : undefined,
        attemptedAt: new Date().toISOString(),
      });
      currentSettings.attempts = attempts;
      const saved = saveDeliverySettings(
        currentSettings,
        actorId,
        "record_attempt",
        `Recorded delivery attempt (${attemptStatus}) for order ${orderId}`
      );
      return NextResponse.json({
        success: true,
        message: "Delivery attempt logged.",
        data: saved,
        analytics: computeDeliveryAnalytics(getAllOrders()),
      });
    }

    if (action === "record_exception") {
      const { orderId, district, exceptionType, severity, notes } = body;
      const exceptions = [...(currentSettings.exceptions || [])];
      exceptions.unshift({
        id: `exc-${randomUUID().slice(0, 8)}`,
        orderId: sanitizeText(orderId) || undefined,
        district: sanitizeText(district) || undefined,
        exceptionType: ["LANDSLIDE", "SEASONAL_CLOSURE", "UNREACHABLE_ADDRESS", "REFUSED_COD", "WEATHER_DELAY"].includes(exceptionType)
          ? exceptionType
          : "WEATHER_DELAY",
        severity: ["LOW", "MEDIUM", "HIGH", "CRITICAL"].includes(severity) ? severity : "MEDIUM",
        notes: sanitizeText(notes) || undefined,
        resolved: false,
        reportedAt: new Date().toISOString(),
      });
      currentSettings.exceptions = exceptions;
      const saved = saveDeliverySettings(
        currentSettings,
        actorId,
        "record_exception",
        `Logged ${exceptionType} route exception for ${district || orderId}`
      );
      return NextResponse.json({
        success: true,
        message: "Delivery/route exception recorded.",
        data: saved,
        analytics: computeDeliveryAnalytics(getAllOrders()),
      });
    }

    if (action === "resolve_exception") {
      const { exceptionId } = body;
      const exceptions = [...(currentSettings.exceptions || [])];
      const idx = exceptions.findIndex((e) => e.id === exceptionId);
      if (idx < 0) {
        return NextResponse.json({ success: false, error: "Exception not found." }, { status: 404 });
      }
      exceptions[idx] = { ...exceptions[idx], resolved: true, resolvedAt: new Date().toISOString() };
      currentSettings.exceptions = exceptions;
      const saved = saveDeliverySettings(
        currentSettings,
        actorId,
        "resolve_exception",
        `Resolved delivery exception ${exceptionId}`
      );
      return NextResponse.json({
        success: true,
        message: "Route exception marked resolved.",
        data: saved,
        analytics: computeDeliveryAnalytics(getAllOrders()),
      });
    }

    return NextResponse.json({ success: false, error: "Unknown action specified." }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: publicApiError(err, "Failed to update delivery settings.") },
      { status: 500 }
    );
  }
}
