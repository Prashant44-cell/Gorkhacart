import { describe, it, expect, beforeEach } from "vitest";
import {
  getDeliverySettings,
  saveDeliverySettings,
  calculateDeliveryQuote,
  DeliverySettings,
} from "../delivery-rates";
import { webCatalogStore } from "../catalog-store";
import fs from "fs";
import path from "path";
import { resolveDataDir } from "../data-dir";

const DATA_DIR = resolveDataDir();
const SETTINGS_FILE = path.join(DATA_DIR, "delivery_settings.json");

describe("Authoritative Server-Side Delivery Quotation Suite", () => {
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

  it("accurately quotes zone rate and applies free delivery threshold when qualified", () => {
    // 1. Seed store configuration
    const testSettings: DeliverySettings = {
      dispatchLocation: {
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
          name: "Kathmandu Valley Express",
          province: "Bagmati",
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

    // Subtotal 600 < 1000 threshold -> fee is 60 NPR
    const quote1 = calculateDeliveryQuote(
      { province: "Bagmati", district: "Kathmandu" },
      [{ id: product.id, quantity: 1 }]
    );
    expect(quote1.success).toBe(true);
    expect(quote1.supported).toBe(true);
    expect(quote1.deliveryFeeNpr).toBe(60);
    expect(quote1.isFreeDelivery).toBe(false);
    expect(quote1.estimatedDeliveryDays).toBe("1-2 business days");
    expect(quote1.zoneName).toBe("Kathmandu Valley Express");

    // Subtotal 1200 >= 1000 threshold -> fee is 0 NPR (free delivery)
    const quote2 = calculateDeliveryQuote(
      { province: "Bagmati", district: "Kathmandu" },
      [{ id: product.id, quantity: 2 }]
    );
    expect(quote2.success).toBe(true);
    expect(quote2.supported).toBe(true);
    expect(quote2.deliveryFeeNpr).toBe(0);
    expect(quote2.isFreeDelivery).toBe(true);
  });

  it("rejects unsupported districts with clear explanatory message", () => {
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
          id: "zone-valley",
          name: "Kathmandu Valley Express",
          province: "Bagmati",
          districts: ["Kathmandu", "Lalitpur", "Bhaktapur"],
          deliveryFeeNpr: 60,
          estimatedDeliveryDays: "1-2 days",
          minOrderForFreeDelivery: null,
          isActive: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ],
      auditLog: [],
      updatedAt: new Date().toISOString(),
    };
    saveDeliverySettings(testSettings, "admin", "update_dispatch", "Valley only");

    const product = webCatalogStore.addProduct({
      name: "Organic Tea",
      category: "Groceries & Gourmet",
      basePrice: 300,
      totalStock: 10,
    });

    const quote = calculateDeliveryQuote(
      { province: "Karnali", district: "Dolpa" },
      [{ id: product.id, quantity: 1 }]
    );

    expect(quote.success).toBe(false);
    expect(quote.supported).toBe(false);
    expect(quote.error).toMatch(/Delivery to Dolpa \(Karnali\) is currently not supported/i);
  });

  it("handles disabled zones by skipping them during quotation match", () => {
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
          isActive: false, // Disabled by store owner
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
  });
});
