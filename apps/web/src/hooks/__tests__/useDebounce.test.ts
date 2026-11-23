import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useDebounce, useDebouncedCallback } from "../useDebounce";

describe("useDebounce", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns the initial value immediately on first render", () => {
    const { result } = renderHook(() => useDebounce("initial", 500));
    expect(result.current).toBe("initial");
  });

  it("updates value only after the delay period has elapsed", () => {
    const { result, rerender } = renderHook(
      ({ val, delay }) => useDebounce(val, delay),
      { initialProps: { val: "first", delay: 500 } }
    );

    expect(result.current).toBe("first");

    // Change value
    rerender({ val: "second", delay: 500 });
    expect(result.current).toBe("first");

    // Fast-forward partially
    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(result.current).toBe("first");

    // Fast-forward past delay
    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(result.current).toBe("second");
  });

  it("cancels pending update if value updates again before timer elapses", () => {
    const { result, rerender } = renderHook(
      ({ val }) => useDebounce(val, 500),
      { initialProps: { val: "one" } }
    );

    rerender({ val: "two" });
    act(() => {
      vi.advanceTimersByTime(300);
    });

    rerender({ val: "three" });
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(result.current).toBe("one");

    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(result.current).toBe("three");
  });
});

describe("useDebouncedCallback", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("debounces rapid callback invocations", () => {
    const fn = vi.fn();
    const { result } = renderHook(() => useDebouncedCallback(fn, 300));

    act(() => {
      result.current("a");
      result.current("b");
      result.current("c");
    });

    expect(fn).not.toHaveBeenCalled();
    expect(result.current.isPending()).toBe(true);

    act(() => {
      vi.advanceTimersByTime(300);
    });

    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith("c");
    expect(result.current.isPending()).toBe(false);
  });

  it("supports leading edge execution when leading: true", () => {
    const fn = vi.fn();
    const { result } = renderHook(() =>
      useDebouncedCallback(fn, 300, { leading: true, trailing: false })
    );

    act(() => {
      result.current("first");
      result.current("second");
    });

    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith("first");

    act(() => {
      vi.advanceTimersByTime(300);
    });

    // Trailing is false, so no additional call
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("cancels scheduled call with cancel()", () => {
    const fn = vi.fn();
    const { result } = renderHook(() => useDebouncedCallback(fn, 300));

    act(() => {
      result.current("cancelled");
    });
    expect(result.current.isPending()).toBe(true);

    act(() => {
      result.current.cancel();
    });
    expect(result.current.isPending()).toBe(false);

    act(() => {
      vi.advanceTimersByTime(300);
    });

    expect(fn).not.toHaveBeenCalled();
  });

  it("immediately executes pending call with flush()", () => {
    const fn = vi.fn();
    const { result } = renderHook(() => useDebouncedCallback(fn, 300));

    act(() => {
      result.current("flushed");
    });

    act(() => {
      result.current.flush();
    });

    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith("flushed");
    expect(result.current.isPending()).toBe(false);
  });

  it("avoids stale closures by keeping ref to latest callback", () => {
    let captured = "v1";
    const { result, rerender } = renderHook(
      ({ val }) =>
        useDebouncedCallback(() => {
          captured = val;
        }, 300),
      { initialProps: { val: "v1" } }
    );

    act(() => {
      result.current();
    });

    rerender({ val: "v2" });

    act(() => {
      vi.advanceTimersByTime(300);
    });

    expect(captured).toBe("v2");
  });
});
