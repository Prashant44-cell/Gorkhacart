import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { DataTable, sanitizeCsvValue, type ColumnDef } from "../DataTable";

interface MockProduct {
  id: string;
  name: string;
  category: string;
  price: number;
}

const testData: MockProduct[] = [
  { id: "1", name: "Himalayan Yak Cheese", category: "Food", price: 1200 },
  { id: "2", name: "Pashmina Shawl", category: "Apparel", price: 4500 },
  { id: "3", name: "Ilam Organic Black Tea", category: "Beverage", price: 650 },
  { id: "4", name: "Khukuri Traditional Knife", category: "Crafts", price: 3200 },
  { id: "5", name: "Handmade Lokta Paper", category: "Crafts", price: 350 },
];

const testColumns: ColumnDef<MockProduct>[] = [
  {
    id: "name",
    header: "Product Name",
    accessorKey: "name",
    sortable: true,
  },
  {
    id: "category",
    header: "Category",
    accessorKey: "category",
    sortable: true,
  },
  {
    id: "price",
    header: "Price (NPR)",
    accessorKey: "price",
    sortable: true,
    cell: ({ value }: any) => <span>Rs. {value}</span>,
  },
];

describe("DataTable component & CWE-1236 Sanitizer (Feature 11)", () => {
  describe("sanitizeCsvValue (CWE-1236 Formula Injection Protection)", () => {
    it("neutralizes dangerous formula prefixes (=, +, -, @, \\t, \\r)", () => {
      expect(sanitizeCsvValue("=SUM(A1:A10)")).toBe("\"'=SUM(A1:A10)\"");
      expect(sanitizeCsvValue("+12345")).toBe("\"'+12345\"");
      expect(sanitizeCsvValue("-99999")).toBe("\"'-99999\"");
      expect(sanitizeCsvValue("@cmd|' /C calc'!A0")).toBe("\"'@cmd|' /C calc'!A0\"");
      expect(sanitizeCsvValue("\tMaliciousTab")).toBe("\"'\tMaliciousTab\"");
      expect(sanitizeCsvValue(" =cmd")).toBe("\"' =cmd\"");
    });

    it("escapes quotes and handles standard benign values cleanly", () => {
      expect(sanitizeCsvValue("Standard Item")).toBe('"Standard Item"');
      expect(sanitizeCsvValue('Item "Special"')).toBe('"Item ""Special"""');
      expect(sanitizeCsvValue(1234)).toBe('"1234"');
      expect(sanitizeCsvValue(null)).toBe('""');
      expect(sanitizeCsvValue(undefined)).toBe('""');
    });
  });

  describe("DataTable rendering & features", () => {
    it("renders column headers and table rows correctly", () => {
      render(
        <DataTable
          data={testData}
          columns={testColumns}
          getRowId={(p) => p.id}
        />
      );

      expect(screen.getByText("Product Name")).toBeDefined();
      expect(screen.getByText("Category")).toBeDefined();
      expect(screen.getByText("Price (NPR)")).toBeDefined();

      expect(screen.getByText("Himalayan Yak Cheese")).toBeDefined();
      expect(screen.getByText("Pashmina Shawl")).toBeDefined();
      expect(screen.getByText("Rs. 1200")).toBeDefined();
    });

    it("sorts rows when sortable column header is clicked", () => {
      render(
        <DataTable
          data={testData}
          columns={testColumns}
          getRowId={(p) => p.id}
        />
      );

      const priceHeaderBtn = screen.getByRole("button", { name: /Price \(NPR\)/i });

      // Click to sort ascending (lowest price first: Lokta Paper 350)
      fireEvent.click(priceHeaderBtn);
      const rowsAsc = screen.getAllByRole("row");
      expect(rowsAsc[1]?.textContent).toContain("Handmade Lokta Paper");

      // Click to sort descending (highest price first: Pashmina Shawl 4500)
      fireEvent.click(priceHeaderBtn);
      const rowsDesc = screen.getAllByRole("row");
      expect(rowsDesc[1]?.textContent).toContain("Pashmina Shawl");
    });

    it("filters records via global search input", () => {
      render(
        <DataTable
          data={testData}
          columns={testColumns}
          getRowId={(p) => p.id}
        />
      );

      const searchInput = screen.getByPlaceholderText("Search records...");
      fireEvent.change(searchInput, { target: { value: "Tea" } });

      expect(screen.getByText("Ilam Organic Black Tea")).toBeDefined();
      expect(screen.queryByText("Pashmina Shawl")).toBeNull();
    });

    it("renders NoResultsState when search matches 0 items and clears search", () => {
      render(
        <DataTable
          data={testData}
          columns={testColumns}
          getRowId={(p) => p.id}
        />
      );

      const searchInput = screen.getByPlaceholderText("Search records...");
      fireEvent.change(searchInput, { target: { value: "NonExistentTermXYZ" } });

      expect(
        screen.getByText('No results for "NonExistentTermXYZ"')
      ).toBeDefined();

      const clearButtons = screen.getAllByRole("button", { name: /Clear search/i });
      fireEvent.click(clearButtons[0]!);

      expect(screen.getByText("Himalayan Yak Cheese")).toBeDefined();
    });

    it("handles row selection and master checkbox", () => {
      const handleSelectionChange = vi.fn();
      render(
        <DataTable
          data={testData}
          columns={testColumns}
          getRowId={(p) => p.id}
          enableRowSelection={true}
          onSelectionChange={handleSelectionChange}
        />
      );

      const masterCheckbox = screen.getByLabelText("Select all rows");
      fireEvent.click(masterCheckbox);

      expect(handleSelectionChange).toHaveBeenCalled();
    });

    it("renders EmptyState when input data array is empty", () => {
      render(
        <DataTable
          data={[]}
          columns={testColumns}
          getRowId={(p: any) => p.id}
        />
      );

      expect(screen.getByText("No records available")).toBeDefined();
    });

    it("renders TableSkeleton when loading is true", () => {
      render(
        <DataTable
          data={testData}
          columns={testColumns}
          loading={true}
        />
      );

      expect(screen.getByRole("status", { name: /Loading table data/i })).toBeDefined();
    });

    it("toggles column visibility from the column menu", () => {
      render(
        <DataTable
          data={testData}
          columns={testColumns}
          getRowId={(p) => p.id}
          enableColumnVisibility={true}
        />
      );

      const colBtn = screen.getByRole("button", { name: /Columns/i });
      fireEvent.click(colBtn);

      const categoryCheckbox = screen.getByLabelText("Category");
      expect(categoryCheckbox).toBeDefined();

      // Uncheck category column
      fireEvent.click(categoryCheckbox);
      expect(screen.queryByRole("columnheader", { name: /^Category$/i })).toBeNull();
    });

    it("handles null and undefined values in sort comparator with strict antisymmetry (Finding 3)", () => {
      interface NullableItem {
        id: string;
        name: string;
        rating: number | null | undefined;
      }

      const mixedData: NullableItem[] = [
        { id: "1", name: "Product Alpha", rating: null },
        { id: "2", name: "Product Beta", rating: 4.5 },
        { id: "3", name: "Product Gamma", rating: undefined },
        { id: "4", name: "Product Delta", rating: 2.0 },
      ];

      const columns: ColumnDef<NullableItem>[] = [
        { id: "name", header: "Name", accessorKey: "name" },
        { id: "rating", header: "Rating", accessorKey: "rating", sortable: true },
      ];

      render(
        <DataTable
          data={mixedData}
          columns={columns}
          getRowId={(p) => p.id}
        />
      );

      const ratingHeader = screen.getByRole("button", { name: /Rating/i });

      // Click to sort ascending: valid numbers first (Delta 2.0, Beta 4.5), null/undefined at end
      fireEvent.click(ratingHeader);
      const rowsAsc = screen.getAllByRole("row");
      expect(rowsAsc[1]?.textContent).toContain("Product Delta");
      expect(rowsAsc[2]?.textContent).toContain("Product Beta");

      // Click to sort descending: valid numbers first descending (Beta 4.5, Delta 2.0), null/undefined at end
      fireEvent.click(ratingHeader);
      const rowsDesc = screen.getAllByRole("row");
      expect(rowsDesc[1]?.textContent).toContain("Product Beta");
      expect(rowsDesc[2]?.textContent).toContain("Product Delta");
    });
  });
});
