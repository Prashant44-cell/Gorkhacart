import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, act, fireEvent } from "@testing-library/react";
import nextConfig from "../../../next.config";
import HelpCenterPage from "@/app/help/page";
import AboutPage from "@/app/about/page";
import ProfilePage from "@/app/profile/page";
import CartPage from "@/app/cart/page";
import { Footer } from "../footer/Footer";
import { TopUtilityBar } from "../navigation/TopUtilityBar";
import { useCartStore } from "@/store/cart-store";
import { useAuthStore } from "@/store/authStore";
import type { Product } from "@gorkhakart/shared";

const mockPush = vi.fn();
const mockReplace = vi.fn();
const mockRouter = {
  push: mockPush,
  replace: mockReplace,
};

vi.mock("next/navigation", () => ({
  useRouter: () => mockRouter,
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("next/image", () => ({
  default: (props: any) => <img {...props} />,
}));

const mockNepaliProduct: Product = {
  id: "prod-nepal-dhaka",
  name: "Authentic Palpali Dhaka Topi",
  category: "Traditional Crafts",
  basePrice: 650,
  sku: "DHK-650",
  isActive: true,
  totalStock: 30,
  brand: "Palpali Weavers",
  description: "Handcrafted authentic Palpali Dhaka topi",
  images: ["/dhaka.png"],
  specs: { Origin: "Palpa, Nepal" },
  createdAt: new Date().toISOString(),
};

describe("404 Error Remediation, Link Routing & Cart Suite", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn().mockImplementation((url: string) => {
      return Promise.resolve({
        ok: true,
        json: async () => ({ data: [] }),
      });
    });
    useCartStore.setState({
      items: [],
      hasHydrated: true,
      isRestoring: false,
      activeUserId: null,
    });
    useAuthStore.setState({
      user: {
        id: "cust-test-1",
        email: "ram.shrestha@example.com",
        name: "Ram Shrestha",
        role: "customer",
      },
      ready: true,
    });
  });

  describe("1. Next.js E-Commerce Route Redirects (next.config.ts)", () => {
    it("configures standard e-commerce redirect aliases with correct destinations and status", async () => {
      expect(typeof nextConfig.redirects).toBe("function");
      const redirects = await nextConfig.redirects!();
      expect(Array.isArray(redirects)).toBe(true);

      const findRedirect = (source: string) =>
        redirects.find((r: any) => r.source === source);

      // Returns & Refunds aliases
      expect(findRedirect("/returns")).toEqual({
        source: "/returns",
        destination: "/refunds",
        permanent: true,
      });
      expect(findRedirect("/return-policy")).toEqual({
        source: "/return-policy",
        destination: "/refunds",
        permanent: true,
      });

      // Contact aliases
      expect(findRedirect("/contact")).toEqual({
        source: "/contact",
        destination: "/help#contact",
        permanent: false,
      });
      expect(findRedirect("/contact-us")).toEqual({
        source: "/contact-us",
        destination: "/help#contact",
        permanent: false,
      });

      // FAQ aliases
      expect(findRedirect("/faq")).toEqual({
        source: "/faq",
        destination: "/help",
        permanent: true,
      });
      expect(findRedirect("/faqs")).toEqual({
        source: "/faqs",
        destination: "/help",
        permanent: true,
      });

      // Shipping & Delivery aliases
      expect(findRedirect("/shipping")).toEqual({
        source: "/shipping",
        destination: "/help#shipping",
        permanent: false,
      });
      expect(findRedirect("/delivery")).toEqual({
        source: "/delivery",
        destination: "/help#shipping",
        permanent: false,
      });

      // Payment aliases
      expect(findRedirect("/payment")).toEqual({
        source: "/payment",
        destination: "/help#payment",
        permanent: false,
      });
      expect(findRedirect("/payments")).toEqual({
        source: "/payments",
        destination: "/help#payment",
        permanent: false,
      });

      // Products and Catalog aliases
      expect(findRedirect("/products")).toEqual({
        source: "/products",
        destination: "/catalog",
        permanent: true,
      });
      expect(findRedirect("/products/:id")).toEqual({
        source: "/products/:id",
        destination: "/catalog/:id",
        permanent: true,
      });
      expect(findRedirect("/product/:id")).toEqual({
        source: "/product/:id",
        destination: "/catalog/:id",
        permanent: true,
      });
      expect(findRedirect("/category/:slug")).toEqual({
        source: "/category/:slug",
        destination: "/catalog?category=:slug",
        permanent: true,
      });
      expect(findRedirect("/categories")).toEqual({
        source: "/categories",
        destination: "/catalog",
        permanent: true,
      });

      // Tracking aliases
      expect(findRedirect("/orders/track")).toEqual({
        source: "/orders/track",
        destination: "/track-order",
        permanent: true,
      });
      expect(findRedirect("/order-tracking")).toEqual({
        source: "/order-tracking",
        destination: "/track-order",
        permanent: true,
      });

      // Search alias
      expect(findRedirect("/search")).toEqual({
        source: "/search",
        destination: "/catalog",
        permanent: false,
      });
    });
  });

  describe("2. Help Page Anchors & Section Targets (help/page.tsx)", () => {
    it("renders all required in-page anchor sections matching navigation links", () => {
      const { container } = render(<HelpCenterPage />);

      // Verify explicit section anchors exist in DOM
      expect(container.querySelector("#how-to-buy")).not.toBeNull();
      expect(container.querySelector("#shipping")).not.toBeNull();
      expect(container.querySelector("#payment")).not.toBeNull();
      expect(container.querySelector("#returns")).not.toBeNull();
      expect(container.querySelector("#contact")).not.toBeNull();

      // Verify Quick Action tile links
      const returnsLink = container.querySelector('a[href="/refunds"]');
      expect(returnsLink).not.toBeNull();
      expect(returnsLink?.textContent).toContain("Returns & Refunds");

      const paymentLink = container.querySelector('a[href="#payment"]');
      expect(paymentLink).not.toBeNull();
      expect(paymentLink?.textContent).toContain("Payment Help");
    });
  });

  describe("3. About & Profile Page Anchors (about/page.tsx, profile/page.tsx)", () => {
    it("renders #story and #corporate sections in about/page.tsx", () => {
      const { container } = render(<AboutPage />);
      expect(container.querySelector("#story")).not.toBeNull();
      expect(container.querySelector("#corporate")).not.toBeNull();
      expect(container.querySelector("#corporate")?.textContent).toContain("Company & Legal Information");
      expect(container.querySelector("#corporate")?.textContent).toContain("284910/080/081");
      expect(container.querySelector("#corporate")?.textContent).toContain("120384747");
    });

    it("renders #orders, #wishlist, #reviews, #returns anchors in profile/page.tsx", async () => {
      let renderedContainer: HTMLElement;
      await act(async () => {
        const { container } = render(<ProfilePage />);
        renderedContainer = container;
      });
      expect(renderedContainer!.querySelector("#orders")).not.toBeNull();
      expect(renderedContainer!.querySelector("#wishlist")).not.toBeNull();
      expect(renderedContainer!.querySelector("#reviews")).not.toBeNull();
      expect(renderedContainer!.querySelector("#returns")).not.toBeNull();
    });
  });

  describe("4. Footer & Navigation Links Integrity", () => {
    it("renders blended 3-column Gorkhacart Footer with /refunds, /catalog, /profile, and policy links", () => {
      const { container } = render(<Footer />);

      // Verify all 3 columns and key destination links
      expect(container.textContent).toContain("Customer Care");
      expect(container.textContent).toContain("Explore Gorkhacart");
      expect(container.textContent).toContain("Policies & Accessibility");
      expect(container.textContent).toContain("Cash on Delivery");
      expect(container.textContent).toContain("Delivery availability and charges confirmed at checkout");

      expect(container.querySelector('a[href="/help"]')).not.toBeNull();
      expect(container.querySelector('a[href="/track-order"]')).not.toBeNull();
      expect(container.querySelector('a[href="/refunds"]')).not.toBeNull();
      expect(container.querySelector('a[href="/about"]')).not.toBeNull();
      expect(container.querySelector('a[href="/catalog"]')).not.toBeNull();
      expect(container.querySelector('a[href="/catalog?tag=made-in-nepal"]')).not.toBeNull();
      expect(container.querySelector('a[href="/profile"]')).not.toBeNull();
      expect(container.querySelector('a[href="/terms"]')).not.toBeNull();
      expect(container.querySelector('a[href="/privacy"]')).not.toBeNull();
      expect(container.querySelector('a[href="/cookies"]')).not.toBeNull();
      expect(container.querySelector('a[href="/accessibility"]')).not.toBeNull();
    });

    it("renders TopUtilityBar with /refunds link", () => {
      const { container } = render(<TopUtilityBar />);
      // Open help dropdown trigger
      const helpButton = screen.getByRole("button", { name: /help & support/i });
      fireEvent.click(helpButton);

      const refundLink = container.querySelector('a[href="/refunds"]');
      expect(refundLink).not.toBeNull();
      expect(refundLink?.textContent).toContain("Returns & Refunds Policy");
    });
  });

  describe("5. Dedicated /cart Page Functionality (cart/page.tsx)", () => {
    it("renders loading skeleton while cart is restoring from local storage", () => {
      useCartStore.setState({ isRestoring: true, hasHydrated: false, items: [] });
      render(<CartPage />);
      expect(screen.getByTestId("cart-loading-skeleton")).toBeDefined();
    });

    it("renders empty cart view with explore catalog link when items is empty", () => {
      useCartStore.setState({ isRestoring: false, hasHydrated: true, items: [] });
      render(<CartPage />);
      expect(screen.getByText("Your Shopping Cart is Empty")).toBeDefined();
      const exploreBtn = screen.getByRole("link", { name: /explore catalog/i });
      expect(exploreBtn.getAttribute("href")).toBe("/catalog");
    });

    it("renders populated cart items, calculates totals, and provides checkout link", () => {
      useCartStore.setState({
        isRestoring: false,
        hasHydrated: true,
        items: [{ product: mockNepaliProduct, quantity: 2 }],
      });

      render(<CartPage />);
      expect(screen.getByText("Authentic Palpali Dhaka Topi")).toBeDefined();
      expect(screen.getByText("Delivery Across Nepal")).toBeDefined();

      // Subtotal: 650 * 2 = 1300 (rendered in item row and in order summary)
      expect(screen.getAllByText("Rs. 1,300").length).toBe(2);
      // Grand Total: 1300 + 10 (platform) + 0 (free delivery) = 1310
      expect(screen.getByText("Rs. 1,310")).toBeDefined();

      const checkoutBtn = screen.getByRole("link", { name: /proceed to checkout/i });
      expect(checkoutBtn.getAttribute("href")).toBe("/checkout");
    });

    it("updates quantity and removes item correctly in /cart page", () => {
      useCartStore.setState({
        isRestoring: false,
        hasHydrated: true,
        items: [{ product: mockNepaliProduct, quantity: 1 }],
      });

      render(<CartPage />);
      const increaseBtn = screen.getByRole("button", {
        name: `Increase quantity of ${mockNepaliProduct.name}`,
      });
      act(() => {
        fireEvent.click(increaseBtn);
      });

      const stateAfterIncrease = useCartStore.getState();
      expect(stateAfterIncrease.items[0].quantity).toBe(2);

      const removeBtn = screen.getByRole("button", {
        name: `Remove ${mockNepaliProduct.name} from cart`,
      });
      act(() => {
        fireEvent.click(removeBtn);
      });

      const stateAfterRemove = useCartStore.getState();
      expect(stateAfterRemove.items.length).toBe(0);
    });
  });
});
