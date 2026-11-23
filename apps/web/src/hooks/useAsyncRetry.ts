"use client";

import { useState, useRef, useCallback, useEffect } from "react";

/**
 * Configuration options for async retry operations.
 */
export interface RetryConfig {
  /** Maximum number of retry attempts before rejecting (default: 3) */
  maxAttempts?: number;
  /** Base delay in milliseconds for exponential backoff (default: 1000ms) */
  baseDelayMs?: number;
  /** Maximum delay ceiling in milliseconds (default: 10000ms) */
  maxDelayMs?: number;
  /** Whether to apply Full Jitter to avoid synchronized retry stampedes (default: true) */
  jitter?: boolean;
  /**
   * Predicate determining if an error should trigger a retry.
   * By default, retries network errors and 5xx responses, while skipping 4xx client errors.
   */
  retryIf?: (error: unknown, attempt: number) => boolean;
  /** Optional callback triggered on each retry attempt with the error and calculated delay */
  onRetry?: (attempt: number, error: unknown, nextDelayMs: number) => void;
}

/**
 * Return interface for the useAsyncRetry hook.
 */
export interface UseAsyncRetryResult<TData, TArgs extends any[]> {
  /** Execute the async operation with automatic retry */
  execute: (...args: TArgs) => Promise<TData>;
  /** Resolved data from the most recent successful execution */
  data: TData | null;
  /** Error from the most recent failure, if all retries are exhausted or retry was aborted */
  error: Error | null;
  /** Indicates whether the initial execution is in progress */
  isLoading: boolean;
  /** Indicates whether an automated retry backoff delay is currently running */
  isRetrying: boolean;
  /** Current attempt counter (0 for initial try, 1+ for retries) */
  attempt: number;
  /** Reset state to idle */
  reset: () => void;
  /** Abort any pending retry timeouts */
  cancel: () => void;
}

/**
 * Calculates exponential backoff delay with Full Jitter:
 * t_backoff = min(maxDelay, baseDelay * 2^attempt)
 * t_actual = random(0, t_backoff)
 */
export function calculateJitterDelay(
  attempt: number,
  baseDelayMs = 1000,
  maxDelayMs = 10000,
  jitter = true
): number {
  const exponential = baseDelayMs * Math.pow(2, attempt);
  const backoff = Math.min(maxDelayMs, exponential);
  if (!jitter) {
    return Math.round(backoff);
  }
  // Full Jitter: uniform random value in [0, backoff]
  return Math.round(Math.random() * backoff);
}

/**
 * Default heuristic for retryable errors:
 * Retries network errors, timeouts, and HTTP 5xx responses.
 * Skips 4xx client errors (400 Bad Request, 401 Unauthorized, 403 Forbidden, 404 Not Found, 422 Unprocessable).
 */
export function defaultRetryIf(error: unknown): boolean {
  if (!error) return false;

  // Check Axios or Fetch Response error status
  const maybeHttpError = error as {
    status?: number;
    statusCode?: number;
    response?: { status?: number };
  };

  const status =
    maybeHttpError.status ??
    maybeHttpError.statusCode ??
    maybeHttpError.response?.status;

  if (typeof status === "number") {
    // Skip 4xx client errors
    if (status >= 400 && status < 500) {
      return false;
    }
    // Retry 5xx server errors
    if (status >= 500) {
      return true;
    }
  }

  // Check for common network or timeout errors
  if (error instanceof Error) {
    const msg = error.message.toLowerCase();
    const name = error.name.toLowerCase();
    if (
      name.includes("abort") ||
      msg.includes("abort") ||
      msg.includes("cancel")
    ) {
      return false; // Explicitly cancelled
    }
    if (
      msg.includes("network") ||
      msg.includes("fetch") ||
      msg.includes("timeout") ||
      msg.includes("econnrefused") ||
      msg.includes("etimedout") ||
      msg.includes("connection")
    ) {
      return true;
    }
  }

  // Default to retrying unknown errors
  return true;
}

