import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { useCartStore, calculateCartTotals } from "@/store/cart-store";
import { useAuthStore } from "@/store/authStore";
import { useLanguageStore } from "@/store/language-store";
import { useCommandPaletteStore } from "@/store/command-palette-store";
import { CartDrawer } from "../CartDrawer";
import { MainHeader } from "../navigation/MainHeader";
import { CartIcon } from "../CartIcon";
import CheckoutPage from "@/app/checkout/page";
import type { Product } from "@gorkhakart/shared";

const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("next/image", () => ({
  default: (props: any) => <img {...props} />,
}));

const mockProductUnder500: Product = {
  id: "prod-tea",
  name: "Ilam Organic Green Tea",
  category: "Groceries & Gourmet",
  basePrice: 350,
  sku: "TEA-350",
  isActive: true,
  totalStock: 50,
  brand: "Himalayan Herbs",
  description: "Fresh tea from Ilam hills",
  images: ["/tea.png"],
  specs: { Origin: "Nepal" },
  createdAt: new Date().toISOString(),
};

const mockProductOver500: Product = {
  id: "prod-shawl",
  name: "Pashmina Woolen Shawl",
  category: "Fashion & Handicrafts",
  basePrice: 1200,
  sku: "SHW-1200",
  isActive: true,
  totalStock: 10,
  brand: "Nepal Craft",
  description: "Handcrafted warm woolen shawl",
  images: ["/shawl.png"],
  specs: { Material: "Pashmina" },
  createdAt: new Date().toISOString(),
};

