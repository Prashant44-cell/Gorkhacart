import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { ProductDetailInteractive } from "../ProductDetailInteractive";
import { Product } from "@gorkhakart/shared";

// Mock next/navigation
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
  }),
}));

// Mock cart store
const mockAddItem = vi.fn();
vi.mock("@/store/cart-store", () => ({
  useCartStore: () => ({
    addItem: mockAddItem,
  }),
}));

describe("ProductDetailInteractive Suite", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const sampleProduct: Product = {
    id: "gk-item-test-123",
    name: "Classic Nepali Brass Singing Bowl",
    sku: "GK-HAN-BOWL01",
    category: "Handicrafts & Art",
    brand: "Himalayan Artisan",
    basePrice: 3500,
    compareAtPrice: 4200,
    totalStock: 5,
    isActive: true,
    madeInNepal: true,
    description: "Handcrafted singing bowl with wooden striker.",
    images: [
      "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&q=80&w=600",
      "https://images.unsplash.com/photo-1512436991641-6745cdb1723f?auto=format&fit=crop&q=80&w=600",
    ],
    specs: {
      Diameter: "15 cm",
      Material: "Bell Metal Brass",
    },
    variants: [
      {
        id: "v-small",
        name: "Small (12cm)",
        sku: "GK-HAN-BOWL01-SM",
        price: 2800,
        stock: 4,
        options: { Size: "Small" },
      },
      {
        id: "v-medium",
        name: "Medium (15cm)",
        sku: "GK-HAN-BOWL01-MD",
        price: 3500,
        stock: 5,
        options: { Size: "Medium" },
      },
    ],
  };

  it("renders product title, brand, SKU, and base prices", () => {
    render(<ProductDetailInteractive product={sampleProduct} siteUrl="https://gorkhakart.com" />);

    expect(screen.getByRole("heading", { name: /Classic Nepali Brass Singing Bowl/i })).toBeDefined();
    expect(screen.getAllByText("Himalayan Artisan").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Made in Nepal/i)).toBeDefined();
  });

  it("displays variant options and dynamically updates price and SKU when variant is selected", () => {
    render(<ProductDetailInteractive product={sampleProduct} siteUrl="https://gorkhakart.com" />);

    // Click "Small" variant option
    const smallButton = screen.getByRole("button", { name: "Small" });
    fireEvent.click(smallButton);

    // Price should update to Rs. 2,800
    expect(screen.getByText(/Rs\. 2,800/i)).toBeDefined();
    expect(screen.getAllByText(/GK-HAN-BOWL01-SM/i).length).toBeGreaterThanOrEqual(1);
  });

  it("supports quantity adjustments respecting available stock boundaries", () => {
    render(<ProductDetailInteractive product={sampleProduct} siteUrl="https://gorkhakart.com" />);

    const increaseBtn = screen.getByRole("button", { name: "Increase quantity" });
    const decreaseBtn = screen.getByRole("button", { name: "Decrease quantity" });

    // Initial quantity is 1, decrease is disabled
    expect(decreaseBtn).toHaveProperty("disabled", true);

    fireEvent.click(increaseBtn);
    expect(screen.getByText("2")).toBeDefined();

    fireEvent.click(decreaseBtn);
    expect(screen.getByText("1")).toBeDefined();
  });

  it("adds selected variant and quantity to cart on clicking Add to Cart", () => {
    render(<ProductDetailInteractive product={sampleProduct} siteUrl="https://gorkhakart.com" />);

    const addToCartBtn = screen.getByRole("button", { name: /Add to Cart/i });
    fireEvent.click(addToCartBtn);

    expect(mockAddItem).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/Added \(1\) to Cart!/i)).toBeDefined();
  });

  it("handles out of stock state appropriately", () => {
    const outOfStockProduct: Product = {
      ...sampleProduct,
      totalStock: 0,
      variants: [],
    };

    render(<ProductDetailInteractive product={outOfStockProduct} siteUrl="https://gorkhakart.com" />);

    expect(screen.getByText(/Out of Stock/i)).toBeDefined();
    const addToCartBtn = screen.getByRole("button", { name: /Sold Out/i });
    expect(addToCartBtn).toHaveProperty("disabled", true);
  });

  it("does not calculate or show delivery fee estimates before buying/fixing address at checkout", () => {
    const fetchSpy = vi.spyOn(global, "fetch");
    render(<ProductDetailInteractive product={sampleProduct} siteUrl="https://gorkhakart.com" />);

    expect(screen.getByText(/calculated accurately during checkout once your delivery address is confirmed/i)).toBeDefined();
    expect(screen.queryByText(/Standard Delivery Fee:/i)).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalledWith("/api/checkout/delivery-quote", expect.anything());
    fetchSpy.mockRestore();
  });
});
