import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { FilterChips, type FilterChip } from "../FilterChips";

describe("FilterChips component (Feature 12)", () => {
  it("returns null when chips array is empty", () => {
    const { container } = render(
      <FilterChips chips={[]} onClearAll={vi.fn()} />
    );
    expect(container.firstChild).toBeNull();
  });

  it("renders active filter chips with label, value, and individual clear triggers", () => {
    const handleRemoveStatus = vi.fn();
    const handleRemoveCategory = vi.fn();
    const handleClearAll = vi.fn();

    const chips: FilterChip[] = [
      {
        key: "status",
        label: "Status",
        valueDisplay: "Delivered",
        onRemove: handleRemoveStatus,
      },
      {
        key: "category",
        label: "Category",
        valueDisplay: "Herbs & Spices",
        onRemove: handleRemoveCategory,
      },
    ];

    render(
      <FilterChips chips={chips} onClearAll={handleClearAll} />
    );

    expect(screen.getByText("Active Filters:")).toBeDefined();
    expect(screen.getByText("Delivered")).toBeDefined();
    expect(screen.getByText("Herbs & Spices")).toBeDefined();

    // Click remove button for Status
    const removeStatusBtn = screen.getByLabelText("Remove filter Status: Delivered");
    fireEvent.click(removeStatusBtn);
    expect(handleRemoveStatus).toHaveBeenCalledTimes(1);

    // Click Clear all
    const clearAllBtn = screen.getByRole("button", { name: /Clear all/i });
    fireEvent.click(clearAllBtn);
    expect(handleClearAll).toHaveBeenCalledTimes(1);
  });
});
