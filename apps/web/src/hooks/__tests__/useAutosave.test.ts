import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useAutosave, deepEqual } from "../useAutosave";

describe("deepEqual", () => {
  it("compares primitive values correctly", () => {
    expect(deepEqual(1, 1)).toBe(true);
    expect(deepEqual(1, 2)).toBe(false);
    expect(deepEqual("nepal", "nepal")).toBe(true);
    expect(deepEqual(null, null)).toBe(true);
    expect(deepEqual(null, undefined)).toBe(false);
  });

  it("compares dates and regexes correctly", () => {
    const d1 = new Date(1700000000000);
    const d2 = new Date(1700000000000);
    const d3 = new Date(1700000000001);
    expect(deepEqual(d1, d2)).toBe(true);
    expect(deepEqual(d1, d3)).toBe(false);

    expect(deepEqual(/gorkha/i, /gorkha/i)).toBe(true);
    expect(deepEqual(/gorkha/i, /gorkha/g)).toBe(false);
  });

  it("compares deep nested objects and arrays", () => {
    const obj1 = { a: 1, b: [2, { c: "test" }], d: { active: true } };
    const obj2 = { a: 1, b: [2, { c: "test" }], d: { active: true } };
    const obj3 = { a: 1, b: [2, { c: "different" }], d: { active: true } };

    expect(deepEqual(obj1, obj2)).toBe(true);
    expect(deepEqual(obj1, obj3)).toBe(false);
  });

  it("compares DAG structures with shared references correctly without false positives", () => {
    const shared = { id: 100, label: "Shared Data" };
    const obj1 = { slotA: shared, slotB: shared };
    const obj2 = { slotA: { id: 100, label: "Shared Data" }, slotB: { id: 999, label: "Different" } };
    const obj3 = { slotA: { id: 100, label: "Shared Data" }, slotB: { id: 100, label: "Shared Data" } };

    // obj1 vs obj2: slotB differs -> must be false
    expect(deepEqual(obj1, obj2)).toBe(false);
    // obj1 vs obj3: structurally identical -> must be true
    expect(deepEqual(obj1, obj3)).toBe(true);
  });

  it("handles symmetric and asymmetric cyclic references correctly", () => {
    // Symmetric cycles
    const a: Record<string, unknown> = { val: 1 };
    a.self = a;
    const b: Record<string, unknown> = { val: 1 };
    b.self = b;
    expect(deepEqual(a, b)).toBe(true);

    // Asymmetric cycle vs finite structure
    const c: Record<string, unknown> = { val: 1, self: { val: 1, self: null } };
    expect(deepEqual(a, c)).toBe(false);

    // Different values in cycle
    const d: Record<string, unknown> = { val: 2 };
    d.self = d;
    expect(deepEqual(a, d)).toBe(false);
  });
});

describe("useAutosave hook", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    window.localStorage.clear();
  });

  it("starts in idle status and marks dirty on change", () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    const { result, rerender } = renderHook(
      ({ data }) =>
        useAutosave({
          data,
          onSave,
          debounceMs: 1500,
        }),
      { initialProps: { data: { name: "Original Title" } } }
    );

    expect(result.current.status).toBe("idle");
    expect(result.current.isDirty).toBe(false);

    // Update data
    rerender({ data: { name: "Edited Title" } });

    expect(result.current.status).toBe("dirty");
    expect(result.current.isDirty).toBe(true);
    expect(onSave).not.toHaveBeenCalled();
  });

  it("triggers debounced save after 1500ms and transitions to saved", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    const { result, rerender } = renderHook(
      ({ data }) =>
        useAutosave({
          data,
          onSave,
          debounceMs: 1500,
          storageKey: "test-draft-key",
        }),
      { initialProps: { data: { name: "Original Title" } } }
    );

    rerender({ data: { name: "Edited Title" } });

    // Draft should be backed up to localStorage
    const savedDraft = result.current.restoreDraft();
    expect(savedDraft).toEqual({ name: "Edited Title" });

    // Advance timers by debounce duration
    await act(async () => {
      vi.advanceTimersByTime(1500);
    });

    expect(onSave).toHaveBeenCalledWith({ name: "Edited Title" });
    expect(result.current.status).toBe("saved");
    expect(result.current.isDirty).toBe(false);
    expect(result.current.lastSavedAt).toBeInstanceOf(Date);
  });

  it("supports manual saveNow() immediately", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    const { result, rerender } = renderHook(
      ({ data }) =>
        useAutosave({
          data,
          onSave,
          debounceMs: 5000,
        }),
      { initialProps: { data: { price: 100 } } }
    );

    rerender({ data: { price: 200 } });
    expect(result.current.isDirty).toBe(true);

    await act(async () => {
      await result.current.saveNow();
    });

    expect(onSave).toHaveBeenCalledWith({ price: 200 });
    expect(result.current.status).toBe("saved");
  });

  it("sets error status if onSave fails", async () => {
    const onSave = vi.fn().mockRejectedValue(new Error("Save failed"));
    const { result, rerender } = renderHook(
      ({ data }) =>
        useAutosave({
          data,
          onSave,
          debounceMs: 500,
        }),
      { initialProps: { data: { count: 0 } } }
    );

    rerender({ data: { count: 5 } });

    await act(async () => {
      vi.advanceTimersByTime(500);
    });

    expect(result.current.status).toBe("error");
    expect(result.current.error?.message).toBe("Save failed");
  });

  it("detects dirty state when a shared DAG property is modified", () => {
    const shared = { quantity: 1 };
    const initial = { item1: shared, item2: shared };
    const onSave = vi.fn().mockResolvedValue(undefined);

    const { result, rerender } = renderHook(
      ({ data }) => useAutosave({ data, onSave, debounceMs: 1500 }),
      { initialProps: { data: initial } }
    );

    expect(result.current.isDirty).toBe(false);

    // Modify item2 to have different data
    rerender({ data: { item1: shared, item2: { quantity: 5 } } });
    expect(result.current.isDirty).toBe(true);
  });
});
