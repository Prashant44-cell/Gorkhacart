import { describe, it, expect } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useListSelection } from "../useListSelection";

interface TestItem {
  id: string;
  name: string;
}

const mockItems: TestItem[] = [
  { id: "1", name: "Item One" },
  { id: "2", name: "Item Two" },
  { id: "3", name: "Item Three" },
  { id: "4", name: "Item Four" },
];

describe("useListSelection hook (Feature 10)", () => {
  it("initializes with empty selection and handles single item selection", () => {
    const { result } = renderHook(() =>
      useListSelection<TestItem>({
        items: mockItems,
        getItemId: (it) => it.id,
      })
    );

    expect(result.current.selectedCount).toBe(0);
    expect(result.current.isAllSelected).toBe(false);
    expect(result.current.isIndeterminate).toBe(false);

    act(() => {
      result.current.selectOne("2");
    });

    expect(result.current.isSelected("2")).toBe(true);
    expect(result.current.isSelected("1")).toBe(false);
    expect(result.current.selectedCount).toBe(1);
    expect(result.current.isIndeterminate).toBe(true);
    expect(result.current.isAllSelected).toBe(false);
  });

  it("handles toggleSelect to add and remove items", () => {
    const { result } = renderHook(() =>
      useListSelection<TestItem>({
        items: mockItems,
        getItemId: (it) => it.id,
      })
    );

    act(() => {
      result.current.toggleSelect("3");
    });
    expect(result.current.isSelected("3")).toBe(true);

    act(() => {
      result.current.toggleSelect("3");
    });
    expect(result.current.isSelected("3")).toBe(false);
    expect(result.current.selectedCount).toBe(0);
  });

  it("handles Shift+Click range selection across items", () => {
    const { result } = renderHook(() =>
      useListSelection<TestItem>({
        items: mockItems,
        getItemId: (it) => it.id,
      })
    );

    // Click row 0 (index 0)
    act(() => {
      result.current.toggleSelect("1", 0, false);
    });
    expect(result.current.selectedCount).toBe(1);

    // Shift-click row 2 (index 2)
    act(() => {
      result.current.toggleSelect("3", 2, true);
    });

    // Should have selected row 0, 1, 2 ("1", "2", "3")
    expect(result.current.isSelected("1")).toBe(true);
    expect(result.current.isSelected("2")).toBe(true);
    expect(result.current.isSelected("3")).toBe(true);
    expect(result.current.isSelected("4")).toBe(false);
    expect(result.current.selectedCount).toBe(3);
  });

  it("handles selectAll, deselectAll, and toggleSelectAll", () => {
    const { result } = renderHook(() =>
      useListSelection<TestItem>({
        items: mockItems,
        getItemId: (it) => it.id,
      })
    );

    act(() => {
      result.current.selectAll();
    });

    expect(result.current.selectedCount).toBe(4);
    expect(result.current.isAllSelected).toBe(true);
    expect(result.current.isIndeterminate).toBe(false);
    expect(result.current.selectedItems.length).toBe(4);

    act(() => {
      result.current.toggleSelectAll();
    });

    expect(result.current.selectedCount).toBe(0);
    expect(result.current.isAllSelected).toBe(false);
    expect(result.current.isIndeterminate).toBe(false);
  });

  it("initializes with initialSelectedIds when provided", () => {
    const { result } = renderHook(() =>
      useListSelection<TestItem>({
        items: mockItems,
        getItemId: (it) => it.id,
        initialSelectedIds: ["2", "4"],
      })
    );

    expect(result.current.selectedCount).toBe(2);
    expect(result.current.isSelected("2")).toBe(true);
    expect(result.current.isSelected("4")).toBe(true);
    expect(result.current.isIndeterminate).toBe(true);
  });

  it("returns a defensive copy of selectedIds to prevent external mutation corruption (Finding 5)", () => {
    const { result } = renderHook(() =>
      useListSelection<TestItem>({
        items: mockItems,
        getItemId: (it) => it.id,
        initialSelectedIds: ["1"],
      })
    );

    expect(result.current.selectedCount).toBe(1);
    expect(result.current.isSelected("1")).toBe(true);

    // Attempt to corrupt internal state by directly mutating the returned Set
    result.current.selectedIds.add("rogue-id");
    result.current.selectedIds.delete("1");

    // Internal hook state remains uncorrupted
    expect(result.current.isSelected("1")).toBe(true);
    expect(result.current.isSelected("rogue-id")).toBe(false);
    expect(result.current.selectedCount).toBe(1);

    // Subsequent normal action still functions correctly
    act(() => {
      result.current.selectOne("2");
    });

    expect(result.current.isSelected("1")).toBe(true);
    expect(result.current.isSelected("2")).toBe(true);
    expect(result.current.isSelected("rogue-id")).toBe(false);
    expect(result.current.selectedCount).toBe(2);
  });
});
