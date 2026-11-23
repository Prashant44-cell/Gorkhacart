import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { AdminSidebar } from "../AdminSidebar";

let currentPath = "/admin";
let currentSearchString = "";

vi.mock("next/navigation", () => ({
  usePathname: () => currentPath,
  useSearchParams: () => new URLSearchParams(currentSearchString),
}));

describe("AdminSidebar component (Feature 4)", () => {
  beforeEach(() => {
    currentPath = "/admin";
    currentSearchString = "";
  });

  it("renders all administrative navigation items", () => {
    render(
      <AdminSidebar
        isCollapsed={false}
        onToggleCollapse={vi.fn()}
        mobileOpen={false}
        onCloseMobile={vi.fn()}
      />
    );

    expect(screen.getAllByText("Orders Management").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Inventory Ledger").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Delivery Rates & Hub").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Manage Catalog").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Delivery Partners").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Storefront View").length).toBeGreaterThan(0);

    // Verify removed sections are absent from simplified Admin sidebar
    expect(screen.queryByText("Executive Overview")).toBeNull();
    expect(screen.queryByText("7 Provinces Delivery")).toBeNull();
    expect(screen.queryByText("Database & Backups")).toBeNull();
  });

  it("highlights active tab based on searchParams", () => {
    currentPath = "/admin";
    currentSearchString = "tab=orders";

    render(
      <AdminSidebar
        isCollapsed={false}
        onToggleCollapse={vi.fn()}
        mobileOpen={false}
        onCloseMobile={vi.fn()}
      />
    );

    const ordersLinks = screen.getAllByRole("link", { name: /Orders Management/i });
    expect(ordersLinks.length).toBeGreaterThan(0);
    expect(ordersLinks[0].getAttribute("aria-current")).toBe("page");
  });

  it("triggers collapse toggle callback on button click", () => {
    const handleToggle = vi.fn();
    render(
      <AdminSidebar
        isCollapsed={false}
        onToggleCollapse={handleToggle}
        mobileOpen={false}
        onCloseMobile={vi.fn()}
      />
    );

    const collapseBtn = screen.getByRole("button", { name: /Collapse admin sidebar/i });
    fireEvent.click(collapseBtn);
    expect(handleToggle).toHaveBeenCalledTimes(1);
  });

  it("renders tooltips in collapsed mode", () => {
    render(
      <AdminSidebar
        isCollapsed={true}
        onToggleCollapse={vi.fn()}
        mobileOpen={false}
        onCloseMobile={vi.fn()}
      />
    );

    const tooltips = screen.getAllByRole("tooltip");
    expect(tooltips.length).toBeGreaterThan(0);
    expect(tooltips.some((t) => t.textContent?.includes("Orders Management"))).toBe(true);
  });

  it("renders mobile drawer and calls onCloseMobile when close button is clicked", () => {
    const handleCloseMobile = vi.fn();
    render(
      <AdminSidebar
        isCollapsed={false}
        onToggleCollapse={vi.fn()}
        mobileOpen={true}
        onCloseMobile={handleCloseMobile}
      />
    );

    const closeBtn = screen.getByRole("button", { name: /Close admin navigation menu/i });
    fireEvent.click(closeBtn);
    expect(handleCloseMobile).toHaveBeenCalledTimes(1);
  });
});