/**
 * Hook to execute asynchronous operations with exponential backoff and Full Jitter.
 *
 * @param asyncFn Async function to execute.
 * @param config Retry configuration options.
 */
export function useAsyncRetry<TData, TArgs extends any[] = []>(
  asyncFn: (...args: TArgs) => Promise<TData>,
  config: RetryConfig = {}
): UseAsyncRetryResult<TData, TArgs> {
  const {
    maxAttempts = 3,
    baseDelayMs = 1000,
    maxDelayMs = 10000,
    jitter = true,
    retryIf = defaultRetryIf,
    onRetry,
  } = config;

  const [data, setData] = useState<TData | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isRetrying, setIsRetrying] = useState<boolean>(false);
  const [attempt, setAttempt] = useState<number>(0);

  const asyncFnRef = useRef(asyncFn);
  asyncFnRef.current = asyncFn;

  const onRetryRef = useRef(onRetry);
  onRetryRef.current = onRetry;

  const retryIfRef = useRef(retryIf);
  retryIfRef.current = retryIf;

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isCancelledRef = useRef<boolean>(false);
  const delayCancelRejectRef = useRef<((reason: Error) => void) | null>(null);
  const executionIdRef = useRef<number>(0);

  const cancel = useCallback(() => {
    isCancelledRef.current = true;
    executionIdRef.current += 1;
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (delayCancelRejectRef.current !== null) {
      delayCancelRejectRef.current(new Error("Execution cancelled"));
      delayCancelRejectRef.current = null;
    }
    setIsRetrying(false);
    setIsLoading(false);
  }, []);

  const reset = useCallback(() => {
    cancel();
    setData(null);
    setError(null);
    setAttempt(0);
  }, [cancel]);

  useEffect(() => {
    return () => {
      cancel();
    };
  }, [cancel]);

  const execute = useCallback(
    async (...args: TArgs): Promise<TData> => {
      cancel();
      const currentExecutionId = ++executionIdRef.current;
      isCancelledRef.current = false;
      setIsLoading(true);
      setError(null);

      const isAborted = () =>
        currentExecutionId !== executionIdRef.current || isCancelledRef.current;

      let currentAttempt = 0;

      while (!isAborted()) {
        setAttempt(currentAttempt);
        try {
          const result = await asyncFnRef.current(...args);
          if (isAborted()) {
            throw new Error("Execution cancelled");
          }
          setData(result);
          setError(null);
          setIsLoading(false);
          setIsRetrying(false);
          return result;
        } catch (err: unknown) {
          if (isAborted()) {
            throw err;
          }

          let wrappedError: Error;
          if (err instanceof Error) {
            wrappedError = err;
          } else if (typeof err === "object" && err !== null) {
            const customMsg = (err as { message?: string }).message || String(err);
            wrappedError = Object.assign(new Error(customMsg), err);
          } else {
            wrappedError = new Error(String(err));
          }

          const shouldRetry =
            currentAttempt < maxAttempts &&
            retryIfRef.current(err, currentAttempt);

          if (!shouldRetry) {
            setError(wrappedError);
            setIsLoading(false);
            setIsRetrying(false);
            throw wrappedError;
          }

          const delay = calculateJitterDelay(
            currentAttempt,
            baseDelayMs,
            maxDelayMs,
            jitter
          );

          if (onRetryRef.current) {
            onRetryRef.current(currentAttempt + 1, err, delay);
          }

          currentAttempt += 1;
          setIsRetrying(true);

          await new Promise<void>((resolve, reject) => {
            delayCancelRejectRef.current = (reason: Error) => {
              reject(reason);
            };
            timerRef.current = setTimeout(() => {
              timerRef.current = null;
              delayCancelRejectRef.current = null;
              resolve();
            }, delay);
          });
        }
      }

      throw new Error("Execution cancelled");
    },
    [baseDelayMs, cancel, jitter, maxAttempts, maxDelayMs]
  );

  return {
    execute,
    data,
    error,
    isLoading,
    isRetrying,
    attempt,
    reset,
    cancel,
  };
}
