"use client";

import { useEffect, useRef, useState, useCallback } from "react";

/**
 * Options for configuring throttle behavior.
 */
export interface ThrottleOptions {
  /**
   * If true, the callback will be invoked on the leading edge of the timeout.
   * Default: true.
   */
  leading?: boolean;
  /**
   * If true, the callback will be invoked on the trailing edge of the timeout.
   * Default: true.
   */
  trailing?: boolean;
}

/**
 * Throttled function wrapper interface providing control methods.
 */
export interface ThrottledFunction<T extends (...args: any[]) => any> {
  (...args: Parameters<T>): void;
  /** Cancels any pending scheduled trailing execution */
  cancel: () => void;
  /** Returns whether a trailing execution is currently pending */
  isPending: () => boolean;
}

/**
 * Hook to create a throttled callback function that limits execution to at most
 * once every `intervalMs` milliseconds.
 *
 * @param callback Function to throttle.
 * @param intervalMs Minimum duration between executions in ms (default: 300ms).
 * @param options Configuration for leading and trailing invocations.
 */
export function useThrottledCallback<T extends (...args: any[]) => any>(
  callback: T,
  intervalMs = 300,
  options: ThrottleOptions = {}
): ThrottledFunction<T> {
  const { leading = true, trailing = true } = options;

  const callbackRef = useRef<T>(callback);
  callbackRef.current = callback;

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastExecTimeRef = useRef<number>(0);
  const lastArgsRef = useRef<Parameters<T> | null>(null);

  const cancel = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    lastArgsRef.current = null;
  }, []);

  const isPending = useCallback((): boolean => {
    return timerRef.current !== null;
  }, []);

  const throttled = useCallback(
    (...args: Parameters<T>) => {
      const now = Date.now();
      const elapsed = now - lastExecTimeRef.current;
      lastArgsRef.current = args;

      const execute = () => {
        lastExecTimeRef.current = Date.now();
        if (lastArgsRef.current) {
          callbackRef.current(...lastArgsRef.current);
          lastArgsRef.current = null;
        }
      };

      if (lastExecTimeRef.current === 0 && !leading) {
        lastExecTimeRef.current = now;
      }

      if (elapsed >= intervalMs) {
        if (timerRef.current !== null) {
          clearTimeout(timerRef.current);
          timerRef.current = null;
        }
        execute();
      } else if (trailing && timerRef.current === null) {
        const remaining = intervalMs - elapsed;
        timerRef.current = setTimeout(() => {
          timerRef.current = null;
          execute();
        }, remaining);
      }
    },
    [intervalMs, leading, trailing]
  );

  useEffect(() => {
    return () => {
      cancel();
    };
  }, [cancel]);

  const resultFn = throttled as ThrottledFunction<T>;
  resultFn.cancel = cancel;
  resultFn.isPending = isPending;

  return resultFn;
}

/**
 * Hook to throttle a rapidly changing value (e.g. scroll offset, viewport width).
 * Returns the throttled value updated at most once per interval.
 *
 * @param value The value to throttle.
 * @param intervalMs Throttle interval in milliseconds (default: 300ms).
 * @param options Configuration for leading and trailing updates.
 */
export function useThrottle<T>(value: T, intervalMs = 300, options: ThrottleOptions = {}): T {
  const [throttledValue, setThrottledValue] = useState<T>(value);
  const throttledUpdate = useThrottledCallback(
    (nextVal: T) => {
      setThrottledValue(nextVal);
    },
    intervalMs,
    options
  );

  useEffect(() => {
    throttledUpdate(value);
  }, [value, throttledUpdate]);

  return throttledValue;
}

/**
 * Hook to throttle an event callback using requestAnimationFrame.
 * Ideal for 60fps/120fps smooth animations, parallax effects, or high-frequency scroll handlers.
 *
 * @param callback Function to invoke once per animation frame.
 */
export function useAnimationFrameThrottle<T extends (...args: any[]) => any>(
  callback: T
): ((...args: Parameters<T>) => void) & { cancel: () => void } {
  const callbackRef = useRef<T>(callback);
  callbackRef.current = callback;

  const rafIdRef = useRef<number | null>(null);
  const latestArgsRef = useRef<Parameters<T> | null>(null);

  const cancel = useCallback(() => {
    if (rafIdRef.current !== null && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    latestArgsRef.current = null;
  }, []);

  const throttled = useCallback(
    (...args: Parameters<T>) => {
      latestArgsRef.current = args;

      if (rafIdRef.current === null && typeof requestAnimationFrame === "function") {
        rafIdRef.current = requestAnimationFrame(() => {
          rafIdRef.current = null;
          if (latestArgsRef.current) {
            callbackRef.current(...latestArgsRef.current);
            latestArgsRef.current = null;
          }
        });
      }
    },
    []
  );

  useEffect(() => {
    return () => {
      cancel();
    };
  }, [cancel]);

  const result = throttled as ((...args: Parameters<T>) => void) & { cancel: () => void };
  result.cancel = cancel;
  return result;
}
