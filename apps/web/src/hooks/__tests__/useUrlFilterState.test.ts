import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useUrlFilterState, type FilterFieldConfig } from "../useUrlFilterState";

const mockPush = vi.fn();
const mockReplace = vi.fn();
let currentSearchString = "";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
  }),
  usePathname: () => "/admin/orders",
  useSearchParams: () => new URLSearchParams(currentSearchString),
}));

describe("useUrlFilterState hook (Feature 12)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mockPush.mockClear();
    mockReplace.mockClear();
    currentSearchString = "";
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const fields: FilterFieldConfig[] = [
    { key: "search", type: "string", defaultValue: "" },
    { key: "status", type: "array", defaultValue: [] },
    { key: "minPrice", type: "number", defaultValue: 0 },
    { key: "verifiedOnly", type: "boolean", defaultValue: false },
  ];

  it("initializes filters from empty query parameters", () => {
    const { result } = renderHook(() =>
      useUrlFilterState({ fields, debounceMs: 0 })
    );

    expect(result.current.filters.search).toBe("");
    expect(result.current.filters.status).toEqual([]);
    expect(result.current.filters.minPrice).toBe(0);
    expect(result.current.filters.verifiedOnly).toBe(false);
    expect(result.current.activeFilterCount).toBe(0);
  });

  it("initializes filters from existing URL search parameters", () => {
    currentSearchString = "search=yak&status=delivered,shipped&minPrice=500&verifiedOnly=true";

    const { result } = renderHook(() =>
      useUrlFilterState({ fields, debounceMs: 0 })
    );

    expect(result.current.filters.search).toBe("yak");
    expect(result.current.filters.status).toEqual(["delivered", "shipped"]);
    expect(result.current.filters.minPrice).toBe(500);
    expect(result.current.filters.verifiedOnly).toBe(true);
    expect(result.current.activeFilterCount).toBe(4);
  });

  it("updates filter and replaces URL with serialized parameters", () => {
    const { result } = renderHook(() =>
      useUrlFilterState({ fields, debounceMs: 0, replace: true })
    );

    act(() => {
      result.current.setFilter("verifiedOnly", true);
    });

    expect(result.current.filters.verifiedOnly).toBe(true);
    expect(mockReplace).toHaveBeenCalledWith("/admin/orders?verifiedOnly=true", {
      scroll: false,
    });
  });

  it("debounces string input changes before updating URL", () => {
    const { result } = renderHook(() =>
      useUrlFilterState({ fields, debounceMs: 300, replace: true })
    );

    act(() => {
      result.current.setFilter("search", "nepal");
    });

    // Local state updates immediately
    expect(result.current.filters.search).toBe("nepal");
    // URL update is debounced
    expect(mockReplace).not.toHaveBeenCalled();

    // Fast-forward debounce delay
    act(() => {
      vi.advanceTimersByTime(300);
    });

    expect(mockReplace).toHaveBeenCalledWith("/admin/orders?search=nepal", {
      scroll: false,
    });
  });

  it("resets individual filter and resets all filters cleanly", () => {
    currentSearchString = "search=khukuri&verifiedOnly=true";

    const { result } = renderHook(() =>
      useUrlFilterState({ fields, debounceMs: 0, replace: true })
    );

    expect(result.current.activeFilterCount).toBe(2);

    act(() => {
      result.current.resetFilter("search");
    });

    expect(result.current.filters.search).toBe("");
    expect(result.current.filters.verifiedOnly).toBe(true);

    act(() => {
      result.current.resetAllFilters();
    });

    expect(result.current.filters.search).toBe("");
    expect(result.current.filters.verifiedOnly).toBe(false);
    expect(result.current.activeFilterCount).toBe(0);
  });

  it("prevents debounced filter update from clobbering concurrent filter updates (Finding 1)", () => {
    const { result } = renderHook(() =>
      useUrlFilterState({ fields, debounceMs: 300, replace: true })
    );

    // 1. User types in search (debounced at 300ms)
    act(() => {
      result.current.setFilter("search", "tea");
    });

    expect(mockReplace).not.toHaveBeenCalled();

    // 2. User toggles verifiedOnly at 100ms (non-debounced)
    act(() => {
      vi.advanceTimersByTime(100);
      result.current.setFilter("verifiedOnly", true);
    });

    // verifiedOnly was pushed
    expect(mockReplace).toHaveBeenCalled();
    const callsAt100 = mockReplace.mock.calls.length;
    expect(mockReplace.mock.calls[callsAt100 - 1][0]).toContain("verifiedOnly=true");

    // 3. Debounce timer for search fires at 300ms (advance another 200ms)
    act(() => {
      vi.advanceTimersByTime(200);
    });

    // The freshest searchParamsString (including verifiedOnly=true) was used; verifiedOnly was not clobbered
    const finalCall = mockReplace.mock.calls[mockReplace.mock.calls.length - 1];
    expect(finalCall[0]).toContain("verifiedOnly=true");
    expect(finalCall[0]).toContain("search=tea");
    expect(result.current.filters.verifiedOnly).toBe(true);
    expect(result.current.filters.search).toBe("tea");
  });
});
