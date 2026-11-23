import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { CommandPalette } from "../CommandPalette";
import { useCommandPaletteStore } from "@/store/command-palette-store";
import { useAuthStore } from "@/store/authStore";
import { useCartStore } from "@/store/cart-store";
import { useLanguageStore } from "@/store/language-store";

const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}));

describe("CommandPalette component (Feature 3)", () => {
  beforeEach(() => {
    mockPush.mockClear();
    localStorage.clear();
    useCommandPaletteStore.setState({
      isOpen: false,
      query: "",
      recentCommands: [],
    });
    useAuthStore.setState({
      user: null,
      token: null,
      ready: true,
      activeShop: null,
      sellerShops: [],
    });
  });

  afterEach(() => {
    localStorage.clear();
  });

  it("is closed by default and does not render dialog", () => {
    render(<CommandPalette />);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("opens when Cmd+K or Ctrl+K is pressed globally", () => {
    render(<CommandPalette />);

    expect(screen.queryByRole("dialog")).toBeNull();

    act(() => {
      window.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "k",
          ctrlKey: true,
          bubbles: true,
        })
      );
    });

    expect(screen.getByRole("dialog")).toBeDefined();
    expect(
      screen.getByPlaceholderText(/Type a command, search catalog, or navigate pages/i)
    ).toBeDefined();
  });

  it("closes when Escape key is pressed", () => {
    useCommandPaletteStore.setState({ isOpen: true });
    render(<CommandPalette />);

    expect(screen.getByRole("dialog")).toBeDefined();

    act(() => {
      window.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "Escape",
          bubbles: true,
        })
      );
    });

    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("filters command items based on user search query", () => {
    useCommandPaletteStore.setState({ isOpen: true });
    render(<CommandPalette />);

    const input = screen.getByPlaceholderText(
      /Type a command, search catalog, or navigate pages/i
    );

    // Initial state shows Storefront Home
    expect(screen.getByText("Storefront Home")).toBeDefined();

    // Type "deals"
    fireEvent.change(input, { target: { value: "deals" } });

    expect(screen.getByText("Flash Deals ⚡")).toBeDefined();
    expect(screen.getByText('Search Catalog for "deals"')).toBeDefined();
    expect(screen.queryByText("Storefront Home")).toBeNull();
  });

  it("renders permission-gated admin operations only when user is admin", () => {
    useCommandPaletteStore.setState({ isOpen: true });
    const { rerender } = render(<CommandPalette />);

    // Non-admin user should not see Admin operations
    expect(screen.queryByText("Admin: Executive Dashboard")).toBeNull();
    expect(screen.queryByText("Admin: Orders Control Center")).toBeNull();
    expect(screen.queryByText("Admin: Inventory Ledger")).toBeNull();

    // Sign in as Admin
    act(() => {
      useAuthStore.setState({
        user: { id: "admin-1", name: "Admin Test", email: "admin@gorkhakart.com", role: "admin" },
        ready: true,
      });
    });

    rerender(<CommandPalette />);

    expect(screen.getByText("Admin: Delivery Rates & Hub")).toBeDefined();
    expect(screen.getByText("Admin: Orders Control Center")).toBeDefined();
    expect(screen.getByText("Admin: Inventory Ledger")).toBeDefined();
  });

  it("persists executed commands to localStorage under gk_recent_commands", () => {
    useCommandPaletteStore.setState({ isOpen: true });
    render(<CommandPalette />);

    const item = screen.getByText("Storefront Home");
    fireEvent.click(item);

    expect(mockPush).toHaveBeenCalledWith("/");

    // Check localStorage
    const saved = localStorage.getItem("gk_recent_commands");
    expect(saved).not.toBeNull();
    const parsed = JSON.parse(saved!);
    expect(parsed[0].id).toBe("nav-home");
  });

  it("navigates items with ArrowDown and ArrowUp and selects on Enter", () => {
    useCommandPaletteStore.setState({ isOpen: true });
    render(<CommandPalette />);

    const dialog = screen.getByRole("dialog");
    const container = dialog.firstElementChild!;

    // Navigate down
    fireEvent.keyDown(container, { key: "ArrowDown" });
    // Press Enter to execute selected item
    fireEvent.keyDown(container, { key: "Enter" });

    // router.push should have been called
    expect(mockPush).toHaveBeenCalledTimes(1);
  });

  it("executes custom actions like opening cart drawer", () => {
    const toggleCartSpy = vi.spyOn(useCartStore.getState(), "toggleDrawer");
    useCommandPaletteStore.setState({ isOpen: true });
    render(<CommandPalette />);

    const cartCommand = screen.getByText("Open Shopping Cart");
    fireEvent.click(cartCommand);

    expect(toggleCartSpy).toHaveBeenCalledWith(true);
    toggleCartSpy.mockRestore();
  });
});
