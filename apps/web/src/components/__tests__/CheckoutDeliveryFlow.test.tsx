import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import CheckoutPage from "@/app/checkout/page";
import { AdminDeliveryRatesPanel } from "../admin/AdminDeliveryRatesPanel";
import { useCartStore } from "@/store/cart-store";
import { useAuthStore } from "@/store/authStore";
import { buildStandardKathmanduSettings } from "@/lib/delivery-rates";
import { resolveCartDeliveryCareRules } from "@/lib/delivery-care";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

vi.mock("next/image", () => ({
  default: (props: any) => <img {...props} />,
}));

describe("Fixed-Address Checkout Delivery Display & Admin Zone Entry UI", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useCartStore.setState({
      items: [
        {
          product: {
            id: "prod-1",
            name: "Trekking Solar Powerbank",
            sku: "GK-ELC-PWR1",
            category: "Electronics",
            brand: "Himalayan Tech",
            basePrice: 3000,
            isActive: true,
            totalStock: 10,
            images: ["/p.png"],
          } as any,
          quantity: 1,
        },
      ],
      hasHydrated: true,
      isRestoring: false,
      activeUserId: "cust-1",
    });
    useAuthStore.setState({
      user: {
        id: "cust-1",
        name: "Sita Thapa",
        email: "sita@example.com",
        role: "customer",
      },
      ready: true,
    });
  });

  it("hides Kathmandu delivery quote breakdown until the customer fixes their delivery address, then renders full quote details", async () => {
    const fetchMock = vi.fn().mockImplementation((url: string) => {
      if (url === "/api/user/addresses") {
        return Promise.resolve({ ok: true, json: async () => ({ success: true, addresses: [] }) });
      }
      if (url === "/api/checkout/delivery-quote") {
        return Promise.resolve({
          ok: true,
          json: async () => ({
            success: true,
            data: {
              supported: true,
              deliveryArea: "Chandannath Municipality, Jumla",
              zoneName: "Zone 4 — High Mountains & Remote Areas",
              roadDistanceKm: 680,
              terrainType: "MOUNTAIN",
              routeType: "FEEDER_ROAD",
              nearestHubName: "Jumla Chandannath Collection Hub",
              doorOrHub: "HUB",
              accessStatus: "BIKE_HUB",
              chargeableWeightKg: 2,
              packedWeightKg: 2,
              baseChargeNpr: 190,
              extraWeightChargeNpr: 0,
              fuelSurchargePercentage: 4.5,
              fuelChargeNpr: 8.55,
              codPercentage: 1.5,
              codChargeNpr: 45,
              remoteChargeNpr: 0,
              fragileChargeNpr: 0,
              insuranceChargeNpr: 0,
              oversizedChargeNpr: 0,
              hubToDoorChargeNpr: 0,
              seasonalChargeNpr: 0,
              returnRiskChargeNpr: 0,
              approvedDiscountNpr: 0,
              deliveryFeeNpr: 243.55,
              estimatedDeliveryDays: "3–7 working days",
              isFreeDelivery: false,
              remoteNotice: "Remote/Mountain dispatch — Transit depends on weather clearance.",
              returnChargeNotice: "Return-to-origin handling notice applies on refusal.",
            },
          }),
        });
      }
      return Promise.resolve({ ok: true, json: async () => ({ success: true }) });
    });
    global.fetch = fetchMock;

    render(<CheckoutPage />);

    // Before fixing address: delivery-quote endpoint MUST NOT be called and breakdown MUST NOT be shown
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith("/api/user/addresses"));
    expect(fetchMock).not.toHaveBeenCalledWith("/api/checkout/delivery-quote", expect.anything());
    expect(screen.queryByText(/Kathmandu-Centric Delivery Calculation/i)).toBeNull();
    expect(screen.getByText(/once your delivery address is confirmed/i)).toBeDefined();

    // Fill address inputs and click Confirm & Fix Delivery Address
    fireEvent.change(screen.getByPlaceholderText(/98XXXXXXXX/i), { target: { value: "9841223344" } });
    fireEvent.change(screen.getByPlaceholderText(/Kathmandu, Jumla, Kaski/i), { target: { value: "Jumla" } });
    fireEvent.change(screen.getByPlaceholderText(/Chandannath Municipality/i), { target: { value: "Chandannath Municipality" } });
    fireEvent.change(screen.getByPlaceholderText(/New Baneshwor, Main Road/i), { target: { value: "Khalanga" } });

    fireEvent.click(screen.getByRole("button", { name: /Confirm & Fix Delivery Address/i }));

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith("/api/checkout/delivery-quote", expect.anything())
    );

    await waitFor(() => {
      expect(screen.getByText(/680 km/i)).toBeDefined();
      expect(screen.getAllByText(/Chandannath Municipality, Jumla/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText(/Jumla Chandannath Collection Hub/i)).toBeDefined();
      expect(screen.getAllByText(/NPR 243\.55/i).length).toBeGreaterThanOrEqual(2);
      expect(screen.getAllByText(/3–7 working days/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText(/Hub delivery/i).length).toBeGreaterThanOrEqual(1);
      // Product care rules are auto-configured without manual checkboxes
      expect(screen.queryByRole("checkbox", { name: /Fragile handling/i })).toBeNull();
      expect(screen.queryByRole("checkbox", { name: /Parcel insurance/i })).toBeNull();
      expect(screen.queryByRole("checkbox", { name: /Hub-to-door transfer/i })).toBeNull();
      expect(screen.getByText(/Parcel insurance: Auto-enabled/i)).toBeDefined();
    });

    // Payment cards display real company favicons for eSewa, Khalti, and Fonepay
    expect(screen.getByAltText("eSewa").getAttribute("src")).toBe("/icons/esewa.png");
    expect(screen.getByAltText("Khalti").getAttribute("src")).toBe("/icons/khalti.png");
    expect(screen.getByAltText("Fonepay").getAttribute("src")).toBe("/icons/fonepay.png");
  });

  it("derives fragile, insurance, and hub-to-door rules automatically from product specs and sensitivity", () => {
    const khukuriRules = resolveCartDeliveryCareRules([
      {
        product: {
          name: "Limited Khukuri",
          category: "Handicrafts & Art",
          basePrice: 4500,
          specs: { Origin: "Nepal" },
        },
        quantity: 1,
      },
    ]);
    expect(khukuriRules.fragile).toBe(true);
    expect(khukuriRules.insured).toBe(true);
    expect(khukuriRules.hubToDoorRequested).toBe(true);

    const basicCapRules = resolveCartDeliveryCareRules([
      {
        product: {
          name: "Cotton Winter Cap",
          category: "Men's Fashion",
          basePrice: 450,
          specs: { Material: "Cotton" },
        },
        quantity: 1,
      },
    ]);
    expect(basicCapRules.fragile).toBe(false);
    expect(basicCapRules.insured).toBe(false);
    expect(basicCapRules.hubToDoorRequested).toBe(false);

    const explicitOptOutRules = resolveCartDeliveryCareRules([
      {
        product: {
          name: "Silicone Phone Bumper",
          category: "Electronic Accessories",
          basePrice: 350,
          specs: { Fragile: "No" },
        },
        quantity: 1,
      },
    ]);
    expect(explicitOptOutRules.fragile).toBe(false);
  });

  it("renders Admin Zone Entries clearly and triggers standard 4-zone initialization", async () => {
    const std = buildStandardKathmanduSettings();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, message: "Initialized", data: std }),
    });
    global.fetch = fetchMock;

    const onRefresh = vi.fn();
    const onSuccess = vi.fn();
    const onError = vi.fn();

    render(
      <AdminDeliveryRatesPanel
        deliverySettings={std}
        deliveryAnalytics={{ averageDeliveryFeeNpr: 190, byProvince: [], byDistrict: [] }}
        onRefresh={onRefresh}
        onSuccess={onSuccess}
        onError={onError}
      />
    );

    expect(screen.getByText(/ZONE ENTRY · ZONE_1/i)).toBeDefined();
    expect(screen.getByText(/Zone 1 — Kathmandu Valley/i)).toBeDefined();
    expect(screen.getByText(/Zone 4 — High Mountains & Remote Areas/i)).toBeDefined();

    fireEvent.click(
      screen.getByRole("button", { name: /Load Standard 4 Nepal Zone Entries/i })
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/admin/delivery-rates",
        expect.objectContaining({ method: "POST" })
      );
      expect(onSuccess).toHaveBeenCalled();
    });
  });
});
