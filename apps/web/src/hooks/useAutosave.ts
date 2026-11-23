"use client";

import { useEffect, useRef, useState, useCallback } from "react";

/**
 * Deep equality comparison for detecting dirty form/data state.
 * Employs pairwise cycle detection using WeakMap<object, WeakSet<object>>
 * to correctly handle Directed Acyclic Graphs (DAGs), shared references,
 * and asymmetric cyclic structures without false positives or infinite recursion.
 */
export function deepEqual(
  a: unknown,
  b: unknown,
  visited = new WeakMap<object, WeakSet<object>>()
): boolean {
  if (Object.is(a, b)) return true;

  if (typeof a !== "object" || a === null || typeof b !== "object" || b === null) {
    return false;
  }

  // Handle Dates
  if (a instanceof Date && b instanceof Date) {
    return a.getTime() === b.getTime();
  }
  if (a instanceof Date || b instanceof Date) {
    return false;
  }

  // Handle RegExps
  if (a instanceof RegExp && b instanceof RegExp) {
    return a.toString() === b.toString();
  }
  if (a instanceof RegExp || b instanceof RegExp) {
    return false;
  }

  // Pairwise cyclic reference protection
  const objA = a as object;
  const objB = b as object;

  let aSet = visited.get(objA);
  if (aSet?.has(objB)) {
    return true;
  }
  let bSet = visited.get(objB);
  if (bSet?.has(objA)) {
    return true;
  }

  if (!aSet) {
    aSet = new WeakSet();
    visited.set(objA, aSet);
  }
  aSet.add(objB);

  if (!bSet) {
    bSet = new WeakSet();
    visited.set(objB, bSet);
  }
  bSet.add(objA);

  // Handle Arrays
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (!deepEqual(a[i], b[i], visited)) return false;
    }
    return true;
  }

  if (Array.isArray(a) !== Array.isArray(b)) {
    return false;
  }

  const keysA = Object.keys(a as Record<string, unknown>);
  const keysB = Object.keys(b as Record<string, unknown>);

  if (keysA.length !== keysB.length) return false;

  for (const key of keysA) {
    if (!Object.prototype.hasOwnProperty.call(b, key)) return false;
    if (
      !deepEqual(
        (a as Record<string, unknown>)[key],
        (b as Record<string, unknown>)[key],
        visited
      )
    ) {
      return false;
    }
  }

  return true;
}

/**
 * Status lifecycle states for autosave.
 */
export type AutosaveStatus = "idle" | "dirty" | "saving" | "saved" | "error";

/**
 * Configuration options for the useAutosave hook.
 */
export interface UseAutosaveOptions<T> {
  /** The data to observe and automatically save */
  data: T;
  /** Async or sync callback to persist data */
  onSave: (data: T) => Promise<void> | void;
  /** Debounce delay before triggering save (default: 1500ms) */
  debounceMs?: number;
  /** Alias for debounceMs */
  intervalMs?: number;
  /** Whether autosave is currently active (default: true) */
  enabled?: boolean;
  /** Local storage key for persistent draft backup across page reloads */
  storageKey?: string;
  /** Custom comparison function (default: deepEqual) */
  compareFn?: (prev: T, current: T) => boolean;
  /** Whether to warn the user on navigation if unsaved changes exist (default: true) */
  warnOnUnsaved?: boolean;
  /** Optional initial baseline data; defaults to first received data */
  initialData?: T;
}

/**
 * Result returned by the useAutosave hook.
 */
export interface UseAutosaveResult<T> {
  /** Current autosave status */
  status: AutosaveStatus;
  /** Whether current data differs from the last saved state */
  isDirty: boolean;
  /** Whether a save request is currently in flight */
  isSaving: boolean;
  /** Timestamp of the last successful save */
  lastSavedAt: Date | null;
  /** Error from the most recent failed save */
  error: Error | null;
  /** Manually trigger an immediate save */
  saveNow: () => Promise<void>;
  /** Restore saved draft from localStorage if available */
  restoreDraft: () => T | null;
  /** Remove saved draft from localStorage */
  clearDraft: () => void;
  /** Mark current state as clean / pristine */
  markPristine: (newData?: T) => void;
}

/**
 * Hook to guard against navigating away when unsaved changes exist.
 * Intercepts beforeunload (tab/browser close) and internal link clicks.
 */
export function useNavigationGuard(
  shouldWarn: boolean,
  options: {
    enabled?: boolean;
    message?: string;
    onConfirm?: () => void;
  } = {}
): void {
  const {
    enabled = true,
    message = "You have unsaved changes. Are you sure you want to leave?",
    onConfirm,
  } = options;

  useEffect(() => {
    if (!shouldWarn || !enabled || typeof window === "undefined") {
      return;
    }

    // 1. Browser/tab close or hard refresh
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = message;
      return message;
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    // 2. Client-side link navigation interception
    const handleDocumentClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a");

      if (!anchor) return;

      const href = anchor.getAttribute("href");
      const targetAttr = anchor.getAttribute("target");

      // Only intercept internal same-window routes
      if (
        href &&
        !href.startsWith("#") &&
        !href.startsWith("javascript:") &&
        targetAttr !== "_blank"
      ) {
        const confirmed = window.confirm(message);
        if (!confirmed) {
          e.preventDefault();
          e.stopPropagation();
        } else if (onConfirm) {
          onConfirm();
        }
      }
    };

    document.addEventListener("click", handleDocumentClick, true);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      document.removeEventListener("click", handleDocumentClick, true);
    };
  }, [shouldWarn, enabled, message, onConfirm]);
}

