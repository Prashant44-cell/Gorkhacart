import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import {
  useThrottle,
  useThrottledCallback,
  useAnimationFrameThrottle,
} from "../useThrottle";

describe("useThrottledCallback", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("executes immediately on leading edge and throttles intermediate invocations", () => {
    const fn = vi.fn();
    const { result } = renderHook(() =>
      useThrottledCallback(fn, 500, { leading: true, trailing: true })
    );

    act(() => {
      result.current(1);
    });
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith(1);

    // Call again within throttle interval
    act(() => {
      result.current(2);
      result.current(3);
    });
    expect(fn).toHaveBeenCalledTimes(1);
    expect(result.current.isPending()).toBe(true);

    // Advance past throttle interval
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(fn).toHaveBeenCalledTimes(2);
    expect(fn).toHaveBeenLastCalledWith(3);
    expect(result.current.isPending()).toBe(false);
  });

  it("cancels trailing execution with cancel()", () => {
    const fn = vi.fn();
    const { result } = renderHook(() =>
      useThrottledCallback(fn, 500, { leading: true, trailing: true })
    );

    act(() => {
      result.current("initial");
      result.current("trailing");
    });
    expect(fn).toHaveBeenCalledTimes(1);
    expect(result.current.isPending()).toBe(true);

    act(() => {
      result.current.cancel();
    });
    expect(result.current.isPending()).toBe(false);

    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(fn).toHaveBeenCalledTimes(1);
  });
});

describe("useThrottle", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns initial value immediately", () => {
    const { result } = renderHook(() => useThrottle(100, 500));
    expect(result.current).toBe(100);
  });

  it("throttles rapidly updating values", () => {
    const { result, rerender } = renderHook(
      ({ val }) => useThrottle(val, 500),
      { initialProps: { val: 1 } }
    );

    expect(result.current).toBe(1);

    rerender({ val: 2 });
    rerender({ val: 3 });

    act(() => {
      vi.advanceTimersByTime(250);
    });
    // Intermediate update not yet triggered
    expect(result.current).toBe(1);

    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(result.current).toBe(3);
  });
});

describe("useAnimationFrameThrottle", () => {
  it("schedules invocation via requestAnimationFrame", () => {
    let frameCallback: ((time: number) => void) | null = null;
    vi.stubGlobal("requestAnimationFrame", (cb: (time: number) => void) => {
      frameCallback = cb;
      return 42;
    });
    vi.stubGlobal("cancelAnimationFrame", vi.fn());

    const fn = vi.fn();
    const { result } = renderHook(() => useAnimationFrameThrottle(fn));

    act(() => {
      result.current("frame1");
      result.current("frame2");
    });

    expect(fn).not.toHaveBeenCalled();
    expect(frameCallback).not.toBeNull();

    act(() => {
      if (frameCallback) (frameCallback as (time: number) => void)(100);
    });

    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith("frame2");

    vi.unstubAllGlobals();
  });
});
