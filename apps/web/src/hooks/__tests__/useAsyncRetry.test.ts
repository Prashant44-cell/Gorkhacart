import { describe, it, expect, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import {
  useAsyncRetry,
  calculateJitterDelay,
  defaultRetryIf,
} from "../useAsyncRetry";

describe("calculateJitterDelay", () => {
  it("calculates exponential backoff without jitter correctly", () => {
    expect(calculateJitterDelay(0, 1000, 10000, false)).toBe(1000);
    expect(calculateJitterDelay(1, 1000, 10000, false)).toBe(2000);
    expect(calculateJitterDelay(2, 1000, 10000, false)).toBe(4000);
    expect(calculateJitterDelay(3, 1000, 10000, false)).toBe(8000);
    // Capped at maxDelay
    expect(calculateJitterDelay(4, 1000, 10000, false)).toBe(10000);
  });

  it("produces values within [0, backoff] with Full Jitter", () => {
    for (let attempt = 0; attempt < 5; attempt++) {
      const delay = calculateJitterDelay(attempt, 500, 5000, true);
      const maxPossible = Math.min(5000, 500 * Math.pow(2, attempt));
      expect(delay).toBeGreaterThanOrEqual(0);
      expect(delay).toBeLessThanOrEqual(maxPossible);
    }
  });
});

describe("defaultRetryIf", () => {
  it("retries on HTTP 5xx server errors", () => {
    expect(defaultRetryIf({ status: 500 })).toBe(true);
    expect(defaultRetryIf({ status: 502 })).toBe(true);
    expect(defaultRetryIf({ status: 503 })).toBe(true);
    expect(defaultRetryIf({ response: { status: 504 } })).toBe(true);
  });

  it("skips HTTP 4xx client errors", () => {
    expect(defaultRetryIf({ status: 400 })).toBe(false);
    expect(defaultRetryIf({ status: 401 })).toBe(false);
    expect(defaultRetryIf({ status: 403 })).toBe(false);
    expect(defaultRetryIf({ status: 404 })).toBe(false);
    expect(defaultRetryIf({ response: { status: 422 } })).toBe(false);
  });

  it("retries network and timeout errors", () => {
    expect(defaultRetryIf(new Error("NetworkError when attempting to fetch"))).toBe(true);
    expect(defaultRetryIf(new Error("Connection timeout"))).toBe(true);
    expect(defaultRetryIf(new Error("ECONNREFUSED"))).toBe(true);
  });

  it("does not retry user aborted errors", () => {
    const abortErr = new Error("The operation was aborted");
    abortErr.name = "AbortError";
    expect(defaultRetryIf(abortErr)).toBe(false);
  });
});

describe("useAsyncRetry hook", () => {
  it("resolves immediately on first attempt if successful", async () => {
    const asyncFn = vi.fn().mockResolvedValue("success-data");
    const { result } = renderHook(() => useAsyncRetry(asyncFn));

    let res: any;
    await act(async () => {
      res = await result.current.execute();
    });

    expect(res).toBe("success-data");
    expect(result.current.data).toBe("success-data");
    expect(result.current.error).toBeNull();
    expect(result.current.attempt).toBe(0);
    expect(asyncFn).toHaveBeenCalledTimes(1);
  });

  it("retries on transient failure and recovers", async () => {
    const asyncFn = vi
      .fn()
      .mockRejectedValueOnce(new Error("Network timeout"))
      .mockResolvedValueOnce("recovered-data");

    const onRetry = vi.fn();
    const { result } = renderHook(() =>
      useAsyncRetry(asyncFn, {
        maxAttempts: 3,
        baseDelayMs: 10,
        maxDelayMs: 50,
        jitter: false,
        onRetry,
      })
    );

    let res: any;
    await act(async () => {
      res = await result.current.execute();
    });

    expect(res).toBe("recovered-data");
    expect(asyncFn).toHaveBeenCalledTimes(2);
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(onRetry).toHaveBeenCalledWith(1, expect.any(Error), 10);
  });

  it("exhausts retries and sets error when all attempts fail", async () => {
    const error = new Error("Server down");
    const asyncFn = vi.fn().mockRejectedValue(error);

    const { result } = renderHook(() =>
      useAsyncRetry(asyncFn, {
        maxAttempts: 2,
        baseDelayMs: 5,
        jitter: false,
      })
    );

    await act(async () => {
      await expect(result.current.execute()).rejects.toThrow("Server down");
    });

    expect(asyncFn).toHaveBeenCalledTimes(3); // Initial + 2 retries
    expect(result.current.error?.message).toBe("Server down");
  });

  it("does not retry if retryIf returns false", async () => {
    const forbiddenErr = { status: 403, message: "Forbidden" };
    const asyncFn = vi.fn().mockRejectedValue(forbiddenErr);

    const { result } = renderHook(() =>
      useAsyncRetry(asyncFn, {
        maxAttempts: 3,
      })
    );

    await act(async () => {
      await expect(result.current.execute()).rejects.toMatchObject(forbiddenErr);
    });

    expect(asyncFn).toHaveBeenCalledTimes(1); // 0 retries
  });

  it("cancels backoff timer without hanging the returned promise", async () => {
    const asyncFn = vi.fn().mockRejectedValue(new Error("Network glitch"));
    const { result } = renderHook(() =>
      useAsyncRetry(asyncFn, {
        maxAttempts: 3,
        baseDelayMs: 1000,
        jitter: false,
      })
    );

    let executePromise: Promise<unknown>;
    act(() => {
      executePromise = result.current.execute();
    });

    // Wait until retry backoff has begun
    await vi.waitFor(() => {
      expect(result.current.isRetrying).toBe(true);
    });

    // Cancel while in backoff sleep
    act(() => {
      result.current.cancel();
    });

    // Promise must reject immediately, not hang forever
    await act(async () => {
      await expect(executePromise).rejects.toThrow("Execution cancelled");
    });
    expect(result.current.isLoading).toBe(false);
    expect(result.current.isRetrying).toBe(false);
  });

  it("executes cleanly when triggered immediately after cancellation", async () => {
    let callCount = 0;
    const asyncFn = vi.fn().mockImplementation(async () => {
      callCount += 1;
      if (callCount === 1) throw new Error("First failure");
      return "second-success";
    });

    const { result } = renderHook(() =>
      useAsyncRetry(asyncFn, {
        maxAttempts: 3,
        baseDelayMs: 500,
        jitter: false,
      })
    );

    let firstPromise: Promise<unknown>;
    act(() => {
      firstPromise = result.current.execute();
    });

    await vi.waitFor(() => {
      expect(result.current.isRetrying).toBe(true);
    });

    // Cancel first
    await act(async () => {
      result.current.cancel();
      await expect(firstPromise).rejects.toThrow("Execution cancelled");
    });

    // Immediately run second
    let secondResult: any;
    await act(async () => {
      secondResult = await result.current.execute();
    });

    expect(secondResult).toBe("second-success");
  });
});