/**
 * Hook to provide debounced automatic saving with dirty state detection,
 * localStorage draft recovery, status indicators, and navigation protection.
 */
export function useAutosave<T>(options: UseAutosaveOptions<T>): UseAutosaveResult<T> {
  const {
    data,
    onSave,
    debounceMs,
    intervalMs,
    enabled = true,
    storageKey,
    compareFn = deepEqual,
    warnOnUnsaved = true,
    initialData,
  } = options;

  const effectiveDebounceMs = debounceMs ?? intervalMs ?? 1500;

  const baselineRef = useRef<T>(initialData !== undefined ? initialData : data);
  const currentDataRef = useRef<T>(data);
  currentDataRef.current = data;

  const onSaveRef = useRef(onSave);
  onSaveRef.current = onSave;

  const compareFnRef = useRef(compareFn);
  compareFnRef.current = compareFn;

  const [status, setStatus] = useState<AutosaveStatus>("idle");
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const [error, setError] = useState<Error | null>(null);

  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resetSavedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isDirty = !compareFn(baselineRef.current, data);
  const isSaving = status === "saving";

  // Navigation warning hook
  useNavigationGuard(isDirty && warnOnUnsaved && enabled);

  // Backup draft to localStorage on changes if key provided
  const backupDraft = useCallback(
    (draftData: T) => {
      if (!storageKey || typeof window === "undefined") return;
      try {
        window.localStorage.setItem(
          storageKey,
          JSON.stringify({
            data: draftData,
            timestamp: Date.now(),
          })
        );
      } catch (err) {
        console.warn("[useAutosave] Failed to write draft to localStorage", err);
      }
    },
    [storageKey]
  );

  const clearDraft = useCallback(() => {
    if (!storageKey || typeof window === "undefined") return;
    try {
      window.localStorage.removeItem(storageKey);
    } catch (err) {
      console.warn("[useAutosave] Failed to remove draft from localStorage", err);
    }
  }, [storageKey]);

  const restoreDraft = useCallback((): T | null => {
    if (!storageKey || typeof window === "undefined") return null;
    try {
      const stored = window.localStorage.getItem(storageKey);
      if (!stored) return null;
      const parsed = JSON.parse(stored);
      return parsed.data ?? parsed;
    } catch (err) {
      console.warn("[useAutosave] Failed to parse draft from localStorage", err);
      return null;
    }
  }, [storageKey]);

  const markPristine = useCallback((newData?: T) => {
    if (newData !== undefined) {
      baselineRef.current = newData;
    } else {
      baselineRef.current = currentDataRef.current;
    }
    setStatus("idle");
    setError(null);
  }, []);

  const saveNow = useCallback(async (): Promise<void> => {
    if (debounceTimerRef.current !== null) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }

    const dataToSave = currentDataRef.current;
    setStatus("saving");
    setError(null);

    try {
      await onSaveRef.current(dataToSave);
      baselineRef.current = dataToSave;
      const now = new Date();
      setLastSavedAt(now);
      setStatus("saved");
      clearDraft();

      // Clear saved status indicator after 3 seconds
      if (resetSavedTimerRef.current !== null) {
        clearTimeout(resetSavedTimerRef.current);
      }
      resetSavedTimerRef.current = setTimeout(() => {
        setStatus("idle");
      }, 3000);
    } catch (err: unknown) {
      const wrappedError = err instanceof Error ? err : new Error(String(err));
      setError(wrappedError);
      setStatus("error");
      throw wrappedError;
    }
  }, [clearDraft]);

  // Handle data updates and debounced save trigger
  useEffect(() => {
    if (!enabled) return;

    const dirty = !compareFnRef.current(baselineRef.current, data);

    if (dirty) {
      setStatus("dirty");
      backupDraft(data);

      if (debounceTimerRef.current !== null) {
        clearTimeout(debounceTimerRef.current);
      }

      debounceTimerRef.current = setTimeout(() => {
        saveNow().catch(() => {
          // Errors handled in saveNow and state
        });
      }, effectiveDebounceMs);
    }

    return () => {
      if (debounceTimerRef.current !== null) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [data, enabled, effectiveDebounceMs, backupDraft, saveNow]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current !== null) {
        clearTimeout(debounceTimerRef.current);
      }
      if (resetSavedTimerRef.current !== null) {
        clearTimeout(resetSavedTimerRef.current);
      }
    };
  }, []);

  return {
    status,
    isDirty,
    isSaving,
    lastSavedAt,
    error,
    saveNow,
    restoreDraft,
    clearDraft,
    markPristine,
  };
}
