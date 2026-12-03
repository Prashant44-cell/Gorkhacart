import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { ProductDetailInteractive } from "../ProductDetailInteractive";
import type { Product } from "@gorkhakart/shared";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
  }),
}));

const mockAddItem = vi.fn();
vi.mock("@/store/cart-store", () => ({
  useCartStore: () => ({
    addItem: mockAddItem,
  }),
}));

describe("ProductDetailInteractive Enhanced Security, Accessibility & Real-Data Suite", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const cleanProduct: Product = {
    id: "gk-prod-enhanced-1",
    name: "Mustang Organic Buckwheat Tea",
    slug: "mustang-organic-buckwheat-tea",
    sku: "GK-TEA-01",
    category: "Groceries & Organic",
    brand: "Mustang Harvest",
    basePrice: 650,
    compareAtPrice: 800,
    totalStock: 10,
    isActive: true,
    madeInNepal: true,
    shortDescription: "Roasted Himalayan Tartary buckwheat infusion.",
    description: "Harvested cleanly at high altitude.",
    images: ["https://cdn.gorkhakart.com/tea-1.webp"],
    productImages: [
      {
        id: "img-1",
        url: "https://cdn.gorkhakart.com/tea-1.webp",
        altText: "Mustang Organic Buckwheat Tea pouch",
        sortOrder: 0,
        isPrimary: true,
      },
    ],
    specifications: [
      {
        specificationGroup: "Origin",
        specificationKey: "District",
        specificationValue: "Mustang, Gandaki",
        sortOrder: 0,
      },
    ],
    boxContents: [{ itemName: "Sealed Tea Pouch (200g)", quantity: 1, sortOrder: 0 }],
    warrantyDetails: {
      durationMonths: 0,
      provider: "Mustang Harvest Co-op",
      coverage: "Seal & freshness inspection guarantee on delivery",
    },
    usageInstructions: "Steep 1 tsp in hot water for 4 minutes.",
    careInstructions: "Store airtight away from humidity.",
    ratingSummary: {
      averageRating: null,
      reviewCount: 0,
      verifiedReviewCount: 0,
      breakdown: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
    },
    reviews: [],
    offers: [],
  };

  it("shows honest empty state with NO fake 5% cashback or fake 4.9 reviews", () => {
    render(<ProductDetailInteractive product={cleanProduct} siteUrl="https://gorkhakart.com" />);

    expect(screen.getByText(/No active payment or promotional offers right now/i)).toBeDefined();
    expect(screen.getAllByText(/No verified reviews yet/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText(/5% Cashback on eSewa/i)).toBeNull();
    expect(screen.queryByText(/Aarav S\./i)).toBeNull();
  });

  it("renders valid admin-configured cashback offer clearly separate from payable checkout total", () => {
    const productWithOffer: Product = {
      ...cleanProduct,
      offers: [
        {
          id: "off-esewa-1",
          productId: cleanProduct.id,
          title: "eSewa 10% Verified Cashback",
          paymentMethod: "esewa",
          offerType: "CASHBACK_PERCENT",
          discountValue: 0,
          cashbackValue: 10,
          minimumOrderNpr: 500,
          startsAt: new Date(Date.now() - 60_000).toISOString(),
          endsAt: new Date(Date.now() + 86_400_000).toISOString(),
          isActive: true,
        },
      ],
    };

    render(
      <ProductDetailInteractive product={productWithOffer} siteUrl="https://gorkhakart.com" />
    );

    expect(screen.getByText(/eSewa 10% Verified Cashback/i)).toBeDefined();
    expect(
      screen.getByText(/not deducted from your payable checkout total/i)
    ).toBeDefined();
  });

  it("falls back safely to placeholder image when product image fails to load", () => {
    render(<ProductDetailInteractive product={cleanProduct} siteUrl="https://gorkhakart.com" />);
    const img = screen.getByAltText("Mustang Organic Buckwheat Tea pouch") as HTMLImageElement;
    fireEvent.error(img);
    expect(img.getAttribute("src")).toContain("/product-placeholder.svg");
  });

  it("checks live delivery fee only when user explicitly submits the delivery district checker", async () => {
    const fetchMock = vi.spyOn(global, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({
        success: true,
        data: {
          zoneName: "Kathmandu Valley Express",
          deliveryFeeNpr: 60,
          isFreeDelivery: false,
          estimatedDeliveryDays: "1-2 days",
          deliveryAvailability: "BIKE_DOOR",
        },
      }),
    } as Response);

    render(<ProductDetailInteractive product={cleanProduct} siteUrl="https://gorkhakart.com" />);

    expect(fetchMock).not.toHaveBeenCalledWith("/api/checkout/delivery-quote", expect.anything());

    const expandBtn = screen.getByRole("button", {
      name: /Check delivery fee & zone for a Nepal district/i,
    });
    fireEvent.click(expandBtn);

    const submitBtn = screen.getByRole("button", { name: /Calculate Route & Fee/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/Zone: Kathmandu Valley Express/i)).toBeDefined();
      expect(screen.getByText(/NPR 60\.00/i)).toBeDefined();
    });

    fetchMock.mockRestore();
  });
});
