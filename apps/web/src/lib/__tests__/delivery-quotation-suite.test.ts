import { describe, it, expect, beforeEach, beforeAll, afterAll } from "vitest";
import {
  getDeliverySettings,
  saveDeliverySettings,
  buildStandardKathmanduSettings,
  calculateDeliveryQuote,
  computeDeliveryAnalytics,
  DeliverySettings,
} from "../delivery-rates";
import { webCatalogStore } from "../catalog-store";
import fs from "fs";
import path from "path";
import { resolveDataDir } from "../data-dir";

const DATA_DIR = resolveDataDir();
const SETTINGS_FILE = path.join(DATA_DIR, "delivery_settings.json");

describe("Kathmandu-Centric Delivery Calculation & Safety Suite", () => {
  let prevSettingsRaw: string | null = null;

  beforeAll(() => {
    try {
      if (fs.existsSync(SETTINGS_FILE)) {
        prevSettingsRaw = fs.readFileSync(SETTINGS_FILE, "utf-8");
      }
    } catch {}
  });

  afterAll(() => {
    try {
      if (prevSettingsRaw !== null) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
        fs.writeFileSync(SETTINGS_FILE, prevSettingsRaw, "utf-8");
      } else if (fs.existsSync(SETTINGS_FILE)) {
        fs.unlinkSync(SETTINGS_FILE);
      }
    } catch {}
  });

  beforeEach(() => {
    webCatalogStore.clearAllProducts();
    try {
      if (fs.existsSync(SETTINGS_FILE)) {
        fs.unlinkSync(SETTINGS_FILE);
      }
    } catch {}
  });

  it("returns an honest unconfigured response when store dispatch hub or zones have not been set up", () => {
    const product = webCatalogStore.addProduct({
      name: "Nepali Woolen Hat",
      category: "Fashion & Handicrafts",
      basePrice: 400,
      totalStock: 10,
    });

    const quote = calculateDeliveryQuote(
      { province: "Bagmati", district: "Kathmandu" },
      [{ id: product.id, quantity: 1 }]
    );

    expect(quote.success).toBe(false);
    expect(quote.supported).toBe(false);
    expect(quote.error).toMatch(/Store dispatch hub has not been configured|No delivery zones/i);
  });

  it("matches exact Zone 1-4 benchmark examples for a 2 kg parcel with NPR 3,000 COD", () => {
    const std = buildStandardKathmanduSettings();
    saveDeliverySettings(std, "admin", "initialize_standard_zones", "Seeded standard zones");

    const item3000 = webCatalogStore.addProduct({
      name: "Benchmarked Gadget",
      category: "Electronics",
      basePrice: 3000,
      totalStock: 20,
    });

    const items = [{ id: item3000.id, quantity: 1, weightKg: 2 }];

    const z1 = calculateDeliveryQuote(
      { province: "Bagmati", district: "Kathmandu", localLevel: "Kathmandu Metropolitan", toleStreet: "New Baneshwor" },
      items,
      { paymentMethod: "cod" }
    );
    expect(z1.success).toBe(true);
    expect(z1.baseChargeNpr).toBe(90);
    expect(z1.fuelChargeNpr).toBe(4.05);
    expect(z1.codChargeNpr).toBe(45);
    expect(z1.deliveryFeeNpr).toBe(139.05);
    expect(z1.accessStatus).toBe("BIKE_DOOR");
    expect(z1.estimatedDeliveryDays).toBe("1–2 working days");

    const z2 = calculateDeliveryQuote(
      { province: "Bagmati", district: "Chitwan", localLevel: "Bharatpur Metropolitan", toleStreet: "Pulchowk" },
      items,
      { paymentMethod: "cod" }
    );
    expect(z2.success).toBe(true);
    expect(z2.baseChargeNpr).toBe(150);
    expect(z2.fuelChargeNpr).toBe(6.75);
    expect(z2.codChargeNpr).toBe(45);
    expect(z2.deliveryFeeNpr).toBe(201.75);
    expect(z2.roadDistanceKm).toBe(165);

    const z3 = calculateDeliveryQuote(
      { province: "Bagmati", district: "Dhading", localLevel: "Nilkantha Municipality", toleStreet: "Puchhar Bazar" },
      items,
      { paymentMethod: "cod" }
    );
    expect(z3.success).toBe(true);
    expect(z3.baseChargeNpr).toBe(170);
    expect(z3.fuelChargeNpr).toBe(7.65);
    expect(z3.codChargeNpr).toBe(45);
    expect(z3.deliveryFeeNpr).toBe(222.65);

    const z4 = calculateDeliveryQuote(
      { province: "Karnali", district: "Jumla", localLevel: "Chandannath Municipality", toleStreet: "Khalanga" },
      items,
      { paymentMethod: "cod" }
    );
    expect(z4.success).toBe(true);
    expect(z4.baseChargeNpr).toBe(190);
    expect(z4.fuelChargeNpr).toBe(8.55);
    expect(z4.codChargeNpr).toBe(45);
    expect(z4.deliveryFeeNpr).toBe(243.55);
    expect(z4.roadDistanceKm).toBe(680);
    expect(z4.doorOrHub).toBe("HUB");
    expect(z4.remoteNotice).toBeTruthy();

    const avgBenchmark = (z1.deliveryFeeNpr! + z2.deliveryFeeNpr! + z3.deliveryFeeNpr! + z4.deliveryFeeNpr!) / 4;
    expect(Math.round(avgBenchmark * 100) / 100).toBe(201.75);
  });

  it("charges extra weight via ceiling(packedWeightKg), applies min COD NPR 25, and adds 0 COD fee on prepaid orders", () => {
    const std = buildStandardKathmanduSettings();
    saveDeliverySettings(std, "admin", "initialize_standard_zones", "Seeded standard zones");

    const item500 = webCatalogStore.addProduct({
      name: "Handwoven Tote",
      category: "Fashion",
      basePrice: 500,
      totalStock: 10,
    });

    // 2.4 kg -> ceiling 3 kg -> Zone 1 freight = 90 + (3 - 2) * 100 = 190
    // Fuel = 190 * 4.5% = 8.55
    // COD on Rs. 500 = max(7.50, 25) = 25
    const codHeavy = calculateDeliveryQuote(
      { province: "Bagmati", district: "Kathmandu" },
      [{ id: item500.id, quantity: 1, weightKg: 2.4 }],
      { paymentMethod: "cod" }
    );
    expect(codHeavy.chargeableWeightKg).toBe(3);
    expect(codHeavy.freightNpr).toBe(190);
    expect(codHeavy.fuelChargeNpr).toBe(8.55);
    expect(codHeavy.codChargeNpr).toBe(25);
    expect(codHeavy.deliveryFeeNpr).toBe(223.55);

    // Prepaid (eSewa) -> COD charge strictly 0
    const prepaidHeavy = calculateDeliveryQuote(
      { province: "Bagmati", district: "Kathmandu" },
      [{ id: item500.id, quantity: 1, weightKg: 2.4 }],
      { paymentMethod: "esewa" }
    );
    expect(prepaidHeavy.codChargeNpr).toBe(0);
    expect(prepaidHeavy.deliveryFeeNpr).toBe(198.55);
  });

  it("applies free delivery threshold cleanly when qualified and leaves custom zone settings editable", () => {
    const testSettings: DeliverySettings = {
      dispatchLocation: {
        warehouseId: "WH-KTM-01",
        label: "Kathmandu Central Fulfillment Center",
        province: "Bagmati",
        district: "Kathmandu",
        municipality: "Kathmandu Metro",
        ward: "1",
        toleStreet: "New Baneshwor",
        phone: "9841234567",
        isConfigured: true,
        updatedAt: new Date().toISOString(),
      },
      zones: [
        {
          id: "zone-valley",
          zoneCode: "ZONE_1",
          name: "Kathmandu Valley Express",
          province: "Bagmati",
          provincesCovered: ["Bagmati"],
          districts: ["Kathmandu", "Lalitpur", "Bhaktapur"],
          deliveryFeeNpr: 60,
          estimatedDeliveryDays: "1-2 business days",
          minOrderForFreeDelivery: 1000,
          isActive: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ],
      auditLog: [],
      updatedAt: new Date().toISOString(),
    };
    saveDeliverySettings(testSettings, "admin", "update_dispatch", "Configured valley test zone");

    const product = webCatalogStore.addProduct({
      name: "Pashmina Stole",
      category: "Fashion & Handicrafts",
      basePrice: 600,
      totalStock: 5,
    });

    // Subtotal 600 < 1000 -> prepaid freight 60 + 4.5% fuel (2.7) = 62.7
    const quote1 = calculateDeliveryQuote(
      { province: "Bagmati", district: "Kathmandu" },
      [{ id: product.id, quantity: 1, weightKg: 1 }],
      { paymentMethod: "prepaid" }
    );
    expect(quote1.success).toBe(true);
    expect(quote1.supported).toBe(true);
    expect(quote1.baseChargeNpr).toBe(60);
    expect(quote1.fuelChargeNpr).toBe(2.7);
    expect(quote1.deliveryFeeNpr).toBe(62.7);
    expect(quote1.isFreeDelivery).toBe(false);

    // Subtotal 1200 >= 1000 threshold -> fee is 0 NPR
    const quote2 = calculateDeliveryQuote(
      { province: "Bagmati", district: "Kathmandu" },
      [{ id: product.id, quantity: 2, weightKg: 1 }],
      { paymentMethod: "prepaid" }
    );
    expect(quote2.success).toBe(true);
    expect(quote2.supported).toBe(true);
    expect(quote2.deliveryFeeNpr).toBe(0);
    expect(quote2.isFreeDelivery).toBe(true);
  });

  it("returns verificationPending when destination route data is unavailable and blocks unsafe/inactive routes", () => {
    const std = buildStandardKathmanduSettings();
    // Add custom zone entry covering an unknown district string "TestRemoteTown"
    std.zones.push({
      id: "zone-custom",
      zoneCode: "CUSTOM",
      name: "Custom Experimental Area",
      province: "Karnali",
      provincesCovered: ["Karnali"],
      districts: ["UnverifiedValley"],
      deliveryFeeNpr: 250,
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    // Mark Kathmandu route temporarily unsafe in test copy to verify safety check
    const ktmRoute = std.roadRoutes!.find((r) => r.district === "Pokhara" || r.district === "Kaski");
    if (ktmRoute) ktmRoute.routeStatus = "UNSAFE_DISABLED";

    saveDeliverySettings(std, "admin", "save_road_route", "Testing route safety & pending verification");

    const product = webCatalogStore.addProduct({
      name: "Organic Tea",
      category: "Groceries & Gourmet",
      basePrice: 300,
      totalStock: 10,
    });

    const pendingQuote = calculateDeliveryQuote(
      { province: "Karnali", district: "UnverifiedValley" },
      [{ id: product.id, quantity: 1 }]
    );
    expect(pendingQuote.success).toBe(false);
    expect(pendingQuote.supported).toBe(false);
    expect(pendingQuote.verificationPending).toBe(true);
    expect(pendingQuote.error).toMatch(/Serviceability verification pending/i);

    const unsafeQuote = calculateDeliveryQuote(
      { province: "Gandaki", district: "Kaski" },
      [{ id: product.id, quantity: 1 }]
    );
    expect(unsafeQuote.success).toBe(false);
    expect(unsafeQuote.supported).toBe(false);
    expect(unsafeQuote.accessStatus).toBe("UNSERVICEABLE");
  });

  it("handles disabled zones by skipping them during quotation match and returns honest zeroed analytics", () => {
    const testSettings: DeliverySettings = {
      dispatchLocation: {
        label: "Kathmandu Hub",
        province: "Bagmati",
        district: "Kathmandu",
        municipality: "Kathmandu Metro",
        ward: "1",
        toleStreet: "Baneshwor",
        phone: "9800000000",
        isConfigured: true,
        updatedAt: new Date().toISOString(),
      },
      zones: [
        {
          id: "zone-disabled",
          name: "Disabled Zone",
          province: "Bagmati",
          districts: ["Kathmandu"],
          deliveryFeeNpr: 50,
          estimatedDeliveryDays: "1 day",
          minOrderForFreeDelivery: null,
          isActive: false,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ],
      auditLog: [],
      updatedAt: new Date().toISOString(),
    };
    saveDeliverySettings(testSettings, "admin", "toggle_zone", "Disabled zone");

    const product = webCatalogStore.addProduct({
      name: "Organic Tea",
      category: "Groceries & Gourmet",
      basePrice: 300,
      totalStock: 10,
    });

    const quote = calculateDeliveryQuote(
      { province: "Bagmati", district: "Kathmandu" },
      [{ id: product.id, quantity: 1 }]
    );

    expect(quote.success).toBe(false);
    expect(quote.supported).toBe(false);

    const analytics = computeDeliveryAnalytics([]);
    expect(analytics.totalRecords).toBe(0);
    expect(analytics.averageDeliveryFeeNpr).toBe(0);
    expect(analytics.netOrderMarginTotalNpr).toBe(0);
  });
});
