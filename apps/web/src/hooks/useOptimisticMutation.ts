"use client";

import { useState, useCallback, useRef } from "react";

/**
 * Options for configuring optimistic mutations.
 */
export interface OptimisticMutationOptions<TData, TVariables, TContext = unknown> {
  /** Asynchronous mutation call to the server */
  mutationFn: (variables: TVariables) => Promise<TData>;
  /**
   * Hook executed immediately before mutationFn.
   * Can perform optimistic local updates and return a snapshot context for rollback.
   */
  onMutate?: (variables: TVariables) => Promise<TContext> | TContext;
  /**
   * Shorthand callback for applying optimistic state changes.
   */
  onOptimisticUpdate?: (variables: TVariables) => void;
  /**
   * Hook executed if the mutation throws an error, receiving the context snapshot.
   */
  onRollback?: (error: Error, variables: TVariables, context: TContext | undefined) => void;
  /** Hook executed on successful resolution */
  onSuccess?: (data: TData, variables: TVariables, context: TContext | undefined) => void;
  /** Hook executed on failure */
  onError?: (error: Error, variables: TVariables, context: TContext | undefined) => void;
  /** Hook executed when mutation settles (either success or failure) */
  onSettled?: (
    data: TData | undefined,
    error: Error | null,
    variables: TVariables,
    context: TContext | undefined
  ) => void;
}

/**
 * Return interface for useOptimisticMutation.
 */
export interface UseOptimisticMutationResult<TData, TVariables> {
  /** Execute the mutation with optimistic updates and automatic rollback */
  mutate: (variables: TVariables) => Promise<TData | undefined>;
  /** Indicates if the mutation network request is currently active */
  isLoading: boolean;
  /** The error encountered if mutation failed */
  error: Error | null;
  /** Reset mutation status and error */
  reset: () => void;
}

/**
 * Hook for executing optimistic mutations with snapshot rollback and state reconciliation.
 */
export function useOptimisticMutation<TData, TVariables, TContext = unknown>(
  options: OptimisticMutationOptions<TData, TVariables, TContext>
): UseOptimisticMutationResult<TData, TVariables> {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const optionsRef = useRef(options);
  optionsRef.current = options;

  const reset = useCallback(() => {
    setIsLoading(false);
    setError(null);
  }, []);

  const mutate = useCallback(
    async (variables: TVariables): Promise<TData | undefined> => {
      setIsLoading(true);
      setError(null);

      let context: TContext | undefined;
      const opts = optionsRef.current;

      try {
        if (opts.onOptimisticUpdate) {
          opts.onOptimisticUpdate(variables);
        }
        if (opts.onMutate) {
          context = await opts.onMutate(variables);
        }

        const data = await opts.mutationFn(variables);
        setIsLoading(false);

        if (opts.onSuccess) {
          opts.onSuccess(data, variables, context);
        }
        if (opts.onSettled) {
          opts.onSettled(data, null, variables, context);
        }

        return data;
      } catch (err: unknown) {
        const wrappedError = err instanceof Error ? err : new Error(String(err));
        setIsLoading(false);
        setError(wrappedError);

        if (opts.onRollback) {
          opts.onRollback(wrappedError, variables, context);
        }
        if (opts.onError) {
          opts.onError(wrappedError, variables, context);
        }
        if (opts.onSettled) {
          opts.onSettled(undefined, wrappedError, variables, context);
        }

        throw wrappedError;
      }
    },
    []
  );

  return {
    mutate,
    isLoading,
    error,
    reset,
  };
}

/**
 * Options for configuring optimistic list management.
 */
export interface UseOptimisticListOptions<T> {
  /** Initial items array */
  initialItems: T[];
  /** Key extractor function */
  getId: (item: T) => string;
  /** Optional error handler when background commit fails */
  onSyncError?: (error: Error, item: T | undefined, action: "add" | "update" | "remove") => void;
}

/**
 * Return interface for useOptimisticList.
 */
export interface UseOptimisticListResult<T> {
  /** Current items in the list (including pending optimistic items) */
  items: T[];
  /** Set of item IDs currently undergoing server synchronization */
  pendingIds: Set<string>;
  /** Check if a specific item is in pending synchronization state */
  isItemPending: (id: string) => boolean;
  /** Add an item optimistically to the list and sync to server */
  optimisticAdd: (item: T, commitFn: (item: T) => Promise<T>) => Promise<T | void>;
  /** Update an item optimistically and sync patch to server */
  optimisticUpdate: (id: string, patch: Partial<T>, commitFn: (updated: T) => Promise<T>) => Promise<T | void>;
  /** Remove an item optimistically and delete on server */
  optimisticRemove: (id: string, commitFn: (id: string) => Promise<void>) => Promise<void>;
  /** Direct state setter */
  setItems: React.Dispatch<React.SetStateAction<T[]>>;
}

/**
 * Hook to manage lists with optimistic add, update, and remove capabilities,
 * providing item-level pending indicators and automatic rollback on sync failure.
 */
