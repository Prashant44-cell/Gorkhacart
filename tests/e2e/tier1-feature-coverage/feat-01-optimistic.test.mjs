import { describe, it, assert, assertEqual, assertDeepEqual, assertRejects } from "../harness/assertions.mjs";
import { createOptimisticStateStore } from "../harness/models.mjs";

describe("Tier 1 - Feature 01: Optimistic UI Updates", () => {
  it("TC-01.1: Immediately applies optimistic update before server responds", async () => {
    const initialOrders = [{ id: "ord_01", status: "pending" }];
    const store = createOptimisticStateStore(initialOrders);

    let serverResolved = false;
    const mutationPromise = store.mutate({
      itemId: "ord_01",
      optimisticUpdate: (prev) => prev.map((o) => (o.id === "ord_01" ? { ...o, status: "dispatched" } : o)),
      serverOperation: async () => {
        await new Promise((r) => setTimeout(r, 10));
        serverResolved = true;
        return { ok: true };
      },
    });

    // Check immediate state before server completes
    assertEqual(store.getState()[0].status, "dispatched", "Optimistic state should reflect immediately");
    assertEqual(store.isItemPending("ord_01"), true, "Item should be marked pending during mutation");
    assertEqual(serverResolved, false, "Server operation should still be in flight");

    await mutationPromise;
    assertEqual(store.getState()[0].status, "dispatched", "State confirmed on success");
    assertEqual(store.isItemPending("ord_01"), false, "Pending flag cleared after resolution");
  });

  it("TC-01.2: Automatically rolls back state to snapshot on server rejection", async () => {
    const initialItems = [{ id: "cart_01", quantity: 1 }];
    const store = createOptimisticStateStore(initialItems);
    let rollbackFired = false;

    await assertRejects(async () => {
      await store.mutate({
        itemId: "cart_01",
        optimisticUpdate: (prev) => prev.map((i) => (i.id === "cart_01" ? { ...i, quantity: 5 } : i)),
        serverOperation: async () => {
          throw new Error("Inventory reservation rejected: out of stock");
        },
        onRollback: (err, rolledBackState) => {
          rollbackFired = true;
          assertEqual(rolledBackState[0].quantity, 1, "Rollback state must match snapshot");
        },
      });
    }, "out of stock");

    assertEqual(store.getState()[0].quantity, 1, "Store state must revert to original snapshot");
    assertEqual(store.isItemPending("cart_01"), false, "Pending flag must be cleared on rollback");
    assertEqual(rollbackFired, true, "Rollback handler must be executed");
  });

  it("TC-01.3: Handles optimistic list item removal with rollback on failure", async () => {
    const initialCatalog = [
      { id: "p1", name: "Khukuri" },
      { id: "p2", name: "Tea" },
    ];
    const store = createOptimisticStateStore(initialCatalog);

    // Optimistically remove p2
    const promise = store.mutate({
      itemId: "p2",
      optimisticUpdate: (prev) => prev.filter((p) => p.id !== "p2"),
      serverOperation: async () => {
        throw new Error("Database deadlock during delete");
      },
    });

    assertEqual(store.getState().length, 1, "List length must immediately decrease");
    await assertRejects(() => promise, "deadlock");
    assertEqual(store.getState().length, 2, "List length must restore to 2 items");
    assertEqual(store.getState()[1].id, "p2", "Restored item must be present in catalog");
  });

  it("TC-01.4: Supports independent pending tracking across multiple concurrent items", async () => {
    const initialList = [
      { id: "i1", val: 10 },
      { id: "i2", val: 20 },
    ];
    const store = createOptimisticStateStore(initialList);

    const mut1 = store.mutate({
      itemId: "i1",
      optimisticUpdate: (s) => s.map((x) => (x.id === "i1" ? { ...x, val: 11 } : x)),
      serverOperation: () => new Promise((r) => setTimeout(r, 20)),
    });

    assertEqual(store.isItemPending("i1"), true, "i1 pending");
    assertEqual(store.isItemPending("i2"), false, "i2 should not be pending");

    await mut1;
    assertEqual(store.isItemPending("i1"), false, "i1 pending cleared");
  });

  it("TC-01.5: Preserves unmutated sibling attributes when optimistic payload changes a field", async () => {
    const original = [{ id: "order_99", status: "pending", customer: "Bikram", total: 4500, province: "Bagmati" }];
    const store = createOptimisticStateStore(original);

    await store.mutate({
      itemId: "order_99",
      optimisticUpdate: (prev) => prev.map((o) => (o.id === "order_99" ? { ...o, status: "delivered" } : o)),
      serverOperation: async () => ({ status: "delivered" }),
    });

    const current = store.getState()[0];
    assertEqual(current.status, "delivered", "Status updated");
    assertEqual(current.customer, "Bikram", "Customer unchanged");
    assertEqual(current.total, 4500, "Total unchanged");
    assertEqual(current.province, "Bagmati", "Province unchanged");
  });
});
