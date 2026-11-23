"use client";

import { useEffect, useRef, useState, useCallback } from "react";

/**
 * Options for configuring debounce behavior.
 */
export interface DebounceOptions {
  /**
   * If true, the callback will be invoked on the leading edge of the timeout.
   * Default: false.
   */
  leading?: boolean;
  /**
   * If true, the callback will be invoked on the trailing edge of the timeout.
   * Default: true.
   */
  trailing?: boolean;
  /**
   * Maximum amount of time the callback is allowed to be delayed before invocation.
   */
  maxWait?: number;
}

/**
 * Debounced function wrapper interface providing control methods.
 */
export interface DebouncedFunction<T extends (...args: any[]) => any> {
  (...args: Parameters<T>): void;
  /** Cancels any pending scheduled execution */
  cancel: () => void;
  /** Immediately executes any pending scheduled execution */
  flush: () => void;
  /** Returns whether a debounced execution is currently pending */
  isPending: () => boolean;
}

/**
 * Hook to create a debounced version of a callback function.
 * Ref-stabilized to avoid stale closures, with leading/trailing execution and flush/cancel support.
 *
 * @param callback The function to debounce.
 * @param delayMs Delay in milliseconds (default: 300ms).
 * @param options Configuration for leading/trailing edges and maxWait.
 */
export function useDebouncedCallback<T extends (...args: any[]) => any>(
  callback: T,
  delayMs = 300,
  options: DebounceOptions = {}
): DebouncedFunction<T> {
  const { leading = false, trailing = true, maxWait } = options;

  const callbackRef = useRef<T>(callback);
  callbackRef.current = callback;

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const maxWaitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastArgsRef = useRef<Parameters<T> | null>(null);
  const lastCallTimeRef = useRef<number | null>(null);
  const isInvokedLeadingRef = useRef<boolean>(false);

  const clearTimers = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (maxWaitTimerRef.current !== null) {
      clearTimeout(maxWaitTimerRef.current);
      maxWaitTimerRef.current = null;
    }
  }, []);

  const cancel = useCallback(() => {
    clearTimers();
    lastArgsRef.current = null;
    lastCallTimeRef.current = null;
    isInvokedLeadingRef.current = false;
  }, [clearTimers]);

  const invoke = useCallback(() => {
    const args = lastArgsRef.current;
    cancel();
    if (args && callbackRef.current) {
      callbackRef.current(...args);
    }
  }, [cancel]);

  const flush = useCallback(() => {
    if (timerRef.current !== null || maxWaitTimerRef.current !== null) {
      invoke();
    }
  }, [invoke]);

  const isPending = useCallback((): boolean => {
    return timerRef.current !== null || maxWaitTimerRef.current !== null;
  }, []);

  const debounced = useCallback(
    (...args: Parameters<T>) => {
      lastArgsRef.current = args;
      lastCallTimeRef.current = Date.now();

      const shouldCallLeading = leading && !isPending();

      if (shouldCallLeading) {
        isInvokedLeadingRef.current = true;
        callbackRef.current(...args);
      }

      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
      }

      timerRef.current = setTimeout(() => {
        const canCallTrailing = trailing && (!shouldCallLeading || lastArgsRef.current !== null);
        if (canCallTrailing && (!leading || !isInvokedLeadingRef.current || lastArgsRef.current !== null)) {
          invoke();
        } else {
          cancel();
        }
      }, delayMs);

      if (maxWait !== undefined && maxWaitTimerRef.current === null) {
        maxWaitTimerRef.current = setTimeout(() => {
          if (trailing) {
            invoke();
          } else {
            cancel();
          }
        }, maxWait);
      }
    },
    [delayMs, leading, trailing, maxWait, isPending, invoke, cancel]
  );

  useEffect(() => {
    return () => {
      cancel();
    };
  }, [cancel]);

  const resultFn = debounced as DebouncedFunction<T>;
  resultFn.cancel = cancel;
  resultFn.flush = flush;
  resultFn.isPending = isPending;

  return resultFn;
}

/**
 * Hook to debounce a rapidly changing value (e.g. search input, query filters).
 * Returns the latest value after the quiet period has elapsed.
 *
 * @param value The value to debounce.
 * @param delayMs Delay in milliseconds (default: 300ms).
 */
export function useDebounce<T>(value: T, delayMs = 300): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delayMs);

    return () => {
      clearTimeout(timer);
    };
  }, [value, delayMs]);

  return debouncedValue;
}