export function useOptimisticList<T>(options: UseOptimisticListOptions<T>): UseOptimisticListResult<T> {
  const { initialItems, getId, onSyncError } = options;

  const [items, setItems] = useState<T[]>(initialItems);
  const [pendingIds, setPendingIds] = useState<Set<string>>(() => new Set<string>());

  const itemsRef = useRef(items);
  itemsRef.current = items;

  const getIdRef = useRef(getId);
  getIdRef.current = getId;

  const onSyncErrorRef = useRef(onSyncError);
  onSyncErrorRef.current = onSyncError;

  const markPending = useCallback((id: string) => {
    setPendingIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }, []);

  const unmarkPending = useCallback((id: string) => {
    setPendingIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }, []);

  const isItemPending = useCallback(
    (id: string): boolean => {
      return pendingIds.has(id);
    },
    [pendingIds]
  );

  const optimisticAdd = useCallback(
    async (item: T, commitFn: (item: T) => Promise<T>): Promise<T | void> => {
      const id = getIdRef.current(item);

      // 1. Optimistic apply
      setItems((prev) => [...prev, item]);
      markPending(id);

      try {
        // 2. Network sync
        const confirmed = await commitFn(item);
        // 3. Reconcile with server response
        setItems((prev) =>
          prev.map((existing) => (getIdRef.current(existing) === id ? confirmed : existing))
        );
        unmarkPending(id);
        return confirmed;
      } catch (err: unknown) {
        // 4. Granular delta rollback: Remove ONLY this item, preserving concurrent items
        const wrappedError = err instanceof Error ? err : new Error(String(err));
        setItems((prev) => prev.filter((existing) => getIdRef.current(existing) !== id));
        unmarkPending(id);
        if (onSyncErrorRef.current) {
          onSyncErrorRef.current(wrappedError, item, "add");
        }
        throw wrappedError;
      }
    },
    [markPending, unmarkPending]
  );

  const optimisticUpdate = useCallback(
    async (id: string, patch: Partial<T>, commitFn: (updated: T) => Promise<T>): Promise<T | void> => {
      const currentItem = itemsRef.current.find((item) => getIdRef.current(item) === id);

      if (!currentItem) {
        throw new Error(`Item with id "${id}" not found for optimistic update`);
      }

      const originalItem = currentItem;
      const optimisticItem = { ...currentItem, ...patch };

      // 1. Optimistic apply
      setItems((prev) =>
        prev.map((item) => (getIdRef.current(item) === id ? optimisticItem : item))
      );
      markPending(id);

      try {
        // 2. Network sync
        const confirmed = await commitFn(optimisticItem);
        // 3. Reconcile
        setItems((prev) =>
          prev.map((item) => (getIdRef.current(item) === id ? confirmed : item))
        );
        unmarkPending(id);
        return confirmed;
      } catch (err: unknown) {
        // 4. Granular delta rollback: Revert ONLY this item, preserving concurrent mutations
        const wrappedError = err instanceof Error ? err : new Error(String(err));
        setItems((prev) =>
          prev.map((item) => (getIdRef.current(item) === id ? originalItem : item))
        );
        unmarkPending(id);
        if (onSyncErrorRef.current) {
          onSyncErrorRef.current(wrappedError, originalItem, "update");
        }
        throw wrappedError;
      }
    },
    [markPending, unmarkPending]
  );

  const optimisticRemove = useCallback(
    async (id: string, commitFn: (id: string) => Promise<void>): Promise<void> => {
      const originalIndex = itemsRef.current.findIndex((item) => getIdRef.current(item) === id);
      const originalItem = originalIndex !== -1 ? itemsRef.current[originalIndex] : undefined;

      if (!originalItem) {
        throw new Error(`Item with id "${id}" not found for optimistic remove`);
      }

      // 1. Optimistic remove
      setItems((prev) => prev.filter((item) => getIdRef.current(item) !== id));
      markPending(id);

      try {
        // 2. Network sync
        await commitFn(id);
        unmarkPending(id);
      } catch (err: unknown) {
        // 3. Granular delta rollback: Re-insert ONLY this item at its original position
        const wrappedError = err instanceof Error ? err : new Error(String(err));
        setItems((prev) => {
          if (prev.some((item) => getIdRef.current(item) === id)) {
            return prev;
          }
          const next = [...prev];
          const insertAt = Math.min(Math.max(0, originalIndex), next.length);
          next.splice(insertAt, 0, originalItem);
          return next;
        });
        unmarkPending(id);
        if (onSyncErrorRef.current) {
          onSyncErrorRef.current(wrappedError, originalItem, "remove");
        }
        throw wrappedError;
      }
    },
    [markPending, unmarkPending]
  );

  return {
    items,
    pendingIds,
    isItemPending,
    optimisticAdd,
    optimisticUpdate,
    optimisticRemove,
    setItems,
  };
}
