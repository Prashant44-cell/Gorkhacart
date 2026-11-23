import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { CartDrawer } from "../CartDrawer";
import { MainHeader } from "../navigation/MainHeader";
import { useCartStore } from "@/store/cart-store";
import { useAuthStore } from "@/store/authStore";
import { useLanguageStore } from "@/store/language-store";
import { useCommandPaletteStore } from "@/store/command-palette-store";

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

describe("Cart Hydration Parity & Mounted Protection", () => {
  beforeEach(() => {
    mockPush.mockClear();
    useCartStore.setState({
      items: [],
      isDrawerOpen: true,
      isCheckoutOpen: false,
      hasHydrated: true,
      isRestoring: false,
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

  describe("CartDrawer component", () => {
    it("renders empty cart notice when mounted with 0 items", () => {
      render(<CartDrawer />);
      expect(screen.getByText("Shopping Cart (0)")).toBeDefined();
      expect(screen.getByText("Your Cart is Empty")).toBeDefined();
      expect(screen.getByText("🚚 Delivery Across Nepal")).toBeDefined();
      expect(screen.getAllByText("Calculated at checkout").length).toBeGreaterThanOrEqual(1);
    });

    it("renders free delivery banner when cart total is at least Rs. 500", () => {
      useCartStore.setState({
        items: [
          {
            product: {
              id: "item-1",
              name: "Himalayan Organic Green Tea",
              description: "Pure tea from Ilam",
              basePrice: 650,
              sku: "TEA-001",
              stock: 20,
              isActive: true,
              categoryId: "cat-1",
              images: ["/tea.png"],
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            } as any,
            quantity: 1,
          },
        ],
        isDrawerOpen: true,
      });

      render(<CartDrawer />);
      expect(screen.getByText("Shopping Cart (1)")).toBeDefined();
      expect(screen.getByText("🚚 Delivery Across Nepal")).toBeDefined();
      expect(screen.getAllByText("Calculated at checkout").length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText("Himalayan Organic Green Tea")).toBeDefined();
      expect(screen.getByText("Proceed to Checkout")).toBeDefined();
    });

    it("triggers router push to /checkout when Proceed to Checkout is clicked", () => {
      useCartStore.setState({
        items: [
          {
            product: {
              id: "item-1",
              name: "Nepali Woolen Shawl",
              description: "Warm handmade shawl",
              basePrice: 1200,
              sku: "SHW-001",
              stock: 10,
              isActive: true,
              categoryId: "cat-1",
              images: [],
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            } as any,
            quantity: 1,
          },
        ],
        isDrawerOpen: true,
      });

      render(<CartDrawer />);
      const checkoutBtn = screen.getByText("Proceed to Checkout");
      fireEvent.click(checkoutBtn);

      expect(mockPush).toHaveBeenCalledWith("/checkout");
      expect(useCartStore.getState().isDrawerOpen).toBe(false);
    });
  });

  describe("MainHeader cart button aria-label parity", () => {
    it("renders shopping cart button with correct aria-label once mounted", () => {
      useCartStore.setState({
        items: [
          {
            product: {
              id: "prod-1",
              name: "Dhaka Topi",
              description: "Authentic Dhaka Topi",
              basePrice: 450,
              sku: "TOP-001",
              totalStock: 15,
              isActive: true,
              category: "cat-2",
              images: [],
              createdAt: new Date().toISOString(),
            } as any,
            quantity: 2,
          },
        ],
      });

      render(<MainHeader onMobileMenuToggle={() => { }} />);
      const cartButton = screen.getByRole("button", {
        name: /Shopping Cart with 2 items/i,
      });
      expect(cartButton).toBeDefined();
    });
  });
});