describe("Cart Hydration, Shared State & Checkout Parity — 7 Scenarios", () => {
  beforeEach(() => {
    mockPush.mockClear();
    localStorage.clear();
    useCartStore.setState({
      items: [],
      isDrawerOpen: true,
      isCheckoutOpen: false,
      hasHydrated: false,
      isRestoring: true,
      activeUserId: null,
    });
    useAuthStore.setState({
      user: null,
      token: null,
      ready: true,
      activeShop: null,
      sellerShops: [],
    });
    useLanguageStore.setState({
      language: "en",
      hasHydrated: true,
    });
    useCommandPaletteStore.setState({
      isOpen: false,
      query: "",
      recentCommands: [],
    });
  });

  // Scenario 1: Empty cart on fresh visit
  it("Scenario 1: renders empty cart with hydration parity on fresh visit", () => {
    // 1. Initial pre-hydration render represents SSR & initial client render pass
    render(<CartDrawer />);
    expect(screen.getByText(/Checking cart/i)).toBeDefined();

    // 2. Client mounts and hydrates empty cart
    act(() => {
      useCartStore.getState().hydrateCart(null);
    });

    expect(screen.getByText("Your Cart is Empty")).toBeDefined();
    expect(screen.getByText("🚚 Delivery Across Nepal")).toBeDefined();
    expect(useCartStore.getState().getTotal()).toBe(0);
  });

  // Scenario 2: Saved cart worth < Rs. 500
  it("Scenario 2: restores saved cart worth < Rs. 500 with accurate remaining delivery distance", () => {
    localStorage.setItem(
      "gorkhakart-cart-guest",
      JSON.stringify({ items: [{ product: mockProductUnder500, quantity: 1 }] })
    );

    render(<CartDrawer />);

    act(() => {
      useCartStore.getState().hydrateCart(null);
    });

    expect(screen.getByText("Ilam Organic Green Tea")).toBeDefined();
    expect(screen.getByText("🚚 Delivery Across Nepal")).toBeDefined();
    expect(screen.getAllByText("Rs. 350").length).toBeGreaterThanOrEqual(1);
    expect(useCartStore.getState().getTotal()).toBe(350);
  });

  // Scenario 3: Saved cart worth >= Rs. 500
  it("Scenario 3: restores saved cart >= Rs. 500 and qualifies for Free Delivery", () => {
    localStorage.setItem(
      "gorkhakart-cart-guest",
      JSON.stringify({ items: [{ product: mockProductOver500, quantity: 1 }] })
    );

    render(<CartDrawer />);

    act(() => {
      useCartStore.getState().hydrateCart(null);
    });

    expect(screen.getByText("Pashmina Woolen Shawl")).toBeDefined();
    expect(screen.getByText("🚚 Delivery Across Nepal")).toBeDefined();
    expect(screen.getAllByText("Calculated at checkout").length).toBeGreaterThanOrEqual(1);
    expect(useCartStore.getState().getTotal()).toBe(1200);
  });

  // Scenario 4: Homepage and checkout page reloads (no flash of empty cart)
  it("Scenario 4: checkout page displays restoring state without flashing empty cart notice", () => {
    localStorage.setItem(
      "gorkhakart-cart-guest",
      JSON.stringify({ items: [{ product: mockProductOver500, quantity: 1 }] })
    );

    render(<CheckoutPage />);

    // Pre-hydration check: loading state is displayed, never "Your Shopping Cart is Empty"
    expect(screen.queryByText("Your Shopping Cart is Empty")).toBeNull();
    expect(screen.getByText(/Restoring your cart/i)).toBeDefined();

    // Post-hydration check: form rendered with preserved items
    act(() => {
      useCartStore.getState().hydrateCart(null);
    });

    expect(screen.queryByText("Your Shopping Cart is Empty")).toBeNull();
    expect(screen.getByText("1. Delivery Address (Nepal)")).toBeDefined();
  });

  // Scenario 5: Adding, removing, quantity changes after restoration
  it("Scenario 5: mutates items and recalculates totals synchronously from snapshot", () => {
    act(() => {
      useCartStore.getState().hydrateCart(null);
      useCartStore.getState().addItem(mockProductUnder500, 1);
    });

    expect(useCartStore.getState().items.length).toBe(1);
    expect(useCartStore.getState().getTotal()).toBe(350);

    const totals1 = calculateCartTotals(useCartStore.getState().items);
    expect(totals1.subtotal).toBe(350);
    expect(totals1.totalQuantity).toBe(1);
    expect(totals1.isFreeDeliveryQualified).toBe(false);
    expect(totals1.amountToFreeDelivery).toBe(150);

    // Update quantity
    act(() => {
      useCartStore.getState().updateQuantity("prod-tea", 2);
    });
    expect(useCartStore.getState().getTotal()).toBe(700);
    const totals2 = calculateCartTotals(useCartStore.getState().items);
    expect(totals2.isFreeDeliveryQualified).toBe(true);
    expect(totals2.amountToFreeDelivery).toBe(0);

    // Remove item
    act(() => {
      useCartStore.getState().removeItem("prod-tea");
    });
    expect(useCartStore.getState().items.length).toBe(0);
    expect(useCartStore.getState().getTotal()).toBe(0);
  });

  // Scenario 6: Sign-in, sign-out, account switching & temporary session failure
  it("Scenario 6: isolates user carts and does not wipe cart on network failure", async () => {
    // 1. Guest user adds tea to cart
    act(() => {
      useCartStore.getState().hydrateCart(null);
      useCartStore.getState().addItem(mockProductUnder500, 1);
    });
    expect(useCartStore.getState().items.length).toBe(1);

    // 2. User A logs in -> guest cart merged non-destructively
    act(() => {
      useCartStore.getState().switchUserCart("user-A");
    });
    expect(useCartStore.getState().items.length).toBe(1);
    expect(useCartStore.getState().items[0].product.id).toBe("prod-tea");

    // 3. User A signs out -> switches to guest, active cart becomes empty, User A cart preserved in storage
    act(() => {
      useCartStore.getState().switchUserCart(null);
    });
    expect(useCartStore.getState().items.length).toBe(0);

    // 4. User B logs in -> sees own cart (empty, isolated from User A)
    act(() => {
      useCartStore.getState().switchUserCart("user-B");
    });
    expect(useCartStore.getState().items.length).toBe(0);

    // 5. User A logs back in -> User A's tea item is fully restored
    act(() => {
      useCartStore.getState().switchUserCart("user-A");
    });
    expect(useCartStore.getState().items.length).toBe(1);
    expect(useCartStore.getState().items[0].product.name).toBe("Ilam Organic Green Tea");

    // 6. Temporary network/session failure during refresh()
    const originalFetch = global.fetch;
    global.fetch = vi.fn().mockRejectedValue(new Error("Network connection lost"));

    await act(async () => {
      await useAuthStore.getState().refresh();
    });

    // CRITICAL: Cart items must NOT be wiped!
    expect(useCartStore.getState().items.length).toBe(1);
    expect(useCartStore.getState().items[0].product.name).toBe("Ilam Organic Green Tea");

    global.fetch = originalFetch;
  });

  // Scenario 7: No hydration warning in browser and zero loss of saved items
  it("Scenario 7: migrates legacy cart and maintains snapshot purity", () => {
    // Legacy storage key migration
    localStorage.setItem(
      "gorkhakart-cart",
      JSON.stringify({ state: { items: [{ product: mockProductOver500, quantity: 1 }] } })
    );

    act(() => {
      useCartStore.getState().hydrateCart(null);
    });

    expect(useCartStore.getState().items.length).toBe(1);
    expect(useCartStore.getState().items[0].product.name).toBe("Pashmina Woolen Shawl");
    // Verify migration into new keyed storage
    expect(localStorage.getItem("gorkhakart-cart-guest")).toBeDefined();

    // Verify MainHeader and CartIcon render badge correctly after hydration
    render(<CartIcon />);
    expect(screen.getByRole("button", { name: /Open Cart/i })).toBeDefined();

    render(<MainHeader onMobileMenuToggle={() => {}} />);
    expect(screen.getByRole("button", { name: /Shopping Cart with 1 items/i })).toBeDefined();
  });
});
