import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { requireAdminSession } from "@/lib/session";
import {
  getDeliverySettings,
  saveDeliverySettings,
  DeliverySettings,
  DeliveryZoneRate,
  DispatchLocation,
} from "@/lib/delivery-rates";
import { NepalProvince } from "@/lib/customer-store";
import { sanitizeText, sanitizePhone } from "@/lib/sanitize";

// ============================================================
// Gorkhacart — Admin Delivery Rates & Dispatch Hub Settings API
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

export async function GET(request: NextRequest) {
  try {
    const session = requireAdminSession(request);
    if (!session) {
      return NextResponse.json({ success: false, error: "Administrator authorization required." }, { status: 403 });
    }

    const settings = getDeliverySettings();
    return NextResponse.json(
      {
        success: true,
        data: settings,
      },
      {
        headers: { "Cache-Control": "no-store, private" },
      }
    );
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || "Failed to load delivery settings." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = requireAdminSession(request);
    if (!session) {
      return NextResponse.json({ success: false, error: "Administrator authorization required." }, { status: 403 });
    }

    const body = await request.json().catch(() => ({}));
    const { action } = body; // "update_dispatch" | "save_zone" | "delete_zone" | "toggle_zone"

    const currentSettings = getDeliverySettings();
    const actorId = session.email || "store-owner";

    // 1. Update Dispatch Warehouse Hub
    if (action === "update_dispatch") {
      const { label, province, district, municipality, ward, toleStreet, phone } = body;

      const cleanLabel = sanitizeText(label) || "Gorkhacart Kathmandu Central Hub";
      const cleanProvince = sanitizeText(province) as NepalProvince;
      const cleanDistrict = sanitizeText(district);
      const cleanMunicipality = sanitizeText(municipality);
      const cleanWard = sanitizeText(ward) || "1";
      const cleanTole = sanitizeText(toleStreet);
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

      const newDispatch: DispatchLocation = {
        label: cleanLabel,
        province: cleanProvince,
        district: cleanDistrict,
        municipality: cleanMunicipality,
        ward: cleanWard,
        toleStreet: cleanTole,
        phone: cleanPhone,
        isConfigured: true,
        updatedAt: new Date().toISOString(),
      };

      currentSettings.dispatchLocation = newDispatch;
      const saved = saveDeliverySettings(
        currentSettings,
        actorId,
        "update_dispatch",
        `Updated dispatch location to ${cleanLabel} (${cleanDistrict}, ${cleanProvince})`
      );

      return NextResponse.json({
        success: true,
        message: "Dispatch warehouse hub updated successfully.",
        data: saved,
      });
    }

    // 2. Add or Edit Delivery Zone Rate
    if (action === "save_zone") {
      const { id, name, province, districts, deliveryFeeNpr, estimatedDeliveryDays, minOrderForFreeDelivery, isActive } = body;

      const cleanName = sanitizeText(name);
      const cleanProvince = sanitizeText(province) as NepalProvince;
      const rawDistricts = Array.isArray(districts) ? districts : typeof districts === "string" ? districts.split(",") : [];
      const cleanDistricts = rawDistricts.map((d: any) => sanitizeText(d)).filter(Boolean);
      const fee = Number(deliveryFeeNpr);
      const minOrder = minOrderForFreeDelivery !== undefined && minOrderForFreeDelivery !== null && minOrderForFreeDelivery !== ""
        ? Number(minOrderForFreeDelivery)
        : null;

      if (!cleanName) {
        return NextResponse.json({ success: false, error: "Zone name is required." }, { status: 400 });
      }
      if (!VALID_PROVINCES.includes(cleanProvince)) {
        return NextResponse.json({ success: false, error: "Invalid Nepal Province selected." }, { status: 400 });
      }
      if (cleanDistricts.length === 0) {
        return NextResponse.json({ success: false, error: "At least one covered district must be specified." }, { status: 400 });
      }
      if (isNaN(fee) || fee < 0) {
        return NextResponse.json({ success: false, error: "Delivery fee must be a non-negative number." }, { status: 400 });
      }

      const now = new Date().toISOString();
      const zoneId = id && typeof id === "string" && id.startsWith("zone-") ? id : `zone-${randomUUID().slice(0, 8)}`;

      const newZone: DeliveryZoneRate = {
        id: zoneId,
        name: cleanName,
        province: cleanProvince,
        districts: cleanDistricts,
        deliveryFeeNpr: fee,
        estimatedDeliveryDays: sanitizeText(estimatedDeliveryDays) || "2-3 business days",
        minOrderForFreeDelivery: minOrder !== null && minOrder > 0 ? minOrder : null,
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
        `${isUpdate ? "Updated" : "Created"} zone "${cleanName}" (${cleanDistricts.join(", ")}) at Rs. ${fee}`
      );

      return NextResponse.json({
        success: true,
        message: `Delivery zone "${cleanName}" saved successfully.`,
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
        `Deleted delivery zone "${target.name}" (${target.districts.join(", ")})`
      );

      return NextResponse.json({
        success: true,
        message: `Delivery zone "${target.name}" deleted.`,
        data: saved,
      });
    }

    // 4. Toggle Active Status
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

    return NextResponse.json({ success: false, error: "Unknown action specified." }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || "Failed to update delivery settings." }, { status: 500 });
  }
}
