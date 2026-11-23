import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ResponsiveTable, ResponsiveTableColumn } from "@/components/admin/ResponsiveTable";

interface MockOrder {
  id: string;
  orderNumber: string;
  customer: string;
  amount: string;
  status: string;
}

const mockOrders: MockOrder[] = [
  {
    id: "ord-1",
    orderNumber: "GK-9021",
    customer: "Sita Sharma",
    amount: "NPR 4,500",
    status: "Delivered",
  },
  {
    id: "ord-2",
    orderNumber: "GK-9022",
    customer: "Ram Bahadur",
    amount: "NPR 1,200",
    status: "Pending",
  },
];

const columns: ResponsiveTableColumn<MockOrder>[] = [
  {
    key: "orderNumber",
    header: "Order #",
    isPrimary: true,
  },
  {
    key: "customer",
    header: "Customer",
  },
  {
    key: "amount",
    header: "Total Payable",
  },
  {
    key: "status",
    header: "Status",
    isBadge: true,
    render: (item) => (
      <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
        {item.status}
      </span>
    ),
  },
];

describe("ResponsiveTable component (Feature 18)", () => {
  it("renders desktop table with headers and row values", () => {
    render(
      <ResponsiveTable
        data={mockOrders}
        columns={columns}
        keyExtractor={(item) => item.id}
      />
    );

    // Desktop table checks
    expect(screen.getByRole("table")).toBeDefined();
    expect(screen.getAllByText("GK-9021").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Sita Sharma").length).toBeGreaterThan(0);
    expect(screen.getAllByText("NPR 4,500").length).toBeGreaterThan(0);
  });

  it("renders mobile touch-friendly card list with role='list'", () => {
    render(
      <ResponsiveTable
        data={mockOrders}
        columns={columns}
        keyExtractor={(item) => item.id}
      />
    );

    const mobileList = screen.getByRole("list", { name: /Records list/i });
    expect(mobileList).toBeDefined();

    const cardItems = screen.getAllByRole("listitem");
    expect(cardItems.length).toBe(2);
  });

  it("renders custom action buttons with mobile touch targets", () => {
    const handleDispatch = vi.fn();

    render(
      <ResponsiveTable
        data={mockOrders}
        columns={columns}
        keyExtractor={(item) => item.id}
        renderActions={(item) => (
          <button
            type="button"
            onClick={() => handleDispatch(item.id)}
            className="min-h-[44px] px-4 py-2 bg-sky-500 text-white rounded-xl text-xs font-bold"
          >
            Dispatch {item.orderNumber}
          </button>
        )}
      />
    );

    const actionButtons = screen.getAllByRole("button", { name: /Dispatch GK-9021/i });
    expect(actionButtons.length).toBeGreaterThan(0);

    fireEvent.click(actionButtons[0]);
    expect(handleDispatch).toHaveBeenCalledWith("ord-1");
  });

  it("renders empty state when data array is empty", () => {
    render(
      <ResponsiveTable
        data={[]}
        columns={columns}
        keyExtractor={(item) => item.id}
        emptyMessage="No Orders Available"
        emptySubtitle="Check back later for new shipments."
      />
    );

    expect(screen.getByText("No Orders Available")).toBeDefined();
    expect(screen.getByText("Check back later for new shipments.")).toBeDefined();
  });

  it("renders loading indicator when isLoading is true", () => {
    render(
      <ResponsiveTable
        data={[]}
        columns={columns}
        keyExtractor={(item) => item.id}
        isLoading={true}
      />
    );

    expect(screen.getByText("Loading records...")).toBeDefined();
  });
});
