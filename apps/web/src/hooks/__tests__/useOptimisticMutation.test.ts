import { describe, it, expect, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import {
  useOptimisticMutation,
  useOptimisticList,
} from "../useOptimisticMutation";

describe("useOptimisticMutation", () => {
  it("executes mutationFn and triggers onSuccess and onSettled on success", async () => {
    const onOptimisticUpdate = vi.fn();
    const onSuccess = vi.fn();
    const onSettled = vi.fn();
    const mutationFn = vi.fn().mockResolvedValue({ id: 1, name: "Product A" });

    const { result } = renderHook(() =>
      useOptimisticMutation({
        mutationFn,
        onOptimisticUpdate,
        onSuccess,
        onSettled,
      })
    );

    let res: { id: number; name: string } | undefined;
    await act(async () => {
      res = await result.current.mutate({ name: "Product A" });
    });

    expect(onOptimisticUpdate).toHaveBeenCalledWith({ name: "Product A" });
    expect(mutationFn).toHaveBeenCalledWith({ name: "Product A" });
    expect(onSuccess).toHaveBeenCalledWith(
      { id: 1, name: "Product A" },
      { name: "Product A" },
      undefined
    );
    expect(onSettled).toHaveBeenCalledWith(
      { id: 1, name: "Product A" },
      null,
      { name: "Product A" },
      undefined
    );
    expect(res).toEqual({ id: 1, name: "Product A" });
  });

  it("triggers onRollback and onError when mutationFn rejects", async () => {
    const onMutate = vi.fn().mockReturnValue({ previousStatus: "pending" });
    const onRollback = vi.fn();
    const onError = vi.fn();
    const onSettled = vi.fn();
    const mutationFn = vi.fn().mockRejectedValue(new Error("Network failed"));

    const { result } = renderHook(() =>
      useOptimisticMutation({
        mutationFn,
        onMutate,
        onRollback,
        onError,
        onSettled,
      })
    );

    await act(async () => {
      await expect(result.current.mutate({ status: "delivered" })).rejects.toThrow(
        "Network failed"
      );
    });

    expect(onRollback).toHaveBeenCalledWith(
      expect.any(Error),
      { status: "delivered" },
      { previousStatus: "pending" }
    );
    expect(onError).toHaveBeenCalledWith(
      expect.any(Error),
      { status: "delivered" },
      { previousStatus: "pending" }
    );
    expect(onSettled).toHaveBeenCalledWith(
      undefined,
      expect.any(Error),
      { status: "delivered" },
      { previousStatus: "pending" }
    );
    expect(result.current.error?.message).toBe("Network failed");
  });
});

describe("useOptimisticList", () => {
  interface Item {
    id: string;
    title: string;
  }

  const initialItems: Item[] = [
    { id: "1", title: "Item 1" },
    { id: "2", title: "Item 2" },
  ];

  it("optimistically adds an item and reconciles on server confirmation", async () => {
    const { result } = renderHook(() =>
      useOptimisticList<Item>({
        initialItems,
        getId: (i) => i.id,
      })
    );

    expect(result.current.items).toHaveLength(2);

    let addPromise: Promise<Item | void>;
    act(() => {
      addPromise = result.current.optimisticAdd(
        { id: "3", title: "Item 3 (temp)" },
        async (item) => {
          // Simulate latency
          return { id: "3", title: "Item 3 (confirmed)" };
        }
      );
    });

    // Item should immediately be in items array with pending state
    expect(result.current.items).toHaveLength(3);
    expect(result.current.isItemPending("3")).toBe(true);

    await act(async () => {
      await addPromise;
    });

    expect(result.current.items[2].title).toBe("Item 3 (confirmed)");
    expect(result.current.isItemPending("3")).toBe(false);
  });

  it("rolls back optimistic add on commit error", async () => {
    const onSyncError = vi.fn();
    const { result } = renderHook(() =>
      useOptimisticList<Item>({
        initialItems,
        getId: (i) => i.id,
        onSyncError,
      })
    );

    await act(async () => {
      await expect(
        result.current.optimisticAdd({ id: "3", title: "Item 3" }, async () => {
          throw new Error("Add failed");
        })
      ).rejects.toThrow("Add failed");
    });

    // Reverted back to 2 items
    expect(result.current.items).toHaveLength(2);
    expect(result.current.isItemPending("3")).toBe(false);
    expect(onSyncError).toHaveBeenCalledWith(
      expect.any(Error),
      { id: "3", title: "Item 3" },
      "add"
    );
  });

  it("optimistically updates an item and rolls back on failure", async () => {
    const onSyncError = vi.fn();
    const { result } = renderHook(() =>
      useOptimisticList<Item>({
        initialItems,
        getId: (i) => i.id,
        onSyncError,
      })
    );

    await act(async () => {
      await expect(
        result.current.optimisticUpdate(
          "1",
          { title: "Item 1 Updated" },
          async () => {
            throw new Error("Update failed");
          }
        )
      ).rejects.toThrow("Update failed");
    });

    expect(result.current.items[0].title).toBe("Item 1");
    expect(result.current.isItemPending("1")).toBe(false);
    expect(onSyncError).toHaveBeenCalledWith(
      expect.any(Error),
      { id: "1", title: "Item 1" },
      "update"
    );
  });

  it("optimistically removes an item and reconciles on confirmation", async () => {
    const { result } = renderHook(() =>
      useOptimisticList<Item>({
        initialItems,
        getId: (i) => i.id,
      })
    );

    let removePromise: Promise<void>;
    act(() => {
      removePromise = result.current.optimisticRemove("2", async () => {});
    });

    expect(result.current.items).toHaveLength(1);
    expect(result.current.isItemPending("2")).toBe(true);

    await act(async () => {
      await removePromise;
    });

    expect(result.current.items).toHaveLength(1);
    expect(result.current.isItemPending("2")).toBe(false);
  });

  it("preserves concurrent confirmed items when a concurrent add fails (granular rollback)", async () => {
    const { result } = renderHook(() =>
      useOptimisticList<Item>({
        initialItems,
        getId: (i) => i.id,
      })
    );

    let rejectOp1: (reason: Error) => void;
    const op1Commit = new Promise<Item>((_, reject) => {
      rejectOp1 = reject;
    });

    let add1Promise: Promise<Item | void>;
    let add2Promise: Promise<Item | void>;

    // Start Op 1 (slow, will fail)
    act(() => {
      add1Promise = result.current.optimisticAdd(
        { id: "3", title: "Item 3 (fails)" },
        () => op1Commit
      );
    });

    // Start Op 2 (fast, will succeed)
    act(() => {
      add2Promise = result.current.optimisticAdd(
        { id: "4", title: "Item 4 (succeeds)" },
        async (item) => ({ ...item, title: "Item 4 (confirmed)" })
      );
    });

    // Wait for Op 2 to succeed
    await act(async () => {
      await add2Promise;
    });

    expect(result.current.items.some((i) => i.id === "4")).toBe(true);

    // Now fail Op 1
    await act(async () => {
      rejectOp1(new Error("Network timeout on 3"));
      await expect(add1Promise).rejects.toThrow("Network timeout on 3");
    });

    // Item 3 must be rolled back, BUT Item 4 must still be present!
    const itemIds = result.current.items.map((i) => i.id);
    expect(itemIds).toContain("1");
    expect(itemIds).toContain("2");
    expect(itemIds).toContain("4");
    expect(itemIds).not.toContain("3");
  });

  it("granularly rolls back optimistic update without clobbering concurrent state", async () => {
    const { result } = renderHook(() =>
      useOptimisticList<Item>({
        initialItems,
        getId: (i) => i.id,
      })
    );

    let rejectUpdate: (reason: Error) => void;
    const updateCommit = new Promise<Item>((_, reject) => {
      rejectUpdate = reject;
    });

    let updatePromise: Promise<Item | void>;
    let addPromise: Promise<Item | void>;

    // 1. Start update on Item 1 (slow)
    act(() => {
      updatePromise = result.current.optimisticUpdate(
        "1",
        { title: "Item 1 Updated" },
        () => updateCommit
      );
    });

    // 2. Concurrently add Item 3 (fast)
    act(() => {
      addPromise = result.current.optimisticAdd(
        { id: "3", title: "Item 3" },
        async (item) => item
      );
    });

    await act(async () => {
      await addPromise;
    });

    // 3. Fail the update on Item 1
    await act(async () => {
      rejectUpdate(new Error("Update rejected by server"));
      await expect(updatePromise).rejects.toThrow("Update rejected by server");
    });

    // Item 1 reverted to original title, Item 3 still preserved
    expect(result.current.items.find((i) => i.id === "1")?.title).toBe("Item 1");
    expect(result.current.items.find((i) => i.id === "3")?.title).toBe("Item 3");
  });
});
